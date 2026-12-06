import * as React from "react";
import { ArrowLeft, ArrowRight, ArrowUp, ArrowDown, X } from "lucide-react";

export type TourStep = {
  id: string;
  /** Valeur de l'attribut data-tour de l'élément à montrer. Sans cible : carte centrée. */
  target?: string;
  title: string;
  body: string;
};

type Rect = { top: number; left: number; width: number; height: number };
type Placement = "right" | "left" | "bottom" | "top" | "center";

const PAD = 6;
const CARD_W = 340;
const GAP = 18;

function findTarget(target?: string): HTMLElement | null {
  if (!target || typeof document === "undefined") return null;
  return document.querySelector<HTMLElement>(`[data-tour="${target}"]`);
}

/**
 * Visite guidée : met un élément en lumière, l'entoure, et le désigne par une flèche
 * avec une bulle d'explication. Gère le mobile (la barre latérale est ouverte via onStep).
 */
export function GuidedTour({
  steps,
  open,
  onClose,
  onStep,
}: {
  steps: TourStep[];
  open: boolean;
  onClose: (completed: boolean) => void;
  onStep?: (step: TourStep) => void;
}) {
  const [i, setI] = React.useState(0);
  const [rect, setRect] = React.useState<Rect | null>(null);
  const [vp, setVp] = React.useState({ w: 1024, h: 768 });
  const step = steps[i];

  React.useEffect(() => {
    if (open) setI(0);
  }, [open]);

  const measure = React.useCallback(() => {
    setVp({ w: window.innerWidth, h: window.innerHeight });
    const el = findTarget(step?.target);
    if (!el) return setRect(null);
    const r = el.getBoundingClientRect();
    setRect({ top: r.top, left: r.left, width: r.width, height: r.height });
  }, [step]);

  React.useEffect(() => {
    if (!open || !step) return;
    onStep?.(step);
    // Laisse le temps à la barre latérale de s'ouvrir, puis centre l'élément et mesure
    const t1 = window.setTimeout(() => {
      findTarget(step.target)?.scrollIntoView({ block: "center", behavior: "auto" });
      measure();
    }, 260);
    const t2 = window.setTimeout(measure, 520);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [open, i, step?.id]);

  React.useEffect(() => {
    if (!open) return;
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [open, measure]);

  const last = i === steps.length - 1;
  const next = React.useCallback(() => (last ? onClose(true) : setI((v) => v + 1)), [last, onClose]);
  const prev = React.useCallback(() => setI((v) => Math.max(0, v - 1)), []);

  React.useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose(false);
      else if (e.key === "ArrowRight" || e.key === "Enter") next();
      else if (e.key === "ArrowLeft") prev();
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open, next, prev, onClose]);

  if (!open || !step) return null;

  const cardW = Math.min(CARD_W, vp.w - 24);
  let placement: Placement = "center";
  let cardStyle: React.CSSProperties = {
    top: "50%",
    left: "50%",
    transform: "translate(-50%, -50%)",
    width: Math.min(400, vp.w - 24),
  };
  let arrowStyle: React.CSSProperties | null = null;
  let ArrowIcon = ArrowLeft;

  if (rect) {
    const cardH = 230;
    const spaceRight = vp.w - (rect.left + rect.width);
    const spaceLeft = rect.left;
    const spaceBottom = vp.h - (rect.top + rect.height);
    const clampTop = (t: number) => Math.max(12, Math.min(t, vp.h - cardH - 12));
    const clampLeft = (l: number) => Math.max(12, Math.min(l, vp.w - cardW - 12));
    if (spaceRight >= cardW + GAP + 24) {
      placement = "right";
      cardStyle = {
        top: clampTop(rect.top + rect.height / 2 - cardH / 2),
        left: rect.left + rect.width + PAD + GAP,
        width: cardW,
      };
      arrowStyle = {
        top: rect.top + rect.height / 2 - 14,
        left: rect.left + rect.width + PAD + 2,
      };
      ArrowIcon = ArrowLeft;
    } else if (spaceLeft >= cardW + GAP + 24) {
      placement = "left";
      cardStyle = {
        top: clampTop(rect.top + rect.height / 2 - cardH / 2),
        left: rect.left - PAD - GAP - cardW,
        width: cardW,
      };
      arrowStyle = { top: rect.top + rect.height / 2 - 14, left: rect.left - PAD - 30 };
      ArrowIcon = ArrowRight;
    } else if (spaceBottom >= cardH + GAP + 12) {
      placement = "bottom";
      cardStyle = {
        top: rect.top + rect.height + PAD + GAP + 24,
        left: clampLeft(rect.left + rect.width / 2 - cardW / 2),
        width: cardW,
      };
      arrowStyle = {
        top: rect.top + rect.height + PAD + 2,
        left: rect.left + rect.width / 2 - 14,
      };
      ArrowIcon = ArrowUp;
    } else {
      placement = "top";
      cardStyle = {
        top: Math.max(12, rect.top - PAD - GAP - 24 - cardH),
        left: clampLeft(rect.left + rect.width / 2 - cardW / 2),
        width: cardW,
      };
      arrowStyle = { top: rect.top - PAD - 30, left: rect.left + rect.width / 2 - 14 };
      ArrowIcon = ArrowDown;
    }
  }

  return (
    <div className="fixed inset-0 z-[200]" role="dialog" aria-modal="true" aria-label="Visite guidée">
      {/* Bloque les clics derrière la visite */}
      <div className="absolute inset-0" onClick={() => undefined} />

      {rect ? (
        <div
          className="tour-spot pointer-events-none fixed rounded-2xl border-2 border-terracotta"
          style={{
            top: rect.top - PAD,
            left: rect.left - PAD,
            width: rect.width + PAD * 2,
            height: rect.height + PAD * 2,
            boxShadow: "0 0 0 9999px rgba(24, 18, 12, 0.66)",
            transition: "all 260ms cubic-bezier(.4,0,.2,1)",
          }}
        />
      ) : (
        <div className="absolute inset-0 bg-[rgba(24,18,12,0.66)]" />
      )}

      {rect && arrowStyle && (
        <div
          className={`tour-arrow tour-arrow-${placement} pointer-events-none fixed w-7 h-7 rounded-full bg-terracotta text-white flex items-center justify-center shadow-lg`}
          style={arrowStyle}
        >
          <ArrowIcon className="w-4 h-4" strokeWidth={3} />
        </div>
      )}

      <div
        key={step.id}
        className="tour-card fixed rounded-2xl border border-border bg-card shadow-2xl p-5"
        style={cardStyle}
      >
        <button
          onClick={() => onClose(false)}
          className="absolute top-3 right-3 w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-surface-warm hover:text-foreground transition-colors"
          aria-label="Quitter la visite"
        >
          <X className="w-4 h-4" />
        </button>
        <p className="text-[10px] uppercase tracking-[0.25em] font-black text-terracotta mb-1.5">
          Étape {i + 1} sur {steps.length}
        </p>
        <h3 className="text-lg font-black text-foreground pr-8 leading-snug">{step.title}</h3>
        <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{step.body}</p>

        <div className="mt-4 flex gap-1" aria-hidden>
          {steps.map((s, idx) => (
            <span
              key={s.id}
              className={`h-1.5 rounded-full transition-all ${
                idx === i ? "w-6 bg-terracotta" : idx < i ? "w-1.5 bg-terracotta/50" : "w-1.5 bg-border"
              }`}
            />
          ))}
        </div>

        <div className="mt-4 flex items-center justify-between gap-2">
          <button
            onClick={() => onClose(false)}
            className="text-xs font-bold text-muted-foreground hover:text-foreground transition-colors"
          >
            Passer la visite
          </button>
          <div className="flex items-center gap-2">
            {i > 0 && (
              <button
                onClick={prev}
                className="px-3 py-2 rounded-lg border border-border text-xs font-bold text-foreground hover:bg-surface-warm transition-colors"
              >
                Précédent
              </button>
            )}
            <button
              onClick={next}
              className="px-4 py-2 rounded-lg bg-terracotta text-white text-xs font-bold hover:bg-terracotta-deep transition-colors inline-flex items-center gap-1.5"
              autoFocus
            >
              {last ? "Terminer" : "Suivant"}
              {!last && <ArrowRight className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes tour-pulse { 0%,100% { box-shadow: 0 0 0 9999px rgba(24,18,12,.66), 0 0 0 0 rgba(200,90,40,.55);} 50% { box-shadow: 0 0 0 9999px rgba(24,18,12,.66), 0 0 0 10px rgba(200,90,40,0);} }
        .tour-spot { animation: tour-pulse 1.8s ease-in-out infinite; }
        @keyframes tour-nudge-right { 0%,100% { transform: translateX(0);} 50% { transform: translateX(-7px);} }
        @keyframes tour-nudge-left { 0%,100% { transform: translateX(0);} 50% { transform: translateX(7px);} }
        @keyframes tour-nudge-bottom { 0%,100% { transform: translateY(0);} 50% { transform: translateY(-7px);} }
        @keyframes tour-nudge-top { 0%,100% { transform: translateY(0);} 50% { transform: translateY(7px);} }
        .tour-arrow-right { animation: tour-nudge-right 1s ease-in-out infinite; }
        .tour-arrow-left { animation: tour-nudge-left 1s ease-in-out infinite; }
        .tour-arrow-bottom { animation: tour-nudge-bottom 1s ease-in-out infinite; }
        .tour-arrow-top { animation: tour-nudge-top 1s ease-in-out infinite; }
        @keyframes tour-in { from { opacity: 0; transform: translateY(6px) scale(.98);} to { opacity: 1; transform: none;} }
        .tour-card { animation: tour-in 220ms ease-out; }
        @media (prefers-reduced-motion: reduce) { .tour-spot,.tour-arrow,.tour-card { animation: none !important; } }
      `}</style>
    </div>
  );
}
