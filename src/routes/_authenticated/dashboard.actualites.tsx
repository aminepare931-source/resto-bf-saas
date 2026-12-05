import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ImagePlus, Link2, Pencil, Plus, Trash2, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useMyRestaurant } from "@/hooks/use-my-restaurant";
import { StorageImage } from "@/components/StorageImage";
import { deleteRestaurantFile, uploadRestaurantFile } from "@/lib/storage";

export const Route = createFileRoute("/_authenticated/dashboard/actualites")({
  head: () => ({ meta: [{ title: "Actualités — RestoBF" }] }),
  component: ActualitesPage,
});

type Post = {
  id: string;
  title: string;
  body: string;
  photos: string[];
  published: boolean;
  created_at: string;
};

const MAX_PHOTOS = 8;
const MAX_MB = 8;

function ActualitesPage() {
  const { restaurant: r } = useMyRestaurant();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Partial<Post> | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [slug, setSlug] = useState<string | null>(null);

  const load = async () => {
    if (!r) return;
    const [p, s] = await Promise.all([
      supabase
        .from("blog_posts" as never)
        .select("id, title, body, photos, published, created_at")
        .eq("restaurant_id", r.id)
        .order("created_at", { ascending: false }),
      supabase.from("restaurants").select("slug").eq("id", r.id).maybeSingle(),
    ]);
    if (p.error) toast.error("Chargement impossible. La migration est-elle lancée ?");
    setPosts(((p.data as unknown) as Post[]) ?? []);
    setSlug((s.data as { slug?: string } | null)?.slug ?? null);
    setLoading(false);
  };
  useEffect(() => {
    load();
  }, [r?.id]);

  const publicUrl = slug ? `${window.location.origin}/${slug}/actualites` : "";

  const addPhotos = async (files: FileList | null) => {
    if (!r || !files || !editing) return;
    const current = editing.photos ?? [];
    const list = Array.from(files).slice(0, MAX_PHOTOS - current.length);
    setUploading(true);
    try {
      const added: string[] = [];
      for (const f of list) {
        if (!f.type.startsWith("image/")) {
          toast.error(`${f.name} n'est pas une image`);
          continue;
        }
        if (f.size > MAX_MB * 1024 * 1024) {
          toast.error(`${f.name} dépasse ${MAX_MB} Mo`);
          continue;
        }
        added.push(await uploadRestaurantFile(r.id, f));
      }
      setEditing({ ...editing, photos: [...current, ...added] });
    } catch {
      toast.error("Envoi de la photo impossible");
    }
    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
  };

  const dropPhoto = (path: string) => {
    if (!editing) return;
    setEditing({ ...editing, photos: (editing.photos ?? []).filter((x) => x !== path) });
  };

  const save = async () => {
    if (!r || !editing) return;
    const title = (editing.title ?? "").trim();
    if (!title) {
      toast.error("Le titre est requis");
      return;
    }
    setSaving(true);
    const payload = {
      restaurant_id: r.id,
      title: title.slice(0, 160),
      body: (editing.body ?? "").slice(0, 8000),
      photos: editing.photos ?? [],
      published: editing.published ?? true,
    };
    const q = editing.id
      ? supabase.from("blog_posts" as never).update(payload as never).eq("id", editing.id)
      : supabase.from("blog_posts" as never).insert(payload as never);
    const { error } = await q;
    setSaving(false);
    if (error) {
      toast.error("Enregistrement impossible");
      return;
    }
    toast.success(editing.id ? "Publication modifiée" : "Publication ajoutée");
    setEditing(null);
    load();
  };

  const remove = async (p: Post) => {
    if (!confirm("Supprimer cette publication ?")) return;
    const { error } = await supabase.from("blog_posts" as never).delete().eq("id", p.id);
    if (error) {
      toast.error("Suppression impossible");
      return;
    }
    await Promise.all((p.photos ?? []).map((x) => deleteRestaurantFile(x).catch(() => undefined)));
    setPosts((prev) => prev.filter((x) => x.id !== p.id));
  };

  const share = (p: Post) => {
    const text = `${p.title} — ${publicUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  };

  const inp = "w-full px-3 py-2 rounded-lg border border-border bg-background text-sm";

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <p className="text-xs uppercase tracking-[0.3em] text-terracotta font-bold mb-2">Actualités</p>
      <h1 className="text-3xl font-black mb-1">Votre blog</h1>
      <p className="text-sm text-muted-foreground mb-4">
        Publiez vos nouveautés, plats du jour, événements et photos. Elles apparaissent sur une page
        « Actualités » de votre site, avec vos boutons réseaux sociaux.
      </p>

      {publicUrl && (
        <div className="mb-6 flex items-center gap-2 p-3 rounded-lg border border-border bg-card text-sm">
          <Link2 className="w-4 h-4 shrink-0 text-muted-foreground" />
          <span className="truncate flex-1 font-mono text-xs">{publicUrl}</span>
          <button
            onClick={() => {
              navigator.clipboard?.writeText(publicUrl);
              toast.success("Lien copié");
            }}
            className="px-2.5 py-1 rounded-md border border-border text-xs hover:bg-accent"
          >
            Copier
          </button>
        </div>
      )}

      <button
        onClick={() => setEditing({ title: "", body: "", photos: [], published: true })}
        className="mb-6 px-4 py-2 rounded-lg bg-terracotta text-white text-sm font-bold inline-flex items-center gap-1.5"
      >
        <Plus className="w-4 h-4" /> Nouvelle publication
      </button>

      {editing && (
        <div className="mb-8 p-5 rounded-xl border border-border bg-card space-y-3">
          <h2 className="font-bold">{editing.id ? "Modifier" : "Nouvelle publication"}</h2>
          <input
            className={inp}
            placeholder="Titre (ex. Nouveau : le poulet braisé aux épices)"
            value={editing.title ?? ""}
            maxLength={160}
            onChange={(e) => setEditing({ ...editing, title: e.target.value })}
          />
          <textarea
            className={`${inp} min-h-[140px]`}
            placeholder="Racontez votre actualité..."
            value={editing.body ?? ""}
            maxLength={8000}
            onChange={(e) => setEditing({ ...editing, body: e.target.value })}
          />
          <div>
            <div className="flex flex-wrap gap-2 mb-2">
              {(editing.photos ?? []).map((ph) => (
                <div key={ph} className="relative w-24 h-24 rounded-lg overflow-hidden border border-border">
                  <StorageImage path={ph} alt="" className="w-full h-full object-cover" />
                  <button
                    onClick={() => dropPhoto(ph)}
                    aria-label="Retirer la photo"
                    className="absolute top-1 right-1 p-1 rounded-full bg-black/70 text-white"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={(e) => addPhotos(e.target.files)}
            />
            <button
              onClick={() => fileRef.current?.click()}
              disabled={uploading || (editing.photos ?? []).length >= MAX_PHOTOS}
              className="px-3 py-2 rounded-lg border border-border text-sm inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <ImagePlus className="w-4 h-4" />
              {uploading ? "Envoi..." : `Ajouter des photos (${(editing.photos ?? []).length}/${MAX_PHOTOS})`}
            </button>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={editing.published ?? true}
              onChange={(e) => setEditing({ ...editing, published: e.target.checked })}
            />
            Visible sur mon site (décochez pour garder en brouillon)
          </label>
          <div className="flex gap-2">
            <button
              onClick={save}
              disabled={saving || uploading}
              className="px-4 py-2 rounded-lg bg-terracotta text-white text-sm font-bold disabled:opacity-50"
            >
              {saving ? "Enregistrement..." : "Enregistrer"}
            </button>
            <button onClick={() => setEditing(null)} className="px-4 py-2 rounded-lg border border-border text-sm">
              Annuler
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <p className="text-sm text-muted-foreground">Chargement...</p>
      ) : posts.length === 0 ? (
        <p className="text-sm text-muted-foreground">Aucune publication pour l'instant.</p>
      ) : (
        <div className="space-y-3">
          {posts.map((p) => (
            <div key={p.id} className="p-4 rounded-xl border border-border bg-card flex gap-3">
              {p.photos[0] && (
                <StorageImage path={p.photos[0]} alt="" className="w-20 h-20 rounded-lg object-cover shrink-0" />
              )}
              <div className="min-w-0 flex-1">
                <p className="font-bold truncate">{p.title}</p>
                <p className="text-xs text-muted-foreground">
                  {new Date(p.created_at).toLocaleDateString("fr-FR")} ·{" "}
                  {p.published ? "Publié" : "Brouillon"}
                </p>
                <p className="text-sm text-muted-foreground line-clamp-2 mt-1">{p.body}</p>
                <div className="flex gap-2 mt-2">
                  <button onClick={() => setEditing(p)} className="px-2.5 py-1 rounded-md border border-border text-xs inline-flex items-center gap-1">
                    <Pencil className="w-3 h-3" /> Modifier
                  </button>
                  {p.published && publicUrl && (
                    <button onClick={() => share(p)} className="px-2.5 py-1 rounded-md border border-border text-xs">
                      Partager sur WhatsApp
                    </button>
                  )}
                  <button onClick={() => remove(p)} className="px-2.5 py-1 rounded-md border border-border text-xs text-destructive inline-flex items-center gap-1">
                    <Trash2 className="w-3 h-3" /> Supprimer
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
