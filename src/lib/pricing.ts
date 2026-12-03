// Tarifs d'abonnement RestoBF (FCFA). Source unique, utilisée côté serveur pour fixer le montant à payer.
// Annuel : 12 mois au tarif "annuel" (-20 %), comme annoncé sur la page tarifs.
export type PaidPlan = "basique" | "standard" | "premium";
export type Billing = "monthly" | "yearly";

export const PLAN_PRICES: Record<PaidPlan, { monthly: number; yearly: number; label: string }> = {
  basique: { monthly: 2500, yearly: 2000, label: "Basique" },
  standard: { monthly: 5000, yearly: 4000, label: "Standard Pro" },
  premium: { monthly: 7500, yearly: 6000, label: "Premium VIP" },
};

export function subscriptionQuote(plan: PaidPlan, billing: Billing) {
  const p = PLAN_PRICES[plan];
  const months = billing === "yearly" ? 12 : 1;
  const amount = (billing === "yearly" ? p.yearly : p.monthly) * months;
  return { months, amount, label: p.label };
}
