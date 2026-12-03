import { useEffect, useState } from "react";
import { toast } from "sonner";
import { getPayoutOverview, recordPayout, retryPayouts } from "@/lib/payments.functions";

type Row = Awaited<ReturnType<typeof getPayoutOverview>>[number];
const fcfa = (n: number) => `${Math.round(n).toLocaleString("fr-FR")} FCFA`;

export function PayoutsManager() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = () =>
    getPayoutOverview()
      .then(setRows)
      .catch((e) => toast.error(e.message));
  useEffect(() => {
    load();
  }, []);

  const pay = async (r: Row) => {
    const raw = prompt(
      `Montant reversé à ${r.name} (dû : ${fcfa(r.due)})`,
      String(Math.round(r.due)),
    );
    const amount = Number(raw);
    if (!raw || !Number.isFinite(amount) || amount <= 0) return;
    setBusy(r.id);
    try {
      await recordPayout({ data: { restaurantId: r.id, amount: Math.round(amount) } });
      toast.success("Reversement enregistré");
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erreur");
    }
    setBusy(null);
  };

  const retry = async () => {
    setBusy("retry");
    try {
      await retryPayouts();
      toast.success("Reversements automatiques relancés");
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erreur");
    }
    setBusy(null);
  };

  if (!rows) return <p className="text-sm text-muted-foreground">Chargement...</p>;
  if (rows.length === 0)
    return <p className="text-sm text-muted-foreground">Aucun paiement encaissé pour l'instant.</p>;

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Sommes encaissées par RestoBF pour le compte des restaurants. Après avoir envoyé l'argent
        (Orange, Moov, Wave), enregistrez le reversement ici. Les reversements automatiques partent
        dès qu'un client paie ; ce bouton relance ceux qui ont échoué.
      </p>
      <button
        onClick={retry}
        disabled={busy === "retry"}
        className="px-3 py-1.5 rounded-lg border border-border text-sm font-bold disabled:opacity-40"
      >
        Relancer les reversements automatiques
      </button>
      <div className="rounded-xl border border-border divide-y divide-border">
        {rows.map((r) => (
          <div
            key={r.id}
            className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
          >
            <div>
              <p className="font-bold">{r.name}</p>
              <p className="text-xs text-muted-foreground">
                {r.method ?? "-"} {r.phone ?? ""} · encaissé {fcfa(r.collected)} · reversé{" "}
                {fcfa(r.paidOut)}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-black">{fcfa(r.due)}</span>
              <button
                onClick={() => pay(r)}
                disabled={busy === r.id || r.due <= 0}
                className="px-3 py-1.5 rounded-lg bg-gradient-gold text-[#0a0a0f] font-bold disabled:opacity-40"
              >
                Reverser
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
