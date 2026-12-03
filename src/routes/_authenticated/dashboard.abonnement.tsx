import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useMyRestaurant } from "@/hooks/use-my-restaurant";
import { PLAN_PRICES, subscriptionQuote, type Billing, type PaidPlan } from "@/lib/pricing";
import { refreshPayments, startSubscriptionPayment } from "@/lib/payments.functions";

export const Route = createFileRoute("/_authenticated/dashboard/abonnement")({
  head: () => ({ meta: [{ title: "Abonnement — RestoBF" }] }),
  component: AbonnementPage,
});

type Row = {
  id: string;
  plan: string | null;
  months: number | null;
  amount: number;
  status: string;
  created_at: string;
  paid_at: string | null;
};

const STATUS_FR: Record<string, string> = {
  pending: "En attente",
  paid: "Payé",
  failed: "Échoué",
  cancelled: "Annulé",
  expired: "Expiré",
};

function AbonnementPage() {
  const { restaurant: r } = useMyRestaurant();
  const [billing, setBilling] = useState<Billing>("monthly");
  const [busy, setBusy] = useState<PaidPlan | null>(null);
  const [rows, setRows] = useState<Row[]>([]);

  const load = async () => {
    const { data } = await supabase
      .from("online_payments" as never)
      .select("id, plan, months, amount, status, created_at, paid_at")
      .eq("kind", "subscription")
      .order("created_at", { ascending: false })
      .limit(20);
    setRows((data as unknown as Row[]) ?? []);
  };

  useEffect(() => {
    // Retour de GeniusPay : on relit le paiement sans attendre le webhook.
    const back = new URLSearchParams(window.location.search).get("paiement");
    (back ? refreshPayments().catch(() => undefined) : Promise.resolve()).then(load);
    if (back === "ok") toast.success("Paiement reçu, votre abonnement se met à jour.");
    if (back === "echec") toast.error("Le paiement n'a pas abouti.");
  }, []);

  const pay = async (plan: PaidPlan) => {
    setBusy(plan);
    try {
      const { url } = await startSubscriptionPayment({ data: { plan, billing } });
      window.location.href = url;
    } catch (e) {
      setBusy(null);
      toast.error(e instanceof Error ? e.message : "Paiement indisponible");
    }
  };

  const endIso = r?.subscription_status === "trial" ? r?.trial_ends_at : r?.subscription_ends_at;
  const end = endIso ? new Date(endIso).toLocaleDateString("fr-FR") : null;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <p className="text-xs uppercase tracking-[0.3em] text-terracotta font-bold mb-2">
        Abonnement
      </p>
      <h1 className="text-3xl font-black mb-2">Votre abonnement RestoBF</h1>
      <p className="text-sm text-muted-foreground mb-6">
        Formule actuelle : <strong>{r?.plan ?? "-"}</strong>
        {r?.subscription_status ? ` (${r.subscription_status})` : ""}
        {end ? `, jusqu'au ${end}` : ""}. Un paiement prolonge votre abonnement à partir de sa date
        de fin.
      </p>

      <div className="inline-flex rounded-lg border border-border p-1 mb-6">
        {(["monthly", "yearly"] as Billing[]).map((b) => (
          <button
            key={b}
            onClick={() => setBilling(b)}
            className={`px-4 py-1.5 text-sm rounded-md ${billing === b ? "bg-terracotta text-white font-bold" : ""}`}
          >
            {b === "monthly" ? "Mensuel" : "Annuel (-20 %)"}
          </button>
        ))}
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        {(Object.keys(PLAN_PRICES) as PaidPlan[]).map((p) => {
          const q = subscriptionQuote(p, billing);
          return (
            <div key={p} className="p-5 rounded-xl border border-border bg-card flex flex-col">
              <h2 className="font-bold text-lg">{q.label}</h2>
              <p className="text-2xl font-black mt-2">{q.amount.toLocaleString("fr-FR")} FCFA</p>
              <p className="text-xs text-muted-foreground mb-4">pour {q.months} mois</p>
              <button
                onClick={() => pay(p)}
                disabled={busy !== null}
                className="mt-auto px-4 py-2.5 rounded-lg bg-terracotta text-white font-bold text-sm disabled:opacity-50"
              >
                {busy === p ? "Redirection..." : "Payer"}
              </button>
            </div>
          );
        })}
      </div>

      {rows.length > 0 && (
        <div className="mt-10">
          <h2 className="font-bold mb-3">Historique</h2>
          <div className="rounded-xl border border-border divide-y divide-border">
            {rows.map((x) => (
              <div key={x.id} className="flex justify-between gap-3 px-4 py-3 text-sm">
                <span>
                  {new Date(x.created_at).toLocaleDateString("fr-FR")} · {x.plan} · {x.months} mois
                </span>
                <span className="font-medium">
                  {Number(x.amount).toLocaleString("fr-FR")} FCFA ·{" "}
                  {STATUS_FR[x.status] ?? x.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
