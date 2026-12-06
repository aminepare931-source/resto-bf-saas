import { useEffect, useState } from "react";
import { toast } from "sonner";
import QRCode from "qrcode";
import { Check, Copy, ExternalLink, TriangleAlert } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  SOCIAL_BRAND,
  SOCIAL_KEYS,
  SOCIAL_META,
  socialIcon,
  socialUrl,
  type SocialKey,
} from "@/components/public/SocialBar";

type Links = Partial<Record<SocialKey, string>>;
type Stat = { network: string; clicks: number };

const NAMES: Record<string, string> = {
  facebook: "Facebook",
  instagram: "Instagram",
  tiktok: "TikTok",
  youtube: "YouTube",
  x: "X",
  whatsapp: "WhatsApp",
  menu: "Menu",
  reserver: "Réservation",
  actualites: "Actualités",
};

export function SocialSettings({
  restaurantId,
  value,
  onChange,
}: {
  restaurantId: string | null;
  value: Links;
  onChange: (v: Links) => void;
}) {
  const [slug, setSlug] = useState<string | null>(null);
  const [qr, setQr] = useState<string>("");
  const [stats, setStats] = useState<Stat[]>([]);
  const [days, setDays] = useState(30);

  useEffect(() => {
    if (!restaurantId) return;
    supabase
      .from("restaurants")
      .select("slug")
      .eq("id", restaurantId)
      .maybeSingle()
      .then(({ data }) => setSlug((data as { slug?: string } | null)?.slug ?? null));
  }, [restaurantId]);

  useEffect(() => {
    if (!restaurantId) return;
    Promise.resolve(
      supabase.rpc(
        "social_click_stats" as never,
        { p_restaurant: restaurantId, p_days: days } as never,
      ),
    )
      .then(({ data }) => setStats((data as unknown as Stat[]) ?? []))
      .catch(() => setStats([]));
  }, [restaurantId, days]);

  const linkUrl = slug ? `${window.location.origin}/${slug}/liens` : "";
  useEffect(() => {
    if (linkUrl)
      QRCode.toDataURL(linkUrl, { margin: 1, width: 220 })
        .then(setQr)
        .catch(() => setQr(""));
  }, [linkUrl]);

  const maxClicks = Math.max(1, ...stats.map((s) => Number(s.clicks)));
  const total = stats.reduce((a, s) => a + Number(s.clicks), 0);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs text-muted-foreground mb-3">
          Collez le lien de votre page ou écrivez simplement votre nom (@moncompte). Les boutons
          apparaissent sur tout votre site. WhatsApp utilise le numéro de vos Paramètres.
        </p>
        <div className="space-y-2.5">
          {SOCIAL_KEYS.map((k) => {
            const raw = value[k] ?? "";
            const url = socialUrl(k, raw);
            const bad = raw.trim() !== "" && !url;
            return (
              <div key={k}>
                <div className="flex items-center gap-2">
                  <span
                    className="grid place-items-center w-9 h-9 rounded-full text-white shrink-0"
                    style={{ background: SOCIAL_BRAND[k] }}
                  >
                    {socialIcon(k, 17)}
                  </span>
                  <input
                    className="flex-1 px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    placeholder={SOCIAL_META[k].placeholder}
                    value={raw}
                    onChange={(e) => onChange({ ...value, [k]: e.target.value })}
                    aria-label={SOCIAL_META[k].label}
                  />
                  {url && (
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 rounded-md border border-border hover:bg-accent"
                      aria-label={`Tester le lien ${SOCIAL_META[k].label}`}
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                  {url && <Check className="w-4 h-4 text-emerald-500 shrink-0" />}
                  {bad && <TriangleAlert className="w-4 h-4 text-amber-500 shrink-0" />}
                </div>
                {bad && (
                  <p className="text-xs text-amber-600 mt-1 ml-11">
                    Lien non reconnu : utilisez @nom ou une adresse https://
                  </p>
                )}
                {url && (
                  <p className="text-[11px] text-muted-foreground mt-0.5 ml-11 truncate">{url}</p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {linkUrl && (
        <div className="p-4 rounded-xl border border-border bg-card flex gap-4 items-center flex-wrap">
          {qr && (
            <img
              src={qr}
              alt="QR code de votre page de liens"
              className="w-28 h-28 rounded-lg bg-white p-1"
            />
          )}
          <div className="flex-1 min-w-[200px]">
            <p className="font-bold text-sm">Votre page de liens</p>
            <p className="text-xs text-muted-foreground mb-2">
              Une seule adresse pour votre bio Instagram ou TikTok : menu, commande WhatsApp,
              réservation, actualités et tous vos réseaux.
            </p>
            <p className="font-mono text-xs break-all mb-2">{linkUrl}</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(linkUrl);
                  toast.success("Lien copié");
                }}
                className="px-3 py-1.5 rounded-lg border border-border text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5" /> Copier
              </button>
              <a
                href={linkUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-lg border border-border text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" /> Ouvrir
              </a>
            </div>
          </div>
        </div>
      )}

      <div>
        <div className="flex items-center justify-between mb-2">
          <p className="font-bold text-sm">Clics sur vos réseaux ({total})</p>
          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="text-xs px-2 py-1 rounded-md border border-border bg-background"
          >
            <option value={7}>7 jours</option>
            <option value={30}>30 jours</option>
            <option value={90}>90 jours</option>
          </select>
        </div>
        {stats.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            Aucun clic pour l'instant. Les clics sur vos boutons et sur votre page de liens
            apparaîtront ici.
          </p>
        ) : (
          <div className="space-y-1.5">
            {stats.map((s) => (
              <div key={s.network} className="text-sm">
                <div className="flex justify-between">
                  <span>{NAMES[s.network] ?? s.network}</span>
                  <b>{s.clicks}</b>
                </div>
                <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full"
                    style={{
                      width: `${(Number(s.clicks) / maxClicks) * 100}%`,
                      background: SOCIAL_BRAND[s.network] ?? "#c2410c",
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
