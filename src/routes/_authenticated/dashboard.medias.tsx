import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ImagePlus, RotateCcw, Upload } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useMyRestaurant } from "@/hooks/use-my-restaurant";
import { usePlanAccess } from "@/lib/plans";
import { uploadRestaurantFile, deleteRestaurantFile } from "@/lib/storage";
import { StorageImage } from "@/components/StorageImage";
import { StorageVideo } from "@/components/StorageVideo";
import { POS_SUFFIX, TEMPLATE_SLOTS, slotDefaultUrl, type MediaSlot } from "@/lib/template-media";

export const Route = createFileRoute("/_authenticated/dashboard/medias")({
  component: TemplateMediaPage,
});

const MAX_IMAGE_MB = 8;
const MAX_VIDEO_MB = 40;
const MIN_IMAGE_PX = 800;

function imageWidth(file: File): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const im = new Image();
    im.onload = () => {
      URL.revokeObjectURL(url);
      resolve(im.naturalWidth);
    };
    im.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(0);
    };
    im.src = url;
  });
}

function TemplateMediaPage() {
  const { restaurant } = useMyRestaurant();
  const { has } = usePlanAccess(restaurant?.plan);
  const canVideos = has("galerie-videos");
  const [media, setMedia] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);

  const template = restaurant?.template ?? "";
  const slots = TEMPLATE_SLOTS[template] ?? [];
  const groups = Array.from(new Set(slots.map((s) => s.kind)));

  useEffect(() => {
    if (!restaurant) return;
    supabase
      .from("restaurants")
      .select("template_media")
      .eq("id", restaurant.id)
      .maybeSingle()
      .then(({ data }) => {
        const v = (data as { template_media?: Record<string, string> } | null)?.template_media;
        setMedia(v && typeof v === "object" ? v : {});
      });
  }, [restaurant?.id]);

  const save = async (next: Record<string, string>) => {
    if (!restaurant) return;
    const { error } = await supabase
      .from("restaurants")
      .update({ template_media: next } as never)
      .eq("id", restaurant.id);
    if (error) throw error;
    setMedia(next);
  };

  const replace = async (slot: MediaSlot, file: File) => {
    if (!restaurant) return;
    if (slot.kind === "image" && !file.type.startsWith("image/")) return toast.error("Choisissez une image (JPG, PNG ou WebP).");
    if (slot.kind === "video" && file.type !== "video/mp4") return toast.error("Choisissez une vidéo au format MP4.");
    const max = (slot.kind === "video" ? MAX_VIDEO_MB : MAX_IMAGE_MB) * 1024 * 1024;
    if (file.size > max) return toast.error(`Fichier trop lourd (${slot.kind === "video" ? MAX_VIDEO_MB : MAX_IMAGE_MB} Mo maximum).`);
    if (slot.kind === "image") {
      const w = await imageWidth(file);
      if (w < MIN_IMAGE_PX) return toast.error(`Photo trop petite (${w || "illisible"} px). Choisissez une photo d'au moins ${MIN_IMAGE_PX} px de large, sinon elle sera floue.`);
    }
    setBusy(slot.key);
    try {
      const path = await uploadRestaurantFile(restaurant.id, file);
      const old = media[slot.key];
      const next = { ...media, [slot.key]: path };
      delete next[slot.key + POS_SUFFIX]; // nouveau fichier : cadrage recentré
      await save(next);
      if (old) await deleteRestaurantFile(old);
      toast.success("Média remplacé");
    } catch (e: any) {
      toast.error(e.message ?? "Erreur d'envoi");
    } finally {
      setBusy(null);
    }
  };

  const reset = async (slot: MediaSlot) => {
    const old = media[slot.key];
    if (!old) return;
    setBusy(slot.key);
    try {
      const next = { ...media };
      delete next[slot.key];
      delete next[slot.key + POS_SUFFIX];
      await save(next);
      await deleteRestaurantFile(old);
      toast.success("Média d'origine rétabli");
    } catch (e: any) {
      toast.error(e.message ?? "Erreur");
    } finally {
      setBusy(null);
    }
  };

  const setFocus = async (slot: MediaSlot, e: React.MouseEvent<HTMLDivElement>) => {
    if (slot.kind !== "image" || !media[slot.key]) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - r.left) / r.width) * 100);
    const y = Math.round(((e.clientY - r.top) / r.height) * 100);
    try {
      await save({ ...media, [slot.key + POS_SUFFIX]: `${x}% ${y}%` });
    } catch (err: any) {
      toast.error(err.message ?? "Erreur");
    }
  };
  const resetFocus = async (slot: MediaSlot) => {
    const next = { ...media };
    delete next[slot.key + POS_SUFFIX];
    try {
      await save(next);
    } catch (err: any) {
      toast.error(err.message ?? "Erreur");
    }
  };

  if (!restaurant) return null;

  return (
    <div className="max-w-5xl space-y-8">
      <header>
        <p className="text-xs uppercase tracking-[0.3em] text-terracotta font-bold mb-2">Template</p>
        <h1 className="text-3xl font-black flex items-center gap-3">
          <ImagePlus className="w-7 h-7" /> Médias du template
        </h1>
        <p className="mt-2 text-sm text-muted-foreground max-w-2xl">
          Remplacez les photos et vidéos de présentation de votre site par les vôtres. Tout ce que vous ne
          changez pas garde l'image d'origine, et vous pouvez revenir en arrière à tout moment. Pour un beau
          résultat : photos nettes d'au moins 800 px de large, le sujet bien visible. Les médias sur lesquels du
          texte est posé directement ne sont pas modifiables, pour que votre site reste lisible.
        </p>
      </header>

      {slots.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-6 text-sm">
          Votre template actuel ne contient pas de médias de présentation à remplacer : il utilise
          directement vos photos.
          <div className="mt-3 flex gap-3 flex-wrap">
            <Link to="/dashboard/galerie" className="font-bold underline">Galerie</Link>
            <Link to="/dashboard/menu" className="font-bold underline">Photos des plats</Link>
            <Link to="/dashboard/contenu" className="font-bold underline">Logo et textes</Link>
          </div>
        </div>
      ) : (
        groups.map((kind) => (
          <section key={kind}>
            <h2 className="text-lg font-black mb-4">{kind === "video" ? "Vidéos" : "Photos"}</h2>
            {kind === "video" && !canVideos && (
              <p className="mb-4 text-sm text-muted-foreground">
                Le remplacement des vidéos n'est pas inclus dans votre forfait : les vidéos d'origine restent affichées.
              </p>
            )}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {slots
                .filter((s) => s.kind === kind)
                .map((slot) => {
                  const custom = media[slot.key];
                  const locked = slot.kind === "video" && !canVideos;
                  return (
                    <div key={slot.key} className="rounded-2xl border border-border bg-card overflow-hidden">
                      <div
                        className={`aspect-video bg-black/10 relative ${slot.kind === "image" && custom ? "cursor-crosshair" : ""}`}
                        onClick={(e) => void setFocus(slot, e)}
                      >
                        {slot.kind === "video" ? (
                          custom ? (
                            <StorageVideo path={custom} className="w-full h-full object-cover" />
                          ) : (
                            <video src={slotDefaultUrl(slot)} className="w-full h-full object-cover" muted playsInline preload="metadata" />
                          )
                        ) : custom ? (
                          <StorageImage
                            path={custom}
                            alt={slot.label}
                            className="w-full h-full object-cover"
                            style={{ objectPosition: media[slot.key + POS_SUFFIX] ?? "50% 50%" }}
                          />
                        ) : (
                          <img src={slotDefaultUrl(slot)} alt={slot.label} className="w-full h-full object-cover" loading="lazy" />
                        )}
                        {custom && slot.kind === "image" && media[slot.key + POS_SUFFIX] && (() => {
                          const [px, py] = media[slot.key + POS_SUFFIX].split(" ");
                          return (
                            <span
                              className="absolute w-5 h-5 -ml-2.5 -mt-2.5 rounded-full border-2 border-white bg-terracotta/70 shadow pointer-events-none"
                              style={{ left: px, top: py }}
                            />
                          );
                        })()}
                        {custom && (
                          <span className="absolute top-2 left-2 text-[10px] font-bold uppercase tracking-wider bg-terracotta text-white px-2 py-1 rounded-full">
                            Personnalisé
                          </span>
                        )}
                      </div>
                      <div className="p-4 space-y-3">
                        <p className="text-sm font-semibold leading-snug">{slot.label}</p>
                        {slot.kind === "image" && custom && (
                          <p className="text-xs text-muted-foreground">
                            Cliquez sur la photo pour choisir la partie à garder visible.{" "}
                            {media[slot.key + POS_SUFFIX] && (
                              <button className="underline font-semibold" onClick={() => void resetFocus(slot)}>
                                Recentrer
                              </button>
                            )}
                          </p>
                        )}
                        <div className="flex gap-2">
                          <label
                            className={`flex-1 inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-white bg-terracotta ${
                              locked || busy === slot.key ? "opacity-50 pointer-events-none" : "cursor-pointer hover:bg-terracotta-deep"
                            }`}
                          >
                            <Upload className="w-3.5 h-3.5" />
                            {busy === slot.key ? "Envoi..." : "Remplacer"}
                            <input
                              type="file"
                              hidden
                              accept={slot.kind === "video" ? "video/mp4" : "image/*"}
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                e.target.value = "";
                                if (f) void replace(slot, f);
                              }}
                            />
                          </label>
                          {custom && (
                            <button
                              onClick={() => void reset(slot)}
                              disabled={busy === slot.key}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-2 text-xs font-bold hover:bg-muted"
                              title="Revenir au média d'origine"
                            >
                              <RotateCcw className="w-3.5 h-3.5" /> Rétablir
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
