import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// Les modules .server sont importés dans les handlers uniquement (rien de secret n'atteint le navigateur).

/** Le restaurateur enregistre ses clés GeniusPay. Elles ne sont jamais renvoyées. */
export const savePaymentSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      apiKey: z.string().trim().min(8).max(200),
      apiSecret: z.string().trim().min(8).max(200),
      webhookSecret: z.string().trim().min(8).max(200),
      sandbox: z.boolean(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: r } = await context.supabase
      .from("restaurants")
      .select("id")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (!r) throw new Error("Restaurant introuvable");
    const { onlinePaymentAllowed } = await import("@/lib/payments.server");
    if (!(await onlinePaymentAllowed(r.id)))
      throw new Error("Le paiement en ligne est réservé à la formule Premium");
    const sb = supabaseAdmin as any;
    const { error } = await sb.from("restaurant_payment_settings").upsert({
      restaurant_id: r.id,
      api_key: data.apiKey,
      api_secret: data.apiSecret,
      webhook_secret: data.webhookSecret,
      sandbox: data.sandbox,
      mode: "own_keys",
      updated_at: new Date().toISOString(),
    });
    if (error) throw new Error("Enregistrement impossible");
    await sb.from("restaurants").update({ online_payments_enabled: true }).eq("id", r.id);
    return { ok: true, restaurantId: r.id };
  });

export const removePaymentSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: r } = await context.supabase
      .from("restaurants")
      .select("id")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (!r) throw new Error("Restaurant introuvable");
    const sb = supabaseAdmin as any;
    await sb.from("restaurant_payment_settings").delete().eq("restaurant_id", r.id);
    await sb.from("restaurants").update({ online_payments_enabled: false }).eq("id", r.id);
    return { ok: true };
  });

/** Indique si des clés sont enregistrées (sans jamais les renvoyer). */
export const getPaymentSettingsStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: r } = await context.supabase
      .from("restaurants")
      .select("id")
      .eq("user_id", context.userId)
      .maybeSingle();
    const empty = {
      configured: false,
      sandbox: true,
      restaurantId: null as string | null,
      mode: null as string | null,
      payoutMethod: null as string | null,
      payoutPhone: null as string | null,
    };
    if (!r) return empty;
    const { data } = await (supabaseAdmin as any)
      .from("restaurant_payment_settings")
      .select("sandbox, mode, payout_method, payout_phone")
      .eq("restaurant_id", r.id)
      .maybeSingle();
    return {
      configured: !!data,
      sandbox: data?.sandbox ?? true,
      restaurantId: r.id as string,
      mode: (data?.mode as string | undefined) ?? null,
      payoutMethod: (data?.payout_method as string | undefined) ?? null,
      payoutPhone: (data?.payout_phone as string | undefined) ?? null,
    };
  });

/** Client : payer sa commande en ligne. Le montant vient de la base, jamais du navigateur. */
export const startOrderPayment = createServerFn({ method: "POST" })
  .inputValidator(z.object({ orderId: z.string().uuid() }))
  .handler(async ({ data }) => {
    const { getRequest } = await import("@tanstack/react-start/server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { gpCreatePayment, checkoutUrl, originOf } = await import("@/lib/geniuspay.server");
    const { restaurantCreds } = await import("@/lib/payments.server");
    const sb = supabaseAdmin as any;

    const { data: order } = await sb
      .from("orders")
      .select("id, restaurant_id, total, status, payment_status, customer_name, customer_phone")
      .eq("id", data.orderId)
      .maybeSingle();
    if (!order) throw new Error("Commande introuvable");
    if (order.payment_status === "paid") throw new Error("Cette commande est déjà payée");
    if (order.status === "cancelled") throw new Error("Cette commande est annulée");
    const amount = Math.round(Number(order.total));
    if (!(amount >= 200)) throw new Error("Montant minimum de paiement en ligne : 200 FCFA");

    const { data: resto } = await sb
      .from("restaurants")
      .select("id, name, slug, online_payments_enabled")
      .eq("id", order.restaurant_id)
      .single();
    const { onlinePaymentAllowed } = await import("@/lib/payments.server");
    if (!resto?.online_payments_enabled || !(await onlinePaymentAllowed(resto.id)))
      throw new Error("Le paiement en ligne n'est pas disponible pour ce restaurant");
    const { data: st } = await sb
      .from("restaurant_payment_settings")
      .select("mode")
      .eq("restaurant_id", resto.id)
      .maybeSingle();
    const byPlatform = st?.mode === "platform";
    const { platformCreds } = await import("@/lib/geniuspay.server");
    const creds = byPlatform ? platformCreds() : await restaurantCreds(resto.id);
    if (!creds) throw new Error("Le paiement en ligne n'est pas configuré");
    const pct = Math.max(0, Math.min(20, Number(process.env.PLATFORM_FEE_PERCENT || 0)));

    const origin = originOf(getRequest());
    const back = `${origin}/${resto.slug}`;
    const gp = await gpCreatePayment(creds, {
      amount,
      description: `Commande ${resto.name}`,
      customer: {
        name: order.customer_name || undefined,
        phone: order.customer_phone || undefined,
      },
      successUrl: `${back}?paiement=ok`,
      errorUrl: `${back}?paiement=echec`,
      metadata: { kind: "order", order_id: order.id, restaurant_id: resto.id },
    });
    const url = checkoutUrl(gp);
    if (!url) throw new Error("GeniusPay n'a pas fourni de lien de paiement");

    const { error } = await sb.from("online_payments").insert({
      kind: "order",
      restaurant_id: resto.id,
      order_id: order.id,
      amount,
      collected_by: byPlatform ? "platform" : "restaurant",
      fee: byPlatform ? Math.round((amount * pct) / 100) : 0,
      reference: gp.reference,
      status: "pending",
    });
    if (error) throw new Error("Enregistrement du paiement impossible");
    return { url };
  });

/** Restaurateur : payer son abonnement RestoBF avec les clés de la plateforme. */
export const startSubscriptionPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      plan: z.enum(["basique", "standard", "premium"]),
      billing: z.enum(["monthly", "yearly"]),
    }),
  )
  .handler(async ({ data, context }) => {
    const { getRequest } = await import("@tanstack/react-start/server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { gpCreatePayment, checkoutUrl, originOf, platformCreds } =
      await import("@/lib/geniuspay.server");
    const { subscriptionQuote } = await import("@/lib/pricing");

    const creds = platformCreds();
    if (!creds) throw new Error("Le paiement des abonnements n'est pas encore configuré");
    const { data: r } = await context.supabase
      .from("restaurants")
      .select("id, name")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (!r) throw new Error("Restaurant introuvable");

    const q = subscriptionQuote(data.plan, data.billing);
    const origin = originOf(getRequest());
    const gp = await gpCreatePayment(creds, {
      amount: q.amount,
      description: `Abonnement RestoBF ${q.label} (${q.months} mois) - ${r.name}`,
      successUrl: `${origin}/dashboard/facturation?paiement=ok`,
      errorUrl: `${origin}/dashboard/facturation?paiement=echec`,
      metadata: {
        kind: "subscription",
        restaurant_id: r.id,
        plan: data.plan,
        months: String(q.months),
      },
    });
    const url = checkoutUrl(gp);
    if (!url) throw new Error("GeniusPay n'a pas fourni de lien de paiement");

    const { error } = await (supabaseAdmin as any).from("online_payments").insert({
      kind: "subscription",
      collected_by: "platform",
      restaurant_id: r.id,
      plan: data.plan,
      months: q.months,
      amount: q.amount,
      reference: gp.reference,
      status: "pending",
    });
    if (error) throw new Error("Enregistrement du paiement impossible");
    return { url };
  });

/** Au retour de GeniusPay : relit le paiement sans attendre le webhook. */
export const refreshPayments = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { settlePayment } = await import("@/lib/payments.server");
    const { data } = await context.supabase
      .from("online_payments" as never)
      .select("reference, kind")
      .eq("status", "pending")
      .eq("kind", "subscription")
      .order("created_at", { ascending: false })
      .limit(5);
    for (const p of (data as any[]) ?? [])
      await settlePayment(p.reference, { kind: "subscription" });
    return { ok: true };
  });

/** Client (anonyme) : après retour de GeniusPay, vérifie sa commande sans attendre le webhook. */
export const refreshOrderPayment = createServerFn({ method: "POST" })
  .inputValidator(z.object({ orderId: z.string().uuid() }))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { settlePayment } = await import("@/lib/payments.server");
    const { data: rows } = await (supabaseAdmin as any)
      .from("online_payments")
      .select("reference")
      .eq("order_id", data.orderId)
      .eq("status", "pending")
      .order("created_at", { ascending: false })
      .limit(3);
    for (const p of rows ?? []) await settlePayment(p.reference, { kind: "order" });
    return { ok: true };
  });

/** Le restaurateur active l'encaissement par RestoBF : il ne donne que son numéro de réception. */
export const enablePlatformCollection = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      method: z.enum(["orange_money", "moov_money", "wave"]),
      phone: z
        .string()
        .trim()
        .regex(/^[0-9+ ]{8,16}$/, "Numéro invalide"),
    }),
  )
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { platformCreds } = await import("@/lib/geniuspay.server");
    if (!platformCreds()) throw new Error("Le paiement en ligne n'est pas encore disponible");
    const { data: r } = await context.supabase
      .from("restaurants")
      .select("id")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (!r) throw new Error("Restaurant introuvable");
    const { onlinePaymentAllowed } = await import("@/lib/payments.server");
    if (!(await onlinePaymentAllowed(r.id)))
      throw new Error("Le paiement en ligne est réservé à la formule Premium");
    const sb = supabaseAdmin as any;
    const { error } = await sb.from("restaurant_payment_settings").upsert({
      restaurant_id: r.id,
      api_key: null,
      api_secret: null,
      webhook_secret: null,
      sandbox: false,
      mode: "platform",
      payout_method: data.method,
      payout_phone: data.phone,
      updated_at: new Date().toISOString(),
    });
    if (error) throw new Error("Enregistrement impossible");
    await sb.from("restaurants").update({ online_payments_enabled: true }).eq("id", r.id);
    return { ok: true };
  });

async function assertSuperAdmin(context: { supabase: any; userId: string }) {
  const { data } = await context.supabase.rpc("has_role", {
    _user_id: context.userId,
    _role: "super_admin",
  });
  if (data !== true) throw new Error("Accès refusé");
}

/** Super admin : sommes dues à chaque restaurant (encaissé par RestoBF moins reversé). */
export const getPayoutOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertSuperAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const sb = supabaseAdmin as any;
    const [{ data: pays }, { data: outs }, { data: sets }, { data: restos }] = await Promise.all([
      sb
        .from("online_payments")
        .select("restaurant_id, amount, fee")
        .eq("kind", "order")
        .eq("collected_by", "platform")
        .eq("status", "paid"),
      sb.from("restaurant_payouts").select("restaurant_id, amount").neq("status", "failed"),
      sb
        .from("restaurant_payment_settings")
        .select("restaurant_id, payout_method, payout_phone")
        .eq("mode", "platform"),
      sb.from("restaurants").select("id, name"),
    ]);
    const nameOf = new Map<string, string>((restos ?? []).map((x: any) => [x.id, x.name]));
    const rows = new Map<
      string,
      {
        id: string;
        name: string;
        collected: number;
        paidOut: number;
        method: string | null;
        phone: string | null;
      }
    >();
    const row = (id: string) => {
      if (!rows.has(id))
        rows.set(id, {
          id,
          name: nameOf.get(id) ?? id,
          collected: 0,
          paidOut: 0,
          method: null,
          phone: null,
        });
      return rows.get(id)!;
    };
    for (const p of pays ?? []) row(p.restaurant_id).collected += Number(p.amount) - Number(p.fee);
    for (const o of outs ?? []) row(o.restaurant_id).paidOut += Number(o.amount);
    for (const st of sets ?? []) {
      const x = row(st.restaurant_id);
      x.method = st.payout_method;
      x.phone = st.payout_phone;
    }
    return [...rows.values()].map((x) => ({ ...x, due: x.collected - x.paidOut }));
  });

export const recordPayout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      restaurantId: z.string().uuid(),
      amount: z.number().int().min(1).max(100_000_000),
      note: z.string().max(200).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    await assertSuperAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await (supabaseAdmin as any).from("restaurant_payouts").insert({
      restaurant_id: data.restaurantId,
      amount: data.amount,
      note: data.note || null,
    });
    if (error) throw new Error("Enregistrement impossible");
    return { ok: true };
  });

export const retryPayouts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertSuperAdmin(context);
    const { retryAutoPayouts } = await import("@/lib/payments.server");
    await retryAutoPayouts();
    return { ok: true };
  });
