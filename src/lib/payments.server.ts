// Logique de paiement partagée (serveur) : confirmation d'un paiement après relecture chez GeniusPay.
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { gpGetPayment, platformCreds, type GpCreds } from "@/lib/geniuspay.server";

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
