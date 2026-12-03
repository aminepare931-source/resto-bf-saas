// Client GeniusPay (serveur uniquement) : création de paiement, relecture, vérification de signature webhook.
// Aucune clé ici : elles sont passées en argument (clés du restaurant) ou lues dans l'env (clés plateforme).

const BASE = "https://pay.genius.ci/api/v1/merchant/payments";

export type GpCreds = { apiKey: string; apiSecret: string; webhookSecret: string };

export type GpPayment = {
  id?: string | number;
  reference: string;
  amount: number;
  status: string;
  payment_url?: string;
  checkout_url?: string;
  metadata?: Record<string, unknown> | null;
};

export function platformCreds(): GpCreds | null {
  const apiKey = process.env.GENIUSPAY_API_KEY;
  const apiSecret = process.env.GENIUSPAY_API_SECRET;
  const webhookSecret = process.env.GENIUSPAY_WEBHOOK_SECRET;
  if (!apiKey || !apiSecret || !webhookSecret) return null;
  return { apiKey, apiSecret, webhookSecret };
}

function headers(c: GpCreds) {
  return {
    "X-API-Key": c.apiKey,
    "X-API-Secret": c.apiSecret,
    "Content-Type": "application/json",
    Accept: "application/json",
  };
}

export async function gpCreatePayment(
  c: GpCreds,
  body: {
    amount: number;
    description: string;
    customer?: { name?: string; phone?: string };
    successUrl: string;
    errorUrl: string;
    metadata: Record<string, string>;
  },
): Promise<GpPayment> {
  const res = await fetch(BASE, {
    method: "POST",
    headers: headers(c),
    body: JSON.stringify({
      amount: Math.round(body.amount),
      currency: "XOF",
      description: body.description.slice(0, 480),
      customer: body.customer,
      success_url: body.successUrl,
      error_url: body.errorUrl,
      metadata: body.metadata,
    }),
  });
  const json = (await res.json().catch(() => null)) as {
    data?: GpPayment;
    message?: string;
  } | null;
  if (!res.ok || !json?.data?.reference) {
    throw new Error(json?.message || `GeniusPay a refusé la création du paiement (${res.status})`);
  }
  return json.data;
}

export async function gpGetPayment(c: GpCreds, reference: string): Promise<GpPayment | null> {
  const res = await fetch(`${BASE}/${encodeURIComponent(reference)}`, { headers: headers(c) });
  if (!res.ok) return null;
  const json = (await res.json().catch(() => null)) as { data?: GpPayment } | null;
  return json?.data ?? null;
}

export function checkoutUrl(p: GpPayment): string | null {
  return p.checkout_url || p.payment_url || null;
}

const enc = new TextEncoder();

function toHex(buf: ArrayBuffer) {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

async function hmacHex(secret: string, data: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return toHex(await crypto.subtle.sign("HMAC", key, enc.encode(data)));
}

/**
 * Vérifie la signature d'un webhook sur le corps BRUT.
 * Deux schémas sont acceptés (la doc est ambiguë) :
 *  - HMAC(timestamp + "." + corps), tolérance 300 s
 *  - HMAC(corps)
 * Le résultat n'est jamais utilisé seul : le webhook relit ensuite le paiement chez GeniusPay.
 */
export async function verifyWebhook(
  secret: string,
  rawBody: string,
  h: Headers,
  now = Date.now(),
): Promise<boolean> {
  const sigRaw = h.get("x-webhook-signature") || h.get("x-geniuspay-signature") || "";
  const sig = sigRaw
    .replace(/^sha256=/i, "")
    .trim()
    .toLowerCase();
  if (!sig || !secret) return false;
  const ts = h.get("x-webhook-timestamp") || h.get("x-geniuspay-timestamp") || "";
  if (ts) {
    const t = Number(ts);
    const ms = t < 1e12 ? t * 1000 : t;
    if (Number.isFinite(ms) && Math.abs(now - ms) <= 300_000) {
      if (safeEqual(await hmacHex(secret, `${ts}.${rawBody}`), sig)) return true;
    }
  }
  return safeEqual(await hmacHex(secret, rawBody), sig);
}

export function originOf(request: Request) {
  const env = process.env.PUBLIC_SITE_URL;
  if (env) return env.replace(/\/$/, "");
  return new URL(request.url).origin;
}

const PAYOUTS = "https://pay.genius.ci/api/v1/merchant/payouts";

/** Numéro au format international (Burkina par défaut). */
export function normalizePhone(raw: string) {
  const d = raw.replace(/[^0-9]/g, "");
  if (d.startsWith("226") && d.length >= 11) return `+${d}`;
  return `+226${d.replace(/^0+/, "")}`;
}

/** Virement mobile money vers un restaurant. idempotencyKey évite tout doublon. */
export async function gpCreatePayout(
  c: GpCreds,
  p: {
    walletId: string;
    amount: number;
    provider: string;
    phone: string;
    name: string;
    description: string;
    idempotencyKey: string;
    metadata: Record<string, string>;
  },
): Promise<{ reference: string; status: string }> {
  const phone = normalizePhone(p.phone);
  const res = await fetch(PAYOUTS, {
    method: "POST",
    headers: { ...headers(c), Authorization: `Bearer ${c.apiKey}` },
    body: JSON.stringify({
      wallet_id: p.walletId,
      recipient: { name: p.name, phone },
      destination: { type: "mobile_money", provider: p.provider, account: phone },
      amount: Math.round(p.amount),
      currency: "XOF",
      description: p.description.slice(0, 200),
      metadata: p.metadata,
      idempotency_key: p.idempotencyKey,
    }),
  });
  const json = (await res.json().catch(() => null)) as {
    data?: { payout?: { reference?: string; status?: string } };
    message?: string;
  } | null;
  const payout = json?.data?.payout;
  if (!res.ok || !payout?.reference) {
    throw new Error(json?.message || `Reversement refusé (${res.status})`);
  }
  return { reference: payout.reference, status: payout.status || "pending" };
}
