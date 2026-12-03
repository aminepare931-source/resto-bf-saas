// Logique de paiement partagée (serveur) : confirmation d'un paiement après relecture chez GeniusPay.
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { gpCreatePayout, gpGetPayment, platformCreds, type GpCreds } from "@/lib/geniuspay.server";

export async function restaurantCreds(restaurantId: string): Promise<GpCreds | null> {
  const { data } = await (supabaseAdmin as any)
    .from("restaurant_payment_settings")
    .select("api_key, api_secret, webhook_secret, mode")
    .eq("restaurant_id", restaurantId)
    .maybeSingle();
  if (!data || data.mode === "platform" || !data.api_key) return null;
  return { apiKey: data.api_key, apiSecret: data.api_secret, webhookSecret: data.webhook_secret };
}

const FINAL: Record<string, string> = {
  failed: "failed",
  cancelled: "cancelled",
  canceled: "cancelled",
  expired: "expired",
};

/** Relit le paiement chez GeniusPay et applique le résultat (idempotent). */
export async function settlePayment(
  reference: string,
  expect?: {
    kind?: "order" | "subscription";
    restaurantId?: string;
    collectedBy?: "restaurant" | "platform";
  },
): Promise<"paid" | "pending" | "closed" | "unknown"> {
  const sb = supabaseAdmin as any;
  const { data: pay } = await sb
    .from("online_payments")
    .select("*")
    .eq("reference", reference)
    .maybeSingle();
  if (!pay) return "unknown";
  if (
    expect &&
    ((expect.kind && pay.kind !== expect.kind) ||
      (expect.collectedBy && pay.collected_by !== expect.collectedBy) ||
      (expect.restaurantId && pay.restaurant_id !== expect.restaurantId))
  )
    return "unknown";
  if (pay.status === "paid") return "paid";

  const creds =
    pay.kind === "subscription" || pay.collected_by === "platform"
      ? platformCreds()
      : await restaurantCreds(pay.restaurant_id);
  if (!creds) return "unknown";
  const gp = await gpGetPayment(creds, reference);
  if (!gp) return "unknown";

  const st = String(gp.status || "").toLowerCase();
  if (st === "completed" || st === "success" || st === "paid" || st === "succeeded") {
    // Le montant doit correspondre exactement à ce que le serveur avait demandé.
    if (Math.round(Number(gp.amount)) !== Math.round(Number(pay.amount))) {
      console.error("[geniuspay] montant incohérent", reference, gp.amount, pay.amount);
      return "unknown";
    }
    // Verrou d'idempotence : une seule requête passe pending -> paid.
    const { data: won } = await sb
      .from("online_payments")
      .update({ status: "paid", paid_at: new Date().toISOString() })
      .eq("id", pay.id)
      .neq("status", "paid")
      .select("id");
    if (!won?.length) return "paid";

    if (pay.kind === "order" && pay.order_id) {
      await sb.from("orders").update({ payment_status: "paid" }).eq("id", pay.order_id);
      if (pay.collected_by === "platform") await autoPayout(pay.id);
    } else if (pay.kind === "subscription") {
      const { data: r } = await sb
        .from("restaurants")
        .select("subscription_status, subscription_ends_at")
        .eq("id", pay.restaurant_id)
        .single();
      const now = new Date();
      const cur = r?.subscription_ends_at ? new Date(r.subscription_ends_at) : null;
      const base = r?.subscription_status === "active" && cur && cur > now ? cur : now;
      const end = new Date(base);
      end.setMonth(end.getMonth() + (pay.months || 1));
      await sb
        .from("restaurants")
        .update({
          plan: pay.plan,
          subscription_status: "active",
          subscription_ends_at: end.toISOString(),
        })
        .eq("id", pay.restaurant_id);
    }
    return "paid";
  }
  if (FINAL[st]) {
    await sb
      .from("online_payments")
      .update({ status: FINAL[st] })
      .eq("id", pay.id)
      .eq("status", "pending");
    return "closed";
  }
  return "pending";
}

/** Le paiement en ligne est une fonctionnalité Premium (modifiable dans l'onglet Fonctionnalités du super admin). */
export async function onlinePaymentAllowed(restaurantId: string): Promise<boolean> {
  const sb = supabaseAdmin as any;
  const { data: r } = await sb
    .from("restaurants")
    .select("plan")
    .eq("id", restaurantId)
    .maybeSingle();
  if (!r) return false;
  const plan = String(r.plan || "").toLowerCase();
  const { data: row } = await sb
    .from("plan_features")
    .select("plans")
    .eq("slug", "paiement-en-ligne")
    .maybeSingle();
  if (row?.plans) return (row.plans as string[]).includes(plan);
  return plan === "premium";
}

/** Reverse automatiquement au restaurant le net d'un paiement encaissé par RestoBF. Idempotent. */
export async function autoPayout(paymentId: string) {
  const sb = supabaseAdmin as any;
  const walletId = process.env.GENIUSPAY_PAYOUT_WALLET_ID;
  const creds = platformCreds();
  if (!walletId || !creds) return; // reversement manuel depuis le super admin
  const { data: pay } = await sb.from("online_payments").select("*").eq("id", paymentId).single();
  if (!pay || pay.kind !== "order" || pay.collected_by !== "platform" || pay.status !== "paid")
    return;
  const net = Math.round(Number(pay.amount) - Number(pay.fee));
  if (net < 200) return;
  const { data: st } = await sb
    .from("restaurant_payment_settings")
    .select("payout_method, payout_phone")
    .eq("restaurant_id", pay.restaurant_id)
    .maybeSingle();
  const { data: resto } = await sb
    .from("restaurants")
    .select("name")
    .eq("id", pay.restaurant_id)
    .single();
  if (!st?.payout_phone || !st?.payout_method) return;
  // Verrou : une seule ligne de reversement par paiement (colonne payment_id unique).
  const { data: row, error: insErr } = await sb
    .from("restaurant_payouts")
    .insert({
      restaurant_id: pay.restaurant_id,
      amount: net,
      status: "pending",
      payment_id: pay.id,
      note: "Automatique",
    })
    .select("id")
    .single();
  if (insErr || !row) return;
  try {
    const out = await gpCreatePayout(creds, {
      walletId,
      amount: net,
      provider: st.payout_method,
      phone: st.payout_phone,
      name: resto?.name || "Restaurant",
      description: `Commande ${resto?.name || ""}`,
      idempotencyKey: `payout-${pay.id}`,
      metadata: { payment_id: pay.id, restaurant_id: pay.restaurant_id },
    });
    await sb.from("restaurant_payouts").update({ reference: out.reference }).eq("id", row.id);
  } catch (e) {
    console.error("[geniuspay] reversement échoué", e);
    await sb.from("restaurant_payouts").update({ status: "failed" }).eq("id", row.id);
  }
}

/** Réessaie les reversements automatiques échoués ou jamais partis (appelé depuis le super admin). */
export async function retryAutoPayouts() {
  const sb = supabaseAdmin as any;
  const { data: failed } = await sb
    .from("restaurant_payouts")
    .select("id, payment_id")
    .eq("status", "failed")
    .not("payment_id", "is", null);
  for (const f of failed ?? []) {
    await sb.from("restaurant_payouts").delete().eq("id", f.id);
    await autoPayout(f.payment_id);
  }
  const { data: pays } = await sb
    .from("online_payments")
    .select("id")
    .eq("kind", "order")
    .eq("collected_by", "platform")
    .eq("status", "paid");
  const { data: done } = await sb
    .from("restaurant_payouts")
    .select("payment_id")
    .not("payment_id", "is", null);
  const doneSet = new Set((done ?? []).map((d: any) => d.payment_id));
  for (const p of pays ?? []) if (!doneSet.has(p.id)) await autoPayout(p.id);
}

export async function settlePayout(reference: string, status: "completed" | "failed") {
  await (supabaseAdmin as any)
    .from("restaurant_payouts")
    .update({ status })
    .eq("reference", reference);
}
