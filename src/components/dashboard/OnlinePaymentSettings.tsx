import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  getPaymentSettingsStatus,
  removePaymentSettings,
  savePaymentSettings,
} from "@/lib/payments.functions";

export function OnlinePaymentSettings() {
  const [status, setStatus] = useState<{
    configured: boolean;
    sandbox: boolean;
    restaurantId: string | null;
  } | null>(null);
  const [apiKey, setApiKey] = useState("");
  const [apiSecret, setApiSecret] = useState("");
  const [webhookSecret, setWebhookSecret] = useState("");
  const [sandbox, setSandbox] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);

  const load = () =>
    getPaymentSettingsStatus()
      .then((s) => {
        setStatus(s);
        setSandbox(s.sandbox);
      })
      .catch(() => setStatus({ configured: false, sandbox: true, restaurantId: null }));

  useEffect(() => {
    load();
  }, []);

  if (!status) return null;
  const webhookUrl = status.restaurantId
    ? `${window.location.origin}/api/geniuspay/order/${status.restaurantId}`
    : "";
  const show = !status.configured || editing;

  const save = async () => {
    setSaving(true);
    try {
      await savePaymentSettings({ data: { apiKey, apiSecret, webhookSecret, sandbox } });
      toast.success("Paiement en ligne activé");
      setApiKey("");
      setApiSecret("");
      setWebhookSecret("");
      setEditing(false);
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Enregistrement impossible");
    }
    setSaving(false);
  };

  const remove = async () => {
    if (!confirm("Désactiver le paiement en ligne et effacer vos clés ?")) return;
    await removePaymentSettings();
    toast.success("Paiement en ligne désactivé");
    await load();
  };

  const input = "w-full px-3 py-2 rounded-lg border border-border bg-background text-sm font-mono";

  return (
    <div className="mb-8 p-6 rounded-xl border border-border bg-card">
      <div className="flex items-start justify-between gap-3 mb-2">
        <div>
          <h2 className="text-lg font-semibold">Paiement en ligne (GeniusPay)</h2>
          <p className="text-sm text-muted-foreground">
            Vos clients paient leur commande par Orange Money, Moov, Wave ou carte. L'argent arrive
            directement sur votre compte GeniusPay.
          </p>
        </div>
        {status.configured && (
          <span
            className={`shrink-0 text-xs font-bold px-2.5 py-1 rounded-full ${status.sandbox ? "bg-amber-500/15 text-amber-600" : "bg-emerald-500/15 text-emerald-600"}`}
          >
            {status.sandbox ? "Mode test" : "Actif"}
          </span>
        )}
      </div>

      {status.configured && !editing && (
        <div className="flex gap-2 mt-3">
          <button
            onClick={() => setEditing(true)}
            className="px-3 py-2 text-sm rounded-lg border border-border hover:bg-accent"
          >
            Modifier les clés
          </button>
          <button
            onClick={remove}
            className="px-3 py-2 text-sm rounded-lg border border-border text-destructive hover:bg-accent"
          >
            Désactiver
          </button>
        </div>
      )}

      {show && (
        <div className="space-y-3 mt-4">
          <ol className="text-sm text-muted-foreground list-decimal pl-5 space-y-1">
            <li>Créez votre compte marchand sur pay.genius.ci et copiez vos clés API.</li>
            <li>
              Dans GeniusPay, ajoutez cette adresse de webhook, puis copiez le secret qu'il vous
              donne (commence par whsec_) :
            </li>
          </ol>
          {webhookUrl && (
            <div className="flex gap-2">
              <input readOnly value={webhookUrl} className={input} />
              <button
                onClick={() => {
                  navigator.clipboard?.writeText(webhookUrl);
                  toast.success("Adresse copiée");
                }}
                className="px-3 rounded-lg border border-border text-sm hover:bg-accent"
              >
                Copier
              </button>
            </div>
          )}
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
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={sandbox}
              onChange={(e) => setSandbox(e.target.checked)}
            />
            Mode test (aucun vrai argent). Décochez quand vous passez en production.
          </label>
          <div className="flex gap-2">
            <button
              onClick={save}
              disabled={saving || !apiKey || !apiSecret || !webhookSecret}
              className="px-4 py-2 text-sm font-bold rounded-lg bg-terracotta text-white disabled:opacity-50"
            >
              {saving ? "Enregistrement..." : "Enregistrer"}
            </button>
            {editing && (
              <button
                onClick={() => setEditing(false)}
                className="px-4 py-2 text-sm rounded-lg border border-border"
              >
                Annuler
              </button>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            Vos clés sont stockées côté serveur et ne sont jamais réaffichées. Le mode test ou
            production dépend des clés que vous collez (pk_sandbox ou pk_live).
          </p>
        </div>
      )}
    </div>
  );
}
