import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  Bold,
  Clock,
  Copy,
  Eye,
  ImagePlus,
  Italic,
  Link2,
  List,
  Pencil,
  Pin,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useMyRestaurant } from "@/hooks/use-my-restaurant";
import { StorageImage } from "@/components/StorageImage";
import { deleteRestaurantFile, uploadRestaurantFile } from "@/lib/storage";
import { Markdown, plain, readMinutes } from "@/lib/markdown-lite";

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
  category: string | null;
  pinned: boolean;
  publish_at: string;
  views: number;
};
type Draft = Partial<Post>;

const MAX_PHOTOS = 8;
const MAX_MB = 8;
const CATS = ["Nouveauté", "Plat du jour", "Événement", "Promotion", "Coulisses", "Avis clients"];
const DRAFT_KEY = "restobf.blog.draft";

const toLocalInput = (iso: string) => {
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

function ActualitesPage() {
  const { restaurant: r } = useMyRestaurant();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Draft | null>(null);
  const [preview, setPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [slug, setSlug] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);

  const load = async () => {
    if (!r) return;
    const [p, s] = await Promise.all([
      supabase
        .from("blog_posts" as never)
        .select(
          "id, title, body, photos, published, created_at, category, pinned, publish_at, views",
        )
        .eq("restaurant_id", r.id)
        .order("pinned", { ascending: false })
        .order("publish_at", { ascending: false }),
      supabase.from("restaurants").select("slug").eq("id", r.id).maybeSingle(),
    ]);
    if (p.error)
      toast.error("Chargement impossible. La migration « compta_blog_pro » est-elle lancée ?");
    setPosts((p.data as unknown as Post[]) ?? []);
    setSlug((s.data as { slug?: string } | null)?.slug ?? null);
    setLoading(false);
  };
  useEffect(() => {
    load();
  }, [r?.id]);

  // Brouillon automatique d'une nouvelle publication (reprise après une coupure de réseau)
  useEffect(() => {
    if (!editing || editing.id) return;
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(editing));
    } catch {
      /* stockage indisponible */
    }
  }, [editing]);

  const blank = (): Draft => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const d = JSON.parse(raw) as Draft;
        if (d.title || d.body) {
          toast.info("Brouillon repris");
          return d;
        }
      }
    } catch {
      /* ignore */
    }
    return {
      title: "",
      body: "",
      photos: [],
      published: true,
      pinned: false,
      category: null,
      publish_at: new Date().toISOString(),
    };
  };

  const base = slug ? `${window.location.origin}/${slug}/actualites` : "";
  const totalViews = posts.reduce((a, p) => a + (p.views ?? 0), 0);

  const wrap = (before: string, after = before) => {
    const ta = bodyRef.current;
    if (!ta || !editing) return;
    const { selectionStart: a, selectionEnd: b } = ta;
    const v = editing.body ?? "";
    const sel = v.slice(a, b) || "texte";
    setEditing({ ...editing, body: `${v.slice(0, a)}${before}${sel}${after}${v.slice(b)}` });
    requestAnimationFrame(() => ta.focus());
  };
  const bullet = () => {
    if (!editing) return;
    setEditing({ ...editing, body: `${editing.body ?? ""}${editing.body ? "\n\n" : ""}- ` });
  };
  const link = () => {
    const url = prompt("Adresse du lien (https://...)");
    if (url && /^https?:\/\//.test(url)) wrap("[", `](${url})`);
  };

  const addPhotos = async (files: FileList | null) => {
    if (!r || !files || !editing) return;
    const current = editing.photos ?? [];
    const list = Array.from(files).slice(0, MAX_PHOTOS - current.length);
    setUploading(true);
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
      try {
        added.push(await uploadRestaurantFile(r.id, f));
      } catch {
        toast.error(`Envoi de ${f.name} impossible`);
      }
    }
    setEditing((e) => (e ? { ...e, photos: [...(e.photos ?? []), ...added] } : e));
    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
  };

  const movePhoto = (i: number, d: -1 | 1) => {
    if (!editing?.photos) return;
    const ph = [...editing.photos];
    const j = i + d;
    if (j < 0 || j >= ph.length) return;
    [ph[i], ph[j]] = [ph[j], ph[i]];
    setEditing({ ...editing, photos: ph });
  };

  const save = async () => {
    if (!r || !editing) return;
    const title = (editing.title ?? "").trim();
    if (!title) return toast.error("Le titre est requis");
    setSaving(true);
    const payload = {
      restaurant_id: r.id,
      title: title.slice(0, 160),
      body: (editing.body ?? "").slice(0, 8000),
      photos: editing.photos ?? [],
      published: editing.published ?? true,
      pinned: editing.pinned ?? false,
      category: editing.category?.trim() ? editing.category.trim().slice(0, 40) : null,
      publish_at: editing.publish_at ?? new Date().toISOString(),
    };
    const { error } = editing.id
      ? await supabase
          .from("blog_posts" as never)
          .update(payload as never)
          .eq("id", editing.id)
      : await supabase.from("blog_posts" as never).insert(payload as never);
    setSaving(false);
    if (error) return toast.error("Enregistrement impossible");
    if (!editing.id) localStorage.removeItem(DRAFT_KEY);
    toast.success(editing.id ? "Publication modifiée" : "Publication ajoutée");
    setEditing(null);
    setPreview(false);
    load();
  };

  const remove = async (p: Post) => {
    if (!confirm("Supprimer cette publication ?")) return;
    const { error } = await supabase
      .from("blog_posts" as never)
      .delete()
      .eq("id", p.id);
    if (error) return toast.error("Suppression impossible");
    await Promise.all((p.photos ?? []).map((x) => deleteRestaurantFile(x).catch(() => undefined)));
    setPosts((prev) => prev.filter((x) => x.id !== p.id));
  };

  const duplicate = (p: Post) => {
    setEditing({
      ...p,
      id: undefined,
      title: `${p.title} (copie)`,
      published: false,
      pinned: false,
      publish_at: new Date().toISOString(),
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const postUrl = (p: Post) => `${base}/${p.id}`;
  const share = (p: Post) =>
    window.open(
      `https://wa.me/?text=${encodeURIComponent(`${p.title}\n${postUrl(p)}`)}`,
      "_blank",
      "noopener,noreferrer",
    );
  const state = (p: Post) =>
    !p.published
      ? "Brouillon"
      : new Date(p.publish_at) > new Date()
        ? `Programmé le ${new Date(p.publish_at).toLocaleDateString("fr-FR")}`
        : "Publié";

  const inp = "w-full px-3 py-2 rounded-lg border border-border bg-background text-sm";

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <p className="text-xs uppercase tracking-[0.3em] text-terracotta font-bold mb-2">
        Actualités
      </p>
      <h1 className="text-3xl font-black mb-1">Votre blog</h1>
      <p className="text-sm text-muted-foreground mb-5">
        Publiez nouveautés, plats du jour, événements et photos. Chaque publication a sa propre
        page, partageable en un clic.
      </p>

      <div className="grid grid-cols-3 gap-3 mb-5">
        {[
          ["Publications", posts.length],
          ["Lectures", totalViews],
          ["Épinglées", posts.filter((p) => p.pinned).length],
        ].map(([k, v]) => (
          <div key={k as string} className="p-4 rounded-xl border border-border bg-card">
            <p className="text-xs text-muted-foreground">{k}</p>
            <p className="text-2xl font-black">{v}</p>
          </div>
        ))}
      </div>

      {base && (
        <div className="mb-6 flex items-center gap-2 p-3 rounded-lg border border-border bg-card text-sm">
          <Link2 className="w-4 h-4 shrink-0 text-muted-foreground" />
          <span className="truncate flex-1 font-mono text-xs">{base}</span>
          <button
            onClick={() => {
              navigator.clipboard?.writeText(base);
              toast.success("Lien copié");
            }}
            className="px-2.5 py-1 rounded-md border border-border text-xs hover:bg-accent"
          >
            Copier
          </button>
          <a
            href={base}
            target="_blank"
            rel="noopener noreferrer"
            className="px-2.5 py-1 rounded-md border border-border text-xs hover:bg-accent"
          >
            Voir
          </a>
        </div>
      )}

      {!editing && (
        <button
          onClick={() => setEditing(blank())}
          className="mb-6 px-4 py-2 rounded-lg bg-terracotta text-white text-sm font-bold inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" /> Nouvelle publication
        </button>
      )}

      {editing && (
        <div className="mb-8 p-5 rounded-xl border border-border bg-card space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold">{editing.id ? "Modifier" : "Nouvelle publication"}</h2>
            <div className="flex gap-1 text-xs">
              <button
                onClick={() => setPreview(false)}
                className={`px-3 py-1.5 rounded-md border ${!preview ? "bg-terracotta text-white border-terracotta" : "border-border"}`}
              >
                Écrire
              </button>
              <button
                onClick={() => setPreview(true)}
                className={`px-3 py-1.5 rounded-md border inline-flex items-center gap-1 ${preview ? "bg-terracotta text-white border-terracotta" : "border-border"}`}
              >
                <Eye className="w-3 h-3" /> Aperçu
              </button>
            </div>
          </div>

          {!preview ? (
            <>
              <input
                className={inp}
                placeholder="Titre (ex. Nouveau : le poulet braisé aux épices)"
                value={editing.title ?? ""}
                maxLength={160}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
              />
              <div>
                <div className="flex gap-1 mb-1">
                  <button
                    onClick={() => wrap("**")}
                    aria-label="Gras"
                    className="p-1.5 rounded-md border border-border hover:bg-accent"
                  >
                    <Bold className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => wrap("*")}
                    aria-label="Italique"
                    className="p-1.5 rounded-md border border-border hover:bg-accent"
                  >
                    <Italic className="w-4 h-4" />
                  </button>
                  <button
                    onClick={bullet}
                    aria-label="Liste"
                    className="p-1.5 rounded-md border border-border hover:bg-accent"
                  >
                    <List className="w-4 h-4" />
                  </button>
                  <button
                    onClick={link}
                    aria-label="Lien"
                    className="p-1.5 rounded-md border border-border hover:bg-accent"
                  >
                    <Link2 className="w-4 h-4" />
                  </button>
                  <span className="ml-auto text-xs text-muted-foreground self-center">
                    {(editing.body ?? "").length}/8000 · {readMinutes(editing.body ?? "")} min de
                    lecture
                  </span>
                </div>
                <textarea
                  ref={bodyRef}
                  className={`${inp} min-h-[180px]`}
                  placeholder="Racontez votre actualité..."
                  value={editing.body ?? ""}
                  maxLength={8000}
                  onChange={(e) => setEditing({ ...editing, body: e.target.value })}
                />
              </div>

              <div>
                <div className="flex flex-wrap gap-2 mb-2">
                  {(editing.photos ?? []).map((ph, i) => (
                    <div
                      key={ph}
                      className="relative w-24 h-24 rounded-lg overflow-hidden border border-border"
                    >
                      <StorageImage path={ph} alt="" className="w-full h-full object-cover" />
                      {i === 0 && (
                        <span className="absolute bottom-1 left-1 text-[10px] font-bold bg-black/75 text-white px-1.5 rounded">
                          Couverture
                        </span>
                      )}
                      <button
                        onClick={() =>
                          setEditing({
                            ...editing,
                            photos: (editing.photos ?? []).filter((x) => x !== ph),
                          })
                        }
                        aria-label="Retirer"
                        className="absolute top-1 right-1 p-1 rounded-full bg-black/70 text-white"
                      >
                        <X className="w-3 h-3" />
                      </button>
                      <div className="absolute bottom-1 right-1 flex gap-0.5">
                        {i > 0 && (
                          <button
                            onClick={() => movePhoto(i, -1)}
                            aria-label="Avancer"
                            className="p-0.5 rounded bg-black/70 text-white"
                          >
                            <ArrowLeft className="w-3 h-3" />
                          </button>
                        )}
                        {i < (editing.photos ?? []).length - 1 && (
                          <button
                            onClick={() => movePhoto(i, 1)}
                            aria-label="Reculer"
                            className="p-0.5 rounded bg-black/70 text-white"
                          >
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        )}
                      </div>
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
                  {uploading
                    ? "Envoi..."
                    : `Ajouter des photos (${(editing.photos ?? []).length}/${MAX_PHOTOS})`}
                </button>
                <p className="text-xs text-muted-foreground mt-1">
                  La première photo sert de couverture. Utilisez les flèches pour l'ordre.
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <input
                    className={inp}
                    list="blog-cats"
                    placeholder="Catégorie (facultatif)"
                    value={editing.category ?? ""}
                    maxLength={40}
                    onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                  />
                  <datalist id="blog-cats">
                    {CATS.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <Clock className="w-4 h-4 shrink-0" />
                  <input
                    type="datetime-local"
                    className={inp}
                    value={toLocalInput(editing.publish_at ?? new Date().toISOString())}
                    onChange={(e) =>
                      e.target.value &&
                      setEditing({ ...editing, publish_at: new Date(e.target.value).toISOString() })
                    }
                    title="Date de publication (dans le futur = programmée)"
                  />
                </label>
              </div>
              <div className="flex flex-wrap gap-5 text-sm">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={editing.published ?? true}
                    onChange={(e) => setEditing({ ...editing, published: e.target.checked })}
                  />{" "}
                  Visible sur mon site
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={editing.pinned ?? false}
                    onChange={(e) => setEditing({ ...editing, pinned: e.target.checked })}
                  />{" "}
                  <Pin className="w-3.5 h-3.5" /> Épingler en tête
                </label>
              </div>
            </>
          ) : (
            <article className="rounded-xl border border-border p-5">
              {editing.photos?.[0] && (
                <StorageImage
                  path={editing.photos[0]}
                  alt=""
                  className="w-full max-h-72 object-cover rounded-lg mb-4"
                />
              )}
              {editing.category && (
                <span className="text-xs font-bold uppercase tracking-wider text-terracotta">
                  {editing.category}
                </span>
              )}
              <h3 className="text-2xl font-black mb-2">{editing.title || "Titre"}</h3>
              <Markdown text={editing.body || "…"} />
            </article>
          )}

          <div className="flex gap-2">
            <button
              onClick={save}
              disabled={saving || uploading}
              className="px-4 py-2 rounded-lg bg-terracotta text-white text-sm font-bold disabled:opacity-50"
            >
              {saving ? "Enregistrement..." : "Enregistrer"}
            </button>
            <button
              onClick={() => {
                setEditing(null);
                setPreview(false);
              }}
              className="px-4 py-2 rounded-lg border border-border text-sm"
            >
              Fermer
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
              {p.photos[0] ? (
                <StorageImage
                  path={p.photos[0]}
                  alt=""
                  className="w-24 h-24 rounded-lg object-cover shrink-0"
                />
              ) : (
                <div className="w-24 h-24 rounded-lg bg-muted shrink-0" />
              )}
              <div className="min-w-0 flex-1">
                <p className="font-bold truncate flex items-center gap-1.5">
                  {p.pinned && <Pin className="w-3.5 h-3.5 text-terracotta shrink-0" />}
                  {p.title}
                </p>
                <p className="text-xs text-muted-foreground">
                  {state(p)}
                  {p.category ? ` · ${p.category}` : ""} · {p.views} lecture{p.views > 1 ? "s" : ""}
                </p>
                <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                  {plain(p.body, 140)}
                </p>
                <div className="flex flex-wrap gap-2 mt-2">
                  <button
                    onClick={() => {
                      setEditing(p);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="px-2.5 py-1 rounded-md border border-border text-xs inline-flex items-center gap-1"
                  >
                    <Pencil className="w-3 h-3" /> Modifier
                  </button>
                  <button
                    onClick={() => duplicate(p)}
                    className="px-2.5 py-1 rounded-md border border-border text-xs inline-flex items-center gap-1"
                  >
                    <Copy className="w-3 h-3" /> Dupliquer
                  </button>
                  {p.published && base && (
                    <button
                      onClick={() => share(p)}
                      className="px-2.5 py-1 rounded-md border border-border text-xs"
                    >
                      Partager WhatsApp
                    </button>
                  )}
                  {p.published && base && (
                    <button
                      onClick={() => {
                        navigator.clipboard?.writeText(postUrl(p));
                        toast.success("Lien copié");
                      }}
                      className="px-2.5 py-1 rounded-md border border-border text-xs"
                    >
                      Copier le lien
                    </button>
                  )}
                  <button
                    onClick={() => remove(p)}
                    className="px-2.5 py-1 rounded-md border border-border text-xs text-destructive inline-flex items-center gap-1"
                  >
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
