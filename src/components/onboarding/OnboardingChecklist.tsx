import * as React from "react";
import { Link } from "@tanstack/react-router";
import { Check, Circle, ChevronDown, ChevronUp, PlayCircle, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

type Item = {
  id: string;
  label: string;
  hint: string;
  to: string;
  done: boolean;
  manual?: boolean;
};

const key = (id: string, k: string) => `restobf_onboarding_${k}_${id}`;

function read(k: string): string | null {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
}
function write(k: string, v: string) {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* navigation privée : on ignore */
  }
}

/** Liste « Premiers pas » : se coche toute seule quand c'est détectable, sinon à la main. */
export function OnboardingChecklist({
  restaurantId,
  template,
  menuCount,
  hasSite,
  onStartTour,
}: {
  restaurantId: string;
  template: string | null;
  menuCount: number;
  hasSite: boolean;
  onStartTour: () => void;
}) {
  const [staffCount, setStaffCount] = React.useState<number | null>(null);
  const [branding, setBranding] = React.useState<{ logo: boolean; social: boolean } | null>(null);
  const [manual, setManual] = React.useState<Record<string, boolean>>({});
  const [hidden, setHidden] = React.useState(false);
  const [open, setOpen] = React.useState(true);

  React.useEffect(() => {
    try {
      setManual(JSON.parse(read(key(restaurantId, "manual")) ?? "{}"));
    } catch {
      setManual({});
    }
    setHidden(read(key(restaurantId, "hidden")) === "1");
    setOpen(read(key(restaurantId, "open")) !== "0");
    let alive = true;
    (async () => {
      const [s, b] = await Promise.all([
        supabase
          .from("staff_members")
          .select("id", { count: "exact", head: true })
          .eq("restaurant_id", restaurantId),
        supabase
          .from("restaurants")
          .select("logo_url, social_links")
          .eq("id", restaurantId)
          .maybeSingle(),
      ]);
      if (!alive) return;
      setStaffCount(s.count ?? 0);
      const links = (b.data?.social_links ?? {}) as Record<string, string>;
      setBranding({
        logo: !!b.data?.logo_url,
        social: Object.values(links).some((v) => !!v && String(v).trim() !== ""),
      });
    })();
    return () => {
      alive = false;
    };
  }, [restaurantId]);

  const tick = (id: string) => {
    const next = { ...manual, [id]: !manual[id] };
    setManual(next);
    write(key(restaurantId, "manual"), JSON.stringify(next));
  };

  const items: Item[] = [
    {
      id: "menu",
      label: "Ajouter vos premiers plats",
      hint: "Au moins un plat avec son prix.",
      to: "/dashboard/menu",
      done: menuCount > 0,
    },
    {
      id: "template",
      label: "Choisir le style de votre site",
      hint: "Le template définit tout l'aspect de votre site public.",
      to: "/dashboard/templates",
      done: !!template,
    },
    {
      id: "brand",
      label: "Ajouter votre logo",
      hint: "Il apparaît en haut de votre site et sur les tickets.",
      to: "/dashboard/contenu",
      done: !!branding?.logo,
    },
    {
      id: "social",
      label: "Relier vos réseaux sociaux",
      hint: "Facebook, Instagram, TikTok : vos clients vous retrouvent en un clic.",
      to: "/dashboard/contenu",
      done: !!branding?.social,
    },
    {
      id: "qr",
      label: "Imprimer et coller les QR codes",
      hint: "Un par table. Cochez quand c'est fait.",
      to: "/dashboard/qr-code",
      done: !!manual.qr,
      manual: true,
    },
    {
      id: "staff",
      label: "Créer un compte pour un employé",
      hint: "Cuisinier ou serveur, avec un code PIN.",
      to: "/dashboard/staff",
      done: (staffCount ?? 0) > 0,
    },
    ...(hasSite
      ? [
          {
            id: "share",
            label: "Partager le lien de votre site",
            hint: "Sur WhatsApp, Facebook, TikTok. Cochez quand c'est fait.",
            to: "/dashboard",
            done: !!manual.share,
            manual: true,
          } as Item,
        ]
      : []),
  ];

  const doneCount = items.filter((i) => i.done).length;
  const pct = Math.round((doneCount / items.length) * 100);

  if (hidden) return null;

  const close = () => {
    setHidden(true);
    write(key(restaurantId, "hidden"), "1");
  };
  const toggleOpen = () => {
    setOpen((v) => {
      write(key(restaurantId, "open"), v ? "0" : "1");
      return !v;
    });
  };

  return (
    <section className="rounded-3xl border border-border bg-card shadow-card overflow-hidden" aria-label="Premiers pas">
      <div className="flex items-center gap-3 p-4 sm:p-5">
        <div className="flex-1 min-w-0">
          <p className="text-[10px] uppercase tracking-[0.25em] font-black text-terracotta">Premiers pas</p>
          <h2 className="text-base sm:text-lg font-black text-foreground">
            {doneCount === items.length
              ? "Tout est prêt, votre restaurant est lancé"
              : `${doneCount} sur ${items.length} étapes terminées`}
          </h2>
          <div className="mt-2 h-2 rounded-full bg-border overflow-hidden">
            <div
              className="h-full rounded-full bg-terracotta transition-all duration-500"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
        <button
          onClick={onStartTour}
          className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-terracotta/30 bg-terracotta-tint text-terracotta-deep text-xs font-bold hover:bg-terracotta/15 transition-colors"
        >
          <PlayCircle className="w-4 h-4" />
          Visite guidée
        </button>
        <button
          onClick={toggleOpen}
          className="w-9 h-9 rounded-lg border border-border flex items-center justify-center text-muted-foreground hover:bg-surface-warm"
          aria-label={open ? "Réduire" : "Déplier"}
        >
          {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
        {doneCount === items.length && (
          <button
            onClick={close}
            className="w-9 h-9 rounded-lg border border-border flex items-center justify-center text-muted-foreground hover:bg-surface-warm"
            aria-label="Masquer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {open && (
        <ul className="border-t border-border divide-y divide-border">
          {items.map((it) => (
            <li key={it.id} className="flex items-center gap-3 px-4 sm:px-5 py-3">
              <button
                onClick={() => it.manual && tick(it.id)}
                disabled={!it.manual}
                className={`shrink-0 w-6 h-6 rounded-full flex items-center justify-center border-2 transition-colors ${
                  it.done
                    ? "bg-emerald border-emerald text-white"
                    : "border-border text-transparent hover:border-terracotta"
                } ${it.manual ? "cursor-pointer" : "cursor-default"}`}
                aria-label={it.done ? "Terminé" : "À faire"}
              >
                {it.done ? <Check className="w-3.5 h-3.5" strokeWidth={3} /> : <Circle className="w-3.5 h-3.5" />}
              </button>
              <div className="flex-1 min-w-0">
                <p className={`text-sm font-bold ${it.done ? "text-muted-foreground line-through" : "text-foreground"}`}>
                  {it.label}
                </p>
                {!it.done && <p className="text-xs text-muted-foreground">{it.hint}</p>}
              </div>
              {!it.done && it.to !== "/dashboard" && (
                <Link
                  to={it.to}
                  className="shrink-0 px-3 py-1.5 rounded-lg bg-terracotta text-white text-xs font-bold hover:bg-terracotta-deep transition-colors"
                >
                  Y aller
                </Link>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
