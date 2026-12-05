import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  getPaymentSettingsStatus,
  removePaymentSettings,
  savePaymentSettings,
} from "@/lib/payments.functions";

type Status = Awaited<ReturnType<typeof getPaymentSettingsStatus>>;

/**
 * Option avancée, volontairement discrète : paiement en ligne des commandes avec les clés API
 * GeniusPay du restaurant (développeurs ou clients hors Afrique de l'Ouest).
 * Les restaurateurs "classiques" utilisent leur code marchand Orange Money / Wave dans la section ci-dessus.
 */
export function OnlinePaymentSettings() {
  const [status, setStatus] = useState<Status | null>(null);
  const [read, setRead] = useState(false);
  const [apiKey, setApiKey] = useState("");
  const [apiSecret, setApiSecret] = useState("");
  const [webhookSecret, setWebhookSecret] = useState("");
  const [sandbox, setSandbox] = useState(true);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const s = await getPaymentSettingsStatus();
      setStatus(s);
      setSandbox(s.sandbox);
    } catch {
      setStatus(null);
    }
  };
  useEffect(() => {
    load();
  }, []);

  const webhookUrl = status?.restaurantId
    ? `${window.location.origin}/api/geniuspay/order/${status.restaurantId}`
    : "";

  const save = async () => {
    setBusy(true);
    try {
      await savePaymentSettings({ data: { apiKey, apiSecret, webhookSecret, sandbox } });
      toast.success("Clés enregistrées : le paiement en ligne est activé");
      setApiKey("");
      setApiSecret("");
      setWebhookSecret("");
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Enregistrement impossible");
    }
    setBusy(false);
  };

  const remove = async () => {
    if (!confirm("Désactiver le paiement en ligne et effacer vos clés ?")) return;
    await removePaymentSettings();
    toast.success("Paiement en ligne désactivé");
    await load();
  };

  const input = "w-full px-3 py-2 rounded-lg border border-border bg-background text-sm font-mono";

  return (
    <details className="mt-12 rounded-xl border border-dashed border-border p-4 text-sm">
      <summary className="cursor-pointer text-muted-foreground select-none">
        Avancé : paiement en ligne par clés API (développeurs)
      </summary>

      <div className="mt-4 space-y-4">
        <div className="space-y-2 text-muted-foreground">
          <p className="font-semibold text-foreground">À lire avant de continuer</p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              Cette option est pour les personnes qui ont{" "}
              <strong>leur propre compte marchand GeniusPay</strong> (pay.genius.ci). Si vous
              encaissez avec un code marchand Orange Money ou Wave, vous n'en avez pas besoin :
              configurez simplement vos moyens de paiement ci-dessus.
            </li>
            <li>
              Vérifiez d'abord que GeniusPay est disponible dans votre pays et que vos opérateurs
              (Orange, Moov, Wave, carte) sont activés sur votre compte. RestoBF ne peut pas le
              vérifier pour vous.
            </li>
            <li>
              Les paiements de vos clients arrivent <strong>sur votre compte GeniusPay</strong>,
              jamais chez RestoBF. Les frais de GeniusPay s'appliquent. RestoBF n'est pas
              responsable des paiements, des remboursements ou des litiges.
            </li>
            <li>
              Commencez par vos clés <strong>sandbox</strong> (pk_sandbox_..., mode test) et faites
              une commande d'essai complète avant de passer en production.
            </li>
            <li>
              Dans GeniusPay, déclarez cette adresse de webhook, puis copiez le secret qu'il vous
              donne (whsec_...) :
              {webhookUrl && (
                <span className="block mt-1 font-mono text-xs break-all text-foreground">
                  {webhookUrl}
                </span>
              )}
            </li>
            <li>
              Une fois activé, vos clients voient un bouton « Payer en ligne » après avoir envoyé
              leur commande. Le code marchand reste disponible en alternative.
            </li>
          </ul>
        </div>

        {status?.configured ? (
          <div className="space-y-2">
            <p>
              Paiement en ligne <strong>actif</strong>
              {status.sandbox ? " (mode test)" : ""}. Vos clés ne sont jamais réaffichées.
            </p>
            <button
              onClick={remove}
              className="px-3 py-2 rounded-lg border border-border text-destructive hover:bg-accent"
            >
              Désactiver et effacer les clés
            </button>
            <p className="text-xs text-muted-foreground">
              Pour changer de clés, désactivez puis enregistrez les nouvelles.
            </p>
          </div>
        ) : (
          <>
            <label className="flex items-start gap-2">
              <input
                type="checkbox"
                className="mt-1"
                checked={read}
                onChange={(e) => setRead(e.target.checked)}
              />
              <span>J'ai lu ces instructions et j'ai mon propre compte GeniusPay.</span>
            </label>
            {read && (
              <div className="space-y-3">
                <input
                  className={input}
                  placeholder="Clé API (pk_...)"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  autoComplete="off"
                />
                <input
                  className={input}
                  type="password"
                  placeholder="Clé secrète (sk_...)"
                  value={apiSecret}
                  onChange={(e) => setApiSecret(e.target.value)}
                  autoComplete="new-password"
                />
                <input
                  className={input}
                  type="password"
                  placeholder="Secret du webhook (whsec_...)"
                  value={webhookSecret}
                  onChange={(e) => setWebhookSecret(e.target.value)}
                  autoComplete="new-password"
                />
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={sandbox}
                    onChange={(e) => setSandbox(e.target.checked)}
                  />
                  Ce sont des clés de test (sandbox)
                </label>
                <button
                  onClick={save}
                  disabled={busy || !apiKey || !apiSecret || !webhookSecret}
                  className="px-4 py-2 font-bold rounded-lg bg-terracotta text-white disabled:opacity-50"
                >
                  {busy ? "Enregistrement..." : "Enregistrer et activer"}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </details>
  );
}
