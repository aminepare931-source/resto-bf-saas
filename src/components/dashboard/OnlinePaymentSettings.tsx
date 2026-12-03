import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import {
  enablePlatformCollection,
  getPaymentSettingsStatus,
  removePaymentSettings,
  savePaymentSettings,
} from "@/lib/payments.functions";

type Status = Awaited<ReturnType<typeof getPaymentSettingsStatus>>;

const METHODS = [
  { id: "orange_money", label: "Orange Money" },
  { id: "moov_money", label: "Moov Money" },
  { id: "wave", label: "Wave" },
] as const;

const fcfa = (n: number) => `${Math.round(n).toLocaleString("fr-FR")} FCFA`;

export function OnlinePaymentSettings() {
  const [status, setStatus] = useState<Status | null>(null);
  const [method, setMethod] = useState<(typeof METHODS)[number]["id"]>("orange_money");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [advanced, setAdvanced] = useState(false);
  const [apiKey, setApiKey] = useState("");
  const [apiSecret, setApiSecret] = useState("");
  const [webhookSecret, setWebhookSecret] = useState("");
  const [sandbox, setSandbox] = useState(true);
  const [balance, setBalance] = useState<{ collected: number; paidOut: number } | null>(null);

  const load = async () => {
    try {
      const s = await getPaymentSettingsStatus();
      setStatus(s);
      setSandbox(s.sandbox);
      if (s.mode === "platform") {
        const [{ data: pays }, { data: outs }] = await Promise.all([
          supabase
            .from("online_payments" as never)
            .select("amount, fee")
            .eq("kind", "order")
            .eq("collected_by", "platform")
            .eq("status", "paid"),
          supabase
            .from("restaurant_payouts" as never)
            .select("amount")
            .neq("status", "failed"),
        ]);
        setBalance({
          collected: ((pays as any[]) ?? []).reduce(
            (a, p) => a + Number(p.amount) - Number(p.fee),
            0,
          ),
          paidOut: ((outs as any[]) ?? []).reduce((a, o) => a + Number(o.amount), 0),
        });
      }
    } catch {
      setStatus({
        configured: false,
        sandbox: true,
        restaurantId: null,
        mode: null,
        payoutMethod: null,
        payoutPhone: null,
      });
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (!status) return null;

  const activate = async () => {
    setBusy(true);
    try {
      await enablePlatformCollection({ data: { method, phone } });
      toast.success("Paiement en ligne activé");
      setPhone("");
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Activation impossible");
    }
    setBusy(false);
  };

  const saveOwnKeys = async () => {
    setBusy(true);
    try {
      await savePaymentSettings({ data: { apiKey, apiSecret, webhookSecret, sandbox } });
      toast.success("Paiement en ligne activé avec vos clés");
      setApiKey("");
      setApiSecret("");
      setWebhookSecret("");
      setAdvanced(false);
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Enregistrement impossible");
    }
    setBusy(false);
  };

  const remove = async () => {
    if (!confirm("Désactiver le paiement en ligne ?")) return;
    await removePaymentSettings();
    setBalance(null);
    toast.success("Paiement en ligne désactivé");
    await load();
  };

  const input = "w-full px-3 py-2 rounded-lg border border-border bg-background text-sm";
  const webhookUrl = status.restaurantId
    ? `${window.location.origin}/api/geniuspay/order/${status.restaurantId}`
    : "";
  const methodLabel = METHODS.find((m) => m.id === status.payoutMethod)?.label ?? "";

  return (
    <div className="mb-8 p-6 rounded-xl border border-border bg-card">
      <div className="flex items-start justify-between gap-3 mb-2">
        <div>
          <h2 className="text-lg font-semibold">Paiement en ligne</h2>
          <p className="text-sm text-muted-foreground">
            Vos clients paient leur commande depuis leur téléphone (Orange Money, Moov, Wave,
            carte).
          </p>
        </div>
        {status.configured && (
          <span className="shrink-0 text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-600">
            {status.mode === "own_keys" && status.sandbox ? "Mode test" : "Actif"}
          </span>
        )}
      </div>

      {status.configured && status.mode === "platform" && (
        <div className="mt-3 space-y-3">
          <p className="text-sm">
            Chaque paiement est reversé automatiquement sur votre {methodLabel}{" "}
            <strong>{status.payoutPhone}</strong>.
          </p>
          {balance && (
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-3 rounded-lg bg-background border border-border">
                <p className="text-xs text-muted-foreground">Encaissé</p>
                <p className="font-bold text-sm">{fcfa(balance.collected)}</p>
              </div>
              <div className="p-3 rounded-lg bg-background border border-border">
                <p className="text-xs text-muted-foreground">Déjà reversé</p>
                <p className="font-bold text-sm">{fcfa(balance.paidOut)}</p>
              </div>
              <div className="p-3 rounded-lg bg-background border border-border">
                <p className="text-xs text-muted-foreground">À recevoir</p>
                <p className="font-bold text-sm text-emerald-600">
                  {fcfa(balance.collected - balance.paidOut)}
                </p>
              </div>
            </div>
          )}
          <button
            onClick={remove}
            className="px-3 py-2 text-sm rounded-lg border border-border text-destructive hover:bg-accent"
          >
            Désactiver
          </button>
        </div>
      )}

      {status.configured && status.mode === "own_keys" && (
        <div className="mt-3 space-y-2">
          <p className="text-sm text-muted-foreground">
            Vous utilisez vos propres clés GeniusPay : l'argent arrive directement chez vous.
          </p>
          {webhookUrl && (
            <p className="text-xs break-all">
              Adresse de webhook à déclarer dans GeniusPay :{" "}
              <span className="font-mono">{webhookUrl}</span>
            </p>
          )}
          <button
            onClick={remove}
            className="px-3 py-2 text-sm rounded-lg border border-border text-destructive hover:bg-accent"
          >
            Désactiver
          </button>
        </div>
      )}

      {!status.configured && (
        <div className="space-y-3 mt-4">
          <p className="text-sm">
            Indiquez où vous voulez recevoir l'argent. C'est tout, on s'occupe du reste.
          </p>
          <div className="flex flex-wrap gap-2">
            {METHODS.map((m) => (
              <button
                key={m.id}
                onClick={() => setMethod(m.id)}
                className={`px-3 py-2 rounded-lg text-sm border ${method === m.id ? "border-terracotta bg-terracotta/10 font-bold" : "border-border"}`}
              >
                {m.label}
              </button>
            ))}
          </div>
          <input
            className={input}
            inputMode="tel"
            placeholder="Votre numéro (ex. 70 00 00 00)"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
          <button
            onClick={activate}
            disabled={busy || phone.replace(/\D/g, "").length < 8}
            className="px-4 py-2 text-sm font-bold rounded-lg bg-terracotta text-white disabled:opacity-50"
          >
            {busy ? "Activation..." : "Activer le paiement en ligne"}
          </button>
          <p className="text-xs text-muted-foreground">
            RestoBF encaisse le paiement de vos clients puis vous le reverse automatiquement, tout
            de suite. Vous suivez ici ce qui vous a été versé.
          </p>

          <button
            onClick={() => setAdvanced(!advanced)}
            className="text-xs underline text-muted-foreground"
          >
            {advanced ? "Masquer" : "Option avancée : utiliser mon propre compte GeniusPay"}
          </button>
          {advanced && (
            <div className="space-y-3">
              {webhookUrl && (
                <p className="text-xs break-all">
                  Adresse de webhook à déclarer dans GeniusPay :{" "}
                  <span className="font-mono">{webhookUrl}</span>
                </p>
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
                Mode test
              </label>
              <button
                onClick={saveOwnKeys}
                disabled={busy || !apiKey || !apiSecret || !webhookSecret}
                className="px-4 py-2 text-sm font-bold rounded-lg border border-border disabled:opacity-50"
              >
                Enregistrer mes clés
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
