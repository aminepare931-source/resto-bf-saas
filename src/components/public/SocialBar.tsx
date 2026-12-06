import type { ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Facebook, Instagram, MessageCircle, Music2, Youtube } from "lucide-react";

export type SocialMap = {
  facebook?: string;
  instagram?: string;
  tiktok?: string;
  youtube?: string;
  x?: string;
} | null | undefined;

export const SOCIAL_KEYS = ["facebook", "instagram", "tiktok", "youtube", "x"] as const;
export type SocialKey = (typeof SOCIAL_KEYS)[number];

export const SOCIAL_META: Record<SocialKey, { label: string; base: string; placeholder: string }> = {
  facebook: { label: "Facebook", base: "https://facebook.com/", placeholder: "https://facebook.com/votre-page" },
  instagram: { label: "Instagram", base: "https://instagram.com/", placeholder: "@votre_compte" },
  tiktok: { label: "TikTok", base: "https://tiktok.com/@", placeholder: "@votre_compte" },
  youtube: { label: "YouTube", base: "https://youtube.com/@", placeholder: "https://youtube.com/@votre-chaine" },
  x: { label: "X (Twitter)", base: "https://x.com/", placeholder: "@votre_compte" },
};

/** Accepte une URL complète ou juste un nom (@nom) et renvoie une URL https sûre, ou null. */
export function socialUrl(key: SocialKey, raw: string | undefined | null): string | null {
  const v = (raw ?? "").trim();
  if (!v) return null;
  if (/^https?:\/\//i.test(v)) {
    try {
      const u = new URL(v);
      return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
    } catch {
      return null;
    }
  }
  if (/^[a-z]+:/i.test(v) || v.includes(" ")) return null;
  const handle = v.replace(/^@/, "").replace(/^\/+/, "");
  if (!/^[A-Za-z0-9._-]{1,60}$/.test(handle)) return null;
  return SOCIAL_META[key].base + handle;
}

export const SOCIAL_BRAND: Record<string, string> = {
  facebook: "#1877f2",
  instagram: "#e1306c",
  tiktok: "#111111",
  youtube: "#ff0000",
  x: "#111111",
  whatsapp: "#25d366",
};

export type SocialItem = { key: string; label: string; url: string };

export function socialItems(
  social: SocialMap,
  whatsapp?: string | null,
): SocialItem[] {
  const items: SocialItem[] = [];
  for (const k of SOCIAL_KEYS) {
    const url = socialUrl(k, social?.[k]);
    if (url) items.push({ key: k, label: SOCIAL_META[k].label, url });
  }
  const digits = (whatsapp ?? "").replace(/[^0-9]/g, "");
  if (digits.length >= 8) items.push({ key: "whatsapp", label: "WhatsApp", url: `https://wa.me/${digits}` });
  return items;
}

function XIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
      <path d="M4 4l16 16M20 4L4 20" />
    </svg>
  );
}

export function socialIcon(key: string, size = 20): ReactNode {
  switch (key) {
    case "facebook":
      return <Facebook size={size} />;
    case "instagram":
      return <Instagram size={size} />;
    case "tiktok":
      return <Music2 size={size} />;
    case "youtube":
      return <Youtube size={size} />;
    case "x":
      return <XIcon size={size} />;
    default:
      return <MessageCircle size={size} />;
  }
}

/** Boutons ronds vers les comptes du restaurant. Ne rend rien si aucun lien. */
/** Compte un clic (anonyme, sans bloquer la navigation). */
export function trackClick(restaurantId: string | undefined, network: string) {
  if (!restaurantId) return;
  void Promise.resolve(
    supabase.rpc("track_social_click" as never, { p_restaurant: restaurantId, p_network: network } as never),
  ).catch(() => undefined);
}

export function SocialBar({
  items,
  restaurantId,
  size = 20,
  className = "",
  linkClassName = "",
  style,
}: {
  items: SocialItem[];
  restaurantId?: string;
  size?: number;
  className?: string;
  linkClassName?: string;
  style?: React.CSSProperties;
}) {
  if (items.length === 0) return null;
  return (
    <div className={className}>
      {items.map((s) => (
        <a
          key={s.key}
          href={s.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={s.label}
          title={s.label}
          onClick={() => trackClick(restaurantId, s.key)}
          className={linkClassName}
          style={style}
        >
          {socialIcon(s.key, size)}
        </a>
      ))}
    </div>
  );
}
