import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Clock, Eye } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { StorageImage } from "@/components/StorageImage";
import { socialItems } from "@/components/public/SocialBar";
import { usePlanAccess } from "@/lib/plans";
import { Markdown, plain, readMinutes } from "@/lib/markdown-lite";
import {
  BlogShell,
  fetchBlogResto,
  fmtDate,
  Lightbox,
  NotFound,
  POST_COLS,
  ShareBar,
  type BlogPost,
  type BlogResto,
} from "@/components/blog/blog-shared";

export const Route = createFileRoute("/$slug_/actualites/$postId")({
  component: BlogPostPage,
});

function BlogPostPage() {
  const { slug, postId } = Route.useParams();
  const [r, setR] = useState<BlogResto | null | undefined>(undefined);
  const [post, setPost] = useState<BlogPost | null>(null);
  const [others, setOthers] = useState<BlogPost[]>([]);
  const [lb, setLb] = useState<number | null>(null);
  const access = usePlanAccess(r?.plan);

  useEffect(() => {
    (async () => {
      const resto = await fetchBlogResto(slug);
      setR(resto);
      if (!resto) return;
      const now = new Date().toISOString();
      const [p, o] = await Promise.all([
        supabase
          .from("blog_posts" as never)
          .select(POST_COLS)
          .eq("id", postId)
          .eq("restaurant_id", resto.id)
          .eq("published", true)
          .lte("publish_at", now)
          .maybeSingle(),
        supabase
          .from("blog_posts" as never)
          .select(POST_COLS)
          .eq("restaurant_id", resto.id)
          .eq("published", true)
          .lte("publish_at", now)
          .neq("id", postId)
          .order("publish_at", { ascending: false })
          .limit(3),
      ]);
      const cur = (p.data as unknown as BlogPost | null) ?? null;
      setPost(cur);
      setOthers((o.data as unknown as BlogPost[]) ?? []);
      if (cur) {
        document.title = `${cur.title} — ${resto.name}`;
        const desc = plain(cur.body, 155);
        let m = document.querySelector('meta[name="description"]');
        if (!m) {
          m = document.createElement("meta");
          m.setAttribute("name", "description");
          document.head.appendChild(m);
        }
        m.setAttribute("content", desc);
        // un compteur de lecture par session et par article
        const k = `restobf.read.${cur.id}`;
        try {
          if (!sessionStorage.getItem(k)) {
            sessionStorage.setItem(k, "1");
            void Promise.resolve(
              supabase.rpc("blog_add_view" as never, { p_post: cur.id } as never),
            ).catch(() => undefined);
          }
        } catch {
          /* ignore */
        }
      }
    })();
  }, [slug, postId]);

  if (r === undefined)
    return (
      <div className="min-h-screen bg-[#faf7f2] grid place-items-center text-sm opacity-60">
        Chargement...
      </div>
    );
  if (!r || !post || (!access.loading && !access.has("blog-actualites")))
    return <NotFound slug={slug} />;

  const brand = r.primary_color || "#c2410c";
  const socials = access.has("reseaux-sociaux") ? socialItems(r.social_links, r.whatsapp) : [];
  const url = typeof window !== "undefined" ? window.location.href : "";
  const [cover, ...gallery] = post.photos;

  return (
    <BlogShell
      r={r}
      brand={brand}
      socials={socials}
      back={{ href: `/${slug}/actualites`, label: "Toutes les actualités" }}
    >
      <article className="max-w-3xl mx-auto px-4 pt-8">
        <p className="text-xs font-bold uppercase tracking-wider mb-2" style={{ color: brand }}>
          {post.category ?? "Actualité"}
        </p>
        <h1 className="text-3xl sm:text-5xl font-black leading-tight mb-4">{post.title}</h1>
        <p className="text-sm opacity-60 flex flex-wrap items-center gap-x-4 gap-y-1 mb-6">
          <span>{fmtDate(post.publish_at)}</span>
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            {readMinutes(post.body)} min de lecture
          </span>
          <span className="inline-flex items-center gap-1">
            <Eye className="w-3.5 h-3.5" />
            {post.views + 1} lectures
          </span>
        </p>

        {cover && (
          <button
            onClick={() => setLb(0)}
            className="block w-full mb-8 rounded-2xl overflow-hidden"
            aria-label="Agrandir la photo"
          >
            <StorageImage
              path={cover}
              alt={post.title}
              className="w-full max-h-[480px] object-cover"
            />
          </button>
        )}

        <Markdown text={post.body} className="text-[17px] leading-relaxed" />

        {gallery.length > 0 && (
          <div className="mt-10 grid grid-cols-2 sm:grid-cols-3 gap-2">
            {gallery.map((ph, i) => (
              <button
                key={ph}
                onClick={() => setLb(i + 1)}
                className="rounded-xl overflow-hidden aspect-square"
                aria-label="Agrandir la photo"
              >
                <StorageImage
                  path={ph}
                  alt=""
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                />
              </button>
            ))}
          </div>
        )}

        <div className="mt-10 pt-6 border-t border-black/10">
          <ShareBar title={post.title} url={url} brand={brand} />
        </div>

        <div
          className="mt-8 p-5 rounded-2xl text-white flex flex-wrap items-center justify-between gap-3"
          style={{ background: brand }}
        >
          <p className="font-bold">Envie de goûter ? Découvrez notre carte.</p>
          <a
            href={`/${slug}`}
            className="px-5 py-2.5 rounded-full bg-white font-bold text-sm"
            style={{ color: brand }}
          >
            Voir le menu
          </a>
        </div>
      </article>

      {others.length > 0 && (
        <section className="max-w-5xl mx-auto px-4 mt-14">
          <h2 className="text-xl font-black mb-4">À lire aussi</h2>
          <div className="grid sm:grid-cols-3 gap-4">
            {others.map((p) => (
              <a
                key={p.id}
                href={`/${slug}/actualites/${p.id}`}
                className="group rounded-2xl bg-white border border-black/10 overflow-hidden hover:shadow-lg transition-shadow"
              >
                {p.photos[0] ? (
                  <StorageImage path={p.photos[0]} alt="" className="w-full h-32 object-cover" />
                ) : (
                  <div className="h-32" style={{ background: brand, opacity: 0.12 }} />
                )}
                <div className="p-3">
                  <p className="font-bold leading-snug line-clamp-2">{p.title}</p>
                  <p className="text-xs opacity-55 mt-1">{fmtDate(p.publish_at)}</p>
                </div>
              </a>
            ))}
          </div>
        </section>
      )}

      {lb != null && (
        <Lightbox photos={post.photos} index={lb} onClose={() => setLb(null)} onIndex={setLb} />
      )}
    </BlogShell>
  );
}
