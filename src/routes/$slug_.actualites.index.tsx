import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Eye, Pin } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { StorageImage } from "@/components/StorageImage";
import { socialItems } from "@/components/public/SocialBar";
import { usePlanAccess } from "@/lib/plans";
import { plain, readMinutes } from "@/lib/markdown-lite";
import {
  BlogShell,
  fetchBlogResto,
  fmtDate,
  NotFound,
  POST_COLS,
  type BlogPost,
  type BlogResto,
} from "@/components/blog/blog-shared";

export const Route = createFileRoute("/$slug_/actualites/")({
  head: () => ({
    meta: [
      { title: "Actualités" },
      { name: "description", content: "Nouveautés, événements et coulisses du restaurant." },
    ],
  }),
  component: BlogList,
});

const PAGE = 9;

function Skeleton() {
  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
      {Array.from({ length: 6 }).map((_, i) => (
        <div
          key={i}
          className="rounded-2xl bg-white border border-black/10 overflow-hidden animate-pulse"
        >
          <div className="h-44 bg-black/5" />
          <div className="p-4 space-y-2">
            <div className="h-3 w-1/3 bg-black/10 rounded" />
            <div className="h-5 w-4/5 bg-black/10 rounded" />
            <div className="h-3 w-full bg-black/5 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}

function BlogList() {
  const { slug } = Route.useParams();
  const [r, setR] = useState<BlogResto | null | undefined>(undefined);
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [more, setMore] = useState(false);
  const [busy, setBusy] = useState(false);
  const [cat, setCat] = useState<string>("all");
  const access = usePlanAccess(r?.plan);

  const fetchPage = async (id: string, from: number) => {
    const { data } = await supabase
      .from("blog_posts" as never)
      .select(POST_COLS)
      .eq("restaurant_id", id)
      .eq("published", true)
      .lte("publish_at", new Date().toISOString())
      .order("pinned", { ascending: false })
      .order("publish_at", { ascending: false })
      .range(from, from + PAGE);
    const rows = (data as unknown as BlogPost[]) ?? [];
    return { rows: rows.slice(0, PAGE), more: rows.length > PAGE };
  };

  useEffect(() => {
    (async () => {
      const resto = await fetchBlogResto(slug);
      setR(resto);
      if (resto) {
        const p = await fetchPage(resto.id, 0);
        setPosts(p.rows);
        setMore(p.more);
        document.title = `Actualités — ${resto.name}`;
      }
    })();
  }, [slug]);

  const loadMore = async () => {
    if (!r) return;
    setBusy(true);
    const p = await fetchPage(r.id, posts.length);
    setPosts((prev) => [...prev, ...p.rows]);
    setMore(p.more);
    setBusy(false);
  };

  const cats = useMemo(
    () => [...new Set(posts.map((p) => p.category).filter(Boolean) as string[])],
    [posts],
  );
  const shown = cat === "all" ? posts : posts.filter((p) => p.category === cat);

  if (r === undefined)
    return (
      <div className="min-h-screen bg-[#faf7f2] px-4 py-16 max-w-5xl mx-auto">
        <Skeleton />
      </div>
    );
  if (!r || (!access.loading && !access.has("blog-actualites"))) return <NotFound slug={slug} />;

  const brand = r.primary_color || "#c2410c";
  const socials = access.has("reseaux-sociaux") ? socialItems(r.social_links, r.whatsapp) : [];
  const featured = cat === "all" ? (shown.find((p) => p.pinned) ?? shown[0]) : undefined;
  const rest = featured ? shown.filter((p) => p.id !== featured.id) : shown;
  const href = (p: BlogPost) => `/${slug}/actualites/${p.id}`;

  return (
    <BlogShell
      r={r}
      brand={brand}
      socials={socials}
      back={{ href: `/${slug}`, label: "Retour au restaurant" }}
    >
      <section
        className="text-white"
        style={{ background: `linear-gradient(135deg, ${brand}, #1c1917)` }}
      >
        <div className="max-w-5xl mx-auto px-4 py-14 sm:py-20">
          <p className="text-xs uppercase tracking-[0.3em] opacity-80 mb-3">Actualités</p>
          <h1 className="text-3xl sm:text-5xl font-black leading-tight">
            Ce qui se passe chez {r.name}
          </h1>
          {r.description && <p className="mt-4 max-w-xl opacity-85">{plain(r.description, 160)}</p>}
        </div>
      </section>

      <main className="max-w-5xl mx-auto px-4 py-10">
        {cats.length > 0 && (
          <div className="flex gap-2 overflow-x-auto pb-3 mb-6 -mx-4 px-4">
            {["all", ...cats].map((c) => (
              <button
                key={c}
                onClick={() => setCat(c)}
                className="shrink-0 px-4 py-1.5 rounded-full text-sm font-semibold border transition-colors"
                style={
                  cat === c
                    ? { background: brand, color: "#fff", borderColor: brand }
                    : { borderColor: "rgba(0,0,0,.15)" }
                }
              >
                {c === "all" ? "Tout" : c}
              </button>
            ))}
          </div>
        )}

        {posts.length === 0 && (
          <p className="text-center opacity-60 py-20">Aucune actualité pour l'instant.</p>
        )}

        {featured && (
          <a
            href={href(featured)}
            className="group grid md:grid-cols-2 gap-0 rounded-3xl overflow-hidden bg-white border border-black/10 shadow-sm hover:shadow-xl transition-shadow mb-8"
          >
            {featured.photos[0] ? (
              <StorageImage
                path={featured.photos[0]}
                alt=""
                className="w-full h-64 md:h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
              />
            ) : (
              <div
                className="h-64 md:h-full md:min-h-72"
                style={{ background: brand, opacity: 0.15 }}
              />
            )}
            <div className="p-6 sm:p-8 flex flex-col justify-center">
              <p
                className="text-xs font-bold uppercase tracking-wider mb-2 inline-flex items-center gap-1.5"
                style={{ color: brand }}
              >
                {featured.pinned && <Pin className="w-3.5 h-3.5" />}
                {featured.category ?? "À la une"}
              </p>
              <h2 className="text-2xl sm:text-3xl font-black mb-3 leading-tight">
                {featured.title}
              </h2>
              <p className="opacity-75 leading-relaxed mb-4">{plain(featured.body, 220)}</p>
              <p className="text-xs opacity-60">
                {fmtDate(featured.publish_at)} · {readMinutes(featured.body)} min de lecture
              </p>
            </div>
          </a>
        )}

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {rest.map((p) => (
            <a
              key={p.id}
              href={href(p)}
              className="group rounded-2xl bg-white border border-black/10 overflow-hidden hover:shadow-lg hover:-translate-y-0.5 transition-all flex flex-col"
            >
              {p.photos[0] ? (
                <div className="overflow-hidden">
                  <StorageImage
                    path={p.photos[0]}
                    alt=""
                    className="w-full h-44 object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
              ) : (
                <div className="h-44" style={{ background: brand, opacity: 0.12 }} />
              )}
              <div className="p-4 flex-1 flex flex-col">
                <p
                  className="text-[11px] font-bold uppercase tracking-wider mb-1 inline-flex items-center gap-1"
                  style={{ color: brand }}
                >
                  {p.pinned && <Pin className="w-3 h-3" />}
                  {p.category ?? "Actualité"}
                </p>
                <h3 className="font-black leading-snug mb-1.5">{p.title}</h3>
                <p className="text-sm opacity-70 line-clamp-3 mb-3">{plain(p.body, 140)}</p>
                <p className="mt-auto text-xs opacity-55 flex items-center gap-2">
                  {fmtDate(p.publish_at)} · {readMinutes(p.body)} min
                  <span className="ml-auto inline-flex items-center gap-1">
                    <Eye className="w-3 h-3" />
                    {p.views}
                  </span>
                </p>
              </div>
            </a>
          ))}
        </div>

        {more && cat === "all" && (
          <div className="text-center mt-10">
            <button
              onClick={loadMore}
              disabled={busy}
              className="px-6 py-3 rounded-full font-bold text-white disabled:opacity-60"
              style={{ background: brand }}
            >
              {busy ? "Chargement..." : "Voir plus d'actualités"}
            </button>
          </div>
        )}
      </main>
    </BlogShell>
  );
}
