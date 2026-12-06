import { useEffect, useState, type ReactNode } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, Link2, Share2, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { StorageImage } from "@/components/StorageImage";
import { SocialBar, socialItems } from "@/components/public/SocialBar";
import { isSiteOffline } from "@/lib/plans";

export type BlogResto = {
  id: string;
  name: string;
  slug: string;
  plan: string | null;
  logo_url: string | null;
  primary_color: string | null;
  whatsapp: string | null;
  social_links: Record<string, string> | null;
  subscription_status: string | null;
  description: string | null;
};
export type BlogPost = {
  id: string;
  title: string;
  body: string;
  photos: string[];
  created_at: string;
  publish_at: string;
  category: string | null;
  pinned: boolean;
  views: number;
};

export const POST_COLS = "id, title, body, photos, created_at, publish_at, category, pinned, views";

export async function fetchBlogResto(slug: string): Promise<BlogResto | null> {
  const { data } = await supabase
    .from("public_restaurants" as never)
    .select(
      "id, name, slug, plan, logo_url, primary_color, whatsapp, social_links, subscription_status, description",
    )
    .eq("slug", slug)
    .maybeSingle();
  const r = (data as unknown as BlogResto | null) ?? null;
  if (!r || isSiteOffline(r.subscription_status)) return null;
  return r;
}

export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });

export function NotFound({ slug }: { slug: string }) {
  return (
    <div className="min-h-screen grid place-items-center px-6 text-center bg-[#faf7f2] text-[#1c1917]">
      <div>
        <p className="font-bold mb-2">Page introuvable</p>
        <a href={`/${slug}`} className="underline text-sm">
          Retour au restaurant
        </a>
      </div>
    </div>
  );
}

export function BlogShell({
  r,
  brand,
  socials,
  children,
  back,
}: {
  r: BlogResto;
  brand: string;
  socials: ReturnType<typeof socialItems>;
  children: ReactNode;
  back: { href: string; label: string };
}) {
  return (
    <div
      className="min-h-screen bg-[#faf7f2] text-[#1c1917]"
      style={{ ["--brand" as string]: brand }}
    >
      <header className="sticky top-0 z-20 backdrop-blur bg-white/85 border-b border-black/10">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center gap-3">
          <a
            href={back.href}
            className="p-2 -ml-2 rounded-full hover:bg-black/5"
            aria-label={back.label}
          >
            <ArrowLeft className="w-5 h-5" />
          </a>
          {r.logo_url && (
            <StorageImage path={r.logo_url} alt="" className="w-8 h-8 rounded-full object-cover" />
          )}
          <p className="font-black truncate">{r.name}</p>
          <a
            href={`/${r.slug}`}
            className="ml-auto text-sm font-semibold px-3 py-1.5 rounded-full text-white"
            style={{ background: brand }}
          >
            Voir le menu
          </a>
        </div>
      </header>
      {children}
      <footer className="border-t border-black/10 bg-white mt-16">
        <div className="max-w-5xl mx-auto px-4 py-10 text-center">
          {socials.length > 0 && (
            <>
              <p className="text-sm font-semibold mb-3">Suivez-nous</p>
              <SocialBar
                items={socials}
                size={20}
                restaurantId={r.id}
                className="flex justify-center gap-3"
                linkClassName="grid place-items-center w-11 h-11 rounded-full text-white transition-transform hover:scale-110"
                style={{ background: brand }}
              />
            </>
          )}
          <p className="text-xs opacity-50 mt-6">
            © {new Date().getFullYear()} {r.name}
          </p>
        </div>
      </footer>
    </div>
  );
}

export function ShareBar({ title, url, brand }: { title: string; url: string; brand: string }) {
  const [copied, setCopied] = useState(false);
  const enc = encodeURIComponent;
  const btn =
    "inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-sm font-semibold border border-black/15 hover:bg-black/5";
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm font-semibold inline-flex items-center gap-1.5 mr-1">
        <Share2 className="w-4 h-4" /> Partager
      </span>
      <a
        className={btn}
        href={`https://wa.me/?text=${enc(`${title}\n${url}`)}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        WhatsApp
      </a>
      <a
        className={btn}
        href={`https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        Facebook
      </a>
      <a
        className={btn}
        href={`https://twitter.com/intent/tweet?text=${enc(title)}&url=${enc(url)}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        X
      </a>
      <button
        className={btn}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
          } catch {
            /* ignore */
          }
        }}
        style={copied ? { background: brand, color: "#fff", borderColor: brand } : undefined}
      >
        <Link2 className="w-4 h-4" /> {copied ? "Lien copié" : "Copier le lien"}
      </button>
    </div>
  );
}

export function Lightbox({
  photos,
  index,
  onClose,
  onIndex,
}: {
  photos: string[];
  index: number;
  onClose: () => void;
  onIndex: (i: number) => void;
}) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") onIndex((index + 1) % photos.length);
      if (e.key === "ArrowLeft") onIndex((index - 1 + photos.length) % photos.length);
    };
    document.addEventListener("keydown", k);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", k);
      document.body.style.overflow = prev;
    };
  }, [index, photos.length, onClose, onIndex]);
  return (
    <div
      className="fixed inset-0 z-50 bg-black/92 grid place-items-center"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <button
        className="absolute top-4 right-4 p-2 text-white"
        onClick={onClose}
        aria-label="Fermer"
      >
        <X className="w-7 h-7" />
      </button>
      {photos.length > 1 && (
        <>
          <button
            className="absolute left-2 sm:left-6 p-2 text-white"
            onClick={(e) => {
              e.stopPropagation();
              onIndex((index - 1 + photos.length) % photos.length);
            }}
            aria-label="Précédente"
          >
            <ChevronLeft className="w-9 h-9" />
          </button>
          <button
            className="absolute right-2 sm:right-6 p-2 text-white"
            onClick={(e) => {
              e.stopPropagation();
              onIndex((index + 1) % photos.length);
            }}
            aria-label="Suivante"
          >
            <ChevronRight className="w-9 h-9" />
          </button>
        </>
      )}
      <div onClick={(e) => e.stopPropagation()} className="max-w-[94vw] max-h-[88vh]">
        <StorageImage
          path={photos[index]}
          alt=""
          className="max-w-[94vw] max-h-[88vh] object-contain rounded-lg"
        />
      </div>
      <p className="absolute bottom-4 text-white/80 text-sm">
        {index + 1} / {photos.length}
      </p>
    </div>
  );
}
