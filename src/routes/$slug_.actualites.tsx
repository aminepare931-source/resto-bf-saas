import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { StorageImage } from "@/components/StorageImage";
import { SocialBar, socialItems } from "@/components/public/SocialBar";
import { isSiteOffline, usePlanAccess } from "@/lib/plans";

export const Route = createFileRoute("/$slug_/actualites")({
  head: () => ({ meta: [{ title: "Actualités" }] }),
  component: BlogPage,
});

type Resto = {
  id: string;
  name: string;
  plan: string | null;
  logo_url: string | null;
  primary_color: string | null;
  whatsapp: string | null;
  social_links: Record<string, string> | null;
  subscription_status: string | null;
};
type Post = { id: string; title: string; body: string; photos: string[]; created_at: string };

function BlogPage() {
  const { slug } = Route.useParams();
  const [r, setR] = useState<Resto | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const access = usePlanAccess(r?.plan);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("public_restaurants" as never)
        .select("id, name, plan, logo_url, primary_color, whatsapp, social_links, subscription_status")
        .eq("slug", slug)
        .maybeSingle();
      const resto = (data as unknown as Resto | null) ?? null;
      setR(resto);
      if (resto) {
        const { data: p } = await supabase
          .from("blog_posts" as never)
          .select("id, title, body, photos, created_at")
          .eq("restaurant_id", resto.id)
          .eq("published", true)
          .order("created_at", { ascending: false })
          .limit(50);
        setPosts(((p as unknown) as Post[]) ?? []);
      }
      setLoading(false);
    })();
  }, [slug]);

  const brand = r?.primary_color || "#c2410c";

  if (loading) return <div className="min-h-screen grid place-items-center text-sm opacity-60">Chargement...</div>;
  if (!r || isSiteOffline(r.subscription_status) || !access.has("blog-actualites"))
    return (
      <div className="min-h-screen grid place-items-center px-6 text-center">
        <div>
          <p className="font-bold mb-2">Page introuvable</p>
          <Link to="/$slug" params={{ slug }} className="underline text-sm">
            Retour au restaurant
          </Link>
        </div>
      </div>
    );

  const socials = access.has("reseaux-sociaux") ? socialItems(r.social_links, r.whatsapp) : [];

  return (
    <div className="min-h-screen bg-[#faf7f2] text-[#1c1917]">
      <header className="border-b border-black/10 bg-white">
        <div className="max-w-2xl mx-auto px-4 py-4 flex items-center gap-3">
          <Link to="/$slug" params={{ slug }} className="p-2 -ml-2 rounded-full hover:bg-black/5" aria-label="Retour">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          {r.logo_url && <StorageImage path={r.logo_url} alt="" className="w-9 h-9 rounded-full object-cover" />}
          <div className="min-w-0">
            <p className="font-black leading-tight truncate">{r.name}</p>
            <p className="text-xs opacity-60">Actualités</p>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-8 space-y-8">
        {posts.length === 0 && <p className="text-center opacity-60 py-16">Aucune actualité pour l'instant.</p>}
        {posts.map((p) => (
          <article key={p.id} className="bg-white rounded-2xl border border-black/10 overflow-hidden">
            {p.photos.length > 0 && (
              <div className={p.photos.length === 1 ? "" : "grid grid-cols-2 gap-0.5"}>
                {p.photos.slice(0, 4).map((ph) => (
                  <StorageImage
                    key={ph}
                    path={ph}
                    alt={p.title}
                    className={`w-full object-cover ${p.photos.length === 1 ? "max-h-[420px]" : "h-48"}`}
                  />
                ))}
              </div>
            )}
            <div className="p-5">
              <p className="text-xs opacity-60 mb-1">
                {new Date(p.created_at).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}
              </p>
              <h2 className="text-xl font-black mb-2" style={{ color: brand }}>
                {p.title}
              </h2>
              <p className="whitespace-pre-line leading-relaxed text-[15px]">{p.body}</p>
            </div>
          </article>
        ))}
      </main>

      {socials.length > 0 && (
        <footer className="max-w-2xl mx-auto px-4 pb-12 text-center">
          <p className="text-sm font-semibold mb-3">Suivez-nous</p>
          <SocialBar
            items={socials}
            size={22}
            className="flex justify-center gap-3"
            linkClassName="grid place-items-center w-11 h-11 rounded-full text-white"
            style={{ background: brand }}
          />
        </footer>
      )}
    </div>
  );
}
