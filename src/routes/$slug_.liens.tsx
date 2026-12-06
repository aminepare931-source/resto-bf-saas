import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { BookOpen, CalendarDays, MessageCircle, Newspaper, UtensilsCrossed } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { StorageImage } from "@/components/StorageImage";
import { SOCIAL_BRAND, socialIcon, socialItems, trackClick } from "@/components/public/SocialBar";
import { usePlanAccess } from "@/lib/plans";
import { plain } from "@/lib/markdown-lite";
import { fetchBlogResto, NotFound, type BlogResto } from "@/components/blog/blog-shared";

export const Route = createFileRoute("/$slug_/liens")({
  head: () => ({ meta: [{ title: "Nos liens" }] }),
  component: LinksPage,
});

function LinksPage() {
  const { slug } = Route.useParams();
  const [r, setR] = useState<BlogResto | null | undefined>(undefined);
  const [hasBlog, setHasBlog] = useState(false);
  const access = usePlanAccess(r?.plan);

  useEffect(() => {
    (async () => {
      const resto = await fetchBlogResto(slug);
      setR(resto);
      if (!resto) return;
      document.title = `${resto.name} — liens`;
      const { count } = await supabase
        .from("blog_posts" as never)
        .select("id", { count: "exact", head: true })
        .eq("restaurant_id", resto.id)
        .eq("published", true)
        .lte("publish_at", new Date().toISOString());
      setHasBlog((count ?? 0) > 0);
    })();
  }, [slug]);

  if (r === undefined)
    return (
      <div className="min-h-screen grid place-items-center bg-[#16110d] text-white/60 text-sm">
        Chargement...
      </div>
    );
  if (!r) return <NotFound slug={slug} />;

  const brand = r.primary_color || "#c2410c";
  const wa = (r.whatsapp ?? "").replace(/\D/g, "");
  const socials = access.has("reseaux-sociaux") ? socialItems(r.social_links, null) : [];
  const big =
    "flex items-center gap-3 w-full px-5 py-4 rounded-2xl font-bold text-left transition-transform active:scale-[0.98] hover:scale-[1.01]";

  const main: {
    key: string;
    label: string;
    href: string;
    icon: React.ReactNode;
    primary?: boolean;
    show: boolean;
  }[] = [
    {
      key: "menu",
      label: "Voir le menu et commander",
      href: `/${slug}?view=menu`,
      icon: <UtensilsCrossed className="w-5 h-5" />,
      primary: true,
      show: true,
    },
    {
      key: "whatsapp",
      label: "Commander sur WhatsApp",
      href: `https://wa.me/${wa}`,
      icon: <MessageCircle className="w-5 h-5" />,
      show: wa.length >= 8,
    },
    {
      key: "reserver",
      label: "Réserver une table",
      href: `/${slug}?view=reserve`,
      icon: <CalendarDays className="w-5 h-5" />,
      show: true,
    },
    {
      key: "actualites",
      label: "Nos actualités",
      href: `/${slug}/actualites`,
      icon: <Newspaper className="w-5 h-5" />,
      show: hasBlog && access.has("blog-actualites"),
    },
  ];

  return (
    <div
      className="min-h-screen text-white px-4 py-10"
      style={{
        background: `radial-gradient(1200px 600px at 50% -10%, ${brand}55, transparent), #16110d`,
      }}
    >
      <div className="max-w-md mx-auto">
        <div className="text-center mb-8">
          {r.logo_url ? (
            <StorageImage
              path={r.logo_url}
              alt={r.name}
              className="w-24 h-24 rounded-full object-cover mx-auto ring-4 ring-white/15"
            />
          ) : (
            <div
              className="w-24 h-24 rounded-full mx-auto grid place-items-center text-3xl font-black"
              style={{ background: brand }}
            >
              {r.name.slice(0, 1)}
            </div>
          )}
          <h1 className="text-2xl font-black mt-4">{r.name}</h1>
          {r.description && (
            <p className="text-sm text-white/70 mt-1.5">{plain(r.description, 120)}</p>
          )}
        </div>

        <div className="space-y-3">
          {main
            .filter((l) => l.show)
            .map((l) => (
              <a
                key={l.key}
                href={l.href}
                onClick={() => trackClick(r.id, l.key)}
                target={l.href.startsWith("http") ? "_blank" : undefined}
                rel="noopener noreferrer"
                className={big}
                style={
                  l.primary
                    ? { background: brand }
                    : {
                        background: "rgba(255,255,255,.09)",
                        border: "1px solid rgba(255,255,255,.14)",
                      }
                }
              >
                {l.icon}
                <span className="flex-1">{l.label}</span>
                <BookOpen className="w-4 h-4 opacity-0" />
              </a>
            ))}
        </div>

        {socials.length > 0 && (
          <div className="mt-8">
            <p className="text-center text-xs uppercase tracking-[0.25em] text-white/50 mb-4">
              Suivez-nous
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              {socials.map((s) => (
                <a
                  key={s.key}
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackClick(r.id, s.key)}
                  aria-label={s.label}
                  title={s.label}
                  className="grid place-items-center w-12 h-12 rounded-full text-white transition-transform hover:scale-110"
                  style={{
                    background: SOCIAL_BRAND[s.key] ?? brand,
                    boxShadow: "inset 0 0 0 1.5px rgba(255,255,255,.28)",
                  }}
                >
                  {socialIcon(s.key, 22)}
                </a>
              ))}
            </div>
          </div>
        )}
        <p className="text-center text-[11px] text-white/35 mt-10">Propulsé par RestoBF</p>
      </div>
    </div>
  );
}
