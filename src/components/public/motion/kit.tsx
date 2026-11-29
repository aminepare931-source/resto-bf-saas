import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";

/**
 * Boîte à outils motion des templates Premium.
 * Tout ici respecte prefers-reduced-motion : l'animation se coupe, le contenu reste lisible.
 */

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const on = () => setReduced(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return reduced;
}

/* ---------- Défilement fluide (Lenis) ---------- */

type ScrollApi = { scrollTo: (target: string | number, offset?: number) => void };
const ScrollCtx = createContext<ScrollApi>({
  scrollTo: (t, o = 0) => {
    if (typeof t === "number") window.scrollTo({ top: t + o, behavior: "smooth" });
    else document.querySelector(t)?.scrollIntoView({ behavior: "smooth" });
  },
});
export const useSmoothScrollApi = () => useContext(ScrollCtx);

export function SmoothScroll({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();
  const lenisRef = useRef<{ scrollTo: (t: string | number, o?: { offset?: number }) => void } | null>(
    null,
  );

  useEffect(() => {
    if (reduced) return;
    let raf = 0;
    let destroyed = false;
    let lenis: { raf: (t: number) => void; destroy: () => void } | null = null;
    import("lenis").then(({ default: Lenis }) => {
      if (destroyed) return;
      const l = new Lenis({ duration: 1.15, smoothWheel: true, syncTouch: false });
      lenis = l;
      lenisRef.current = l as never;
      const loop = (t: number) => {
        l.raf(t);
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    });
    return () => {
      destroyed = true;
      cancelAnimationFrame(raf);
      lenis?.destroy();
      lenisRef.current = null;
    };
  }, [reduced]);

  const api = useMemo<ScrollApi>(
    () => ({
      scrollTo: (target, offset = 0) => {
        const l = lenisRef.current;
        if (l) l.scrollTo(target, { offset });
        else if (typeof target === "string")
          document.querySelector(target)?.scrollIntoView({ behavior: "smooth" });
        else window.scrollTo({ top: target + offset, behavior: "smooth" });
      },
    }),
    [],
  );

  return <ScrollCtx.Provider value={api}>{children}</ScrollCtx.Provider>;
}

/* ---------- Barre de progression ---------- */

export function ScrollProgress({ color }: { color: string }) {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 24, restDelta: 0.001 });
  return (
    <motion.div
      aria-hidden
      style={{
        scaleX,
        background: color,
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        height: 3,
        transformOrigin: "0 50%",
        zIndex: 120,
      }}
    />
  );
}

/* ---------- Texte révélé mot par mot ---------- */

export function SplitReveal({
  text,
  as: Tag = "h2",
  className,
  style,
  delay = 0,
  stagger = 0.06,
  immediate = false,
}: {
  text: string;
  as?: "h1" | "h2" | "h3" | "p" | "span";
  className?: string;
  style?: CSSProperties;
  delay?: number;
  stagger?: number;
  /** Joue dès le montage (hero) au lieu d'attendre le scroll. */
  immediate?: boolean;
}) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLElement | null>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -12% 0px" });
  const go = immediate || inView;
  const words = text.split(/\s+/).filter(Boolean);
  const MotionTag = motion[Tag] as typeof motion.h2;
  return (
    <MotionTag
      ref={ref as never}
      className={className}
      style={style}
      aria-label={text}
    >
      {words.map((w, i) => (
        <span
          key={i}
          aria-hidden
          style={{ display: "inline-block", overflow: "hidden", verticalAlign: "bottom", paddingBottom: "0.12em" }}
        >
          <motion.span
            style={{ display: "inline-block", willChange: "transform" }}
            initial={reduced ? false : { y: "110%", rotate: 4 }}
            animate={go ? { y: "0%", rotate: 0 } : undefined}
            transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1], delay: delay + i * stagger }}
          >
            {w}
            {i < words.length - 1 ? " " : ""}
          </motion.span>
        </span>
      ))}
    </MotionTag>
  );
}

/* ---------- Apparition au scroll ---------- */

export function Appear({
  children,
  delay = 0,
  y = 40,
  x = 0,
  scale = 1,
  className,
  style,
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  x?: number;
  scale?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className={className}
      style={style}
      initial={reduced ? false : { opacity: 0, y, x, scale }}
      whileInView={{ opacity: 1, y: 0, x: 0, scale: 1 }}
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay }}
    >
      {children}
    </motion.div>
  );
}

/* ---------- Parallaxe liée au scroll ---------- */

export function Parallax({
  children,
  speed = 0.2,
  className,
  style,
  fill = false,
}: {
  children: ReactNode;
  /** 0.2 = se déplace de 20 % de la hauteur du cadre pendant la traversée de l'écran */
  speed?: number;
  className?: string;
  style?: CSSProperties;
  /**
   * true : le contenu (une image) est agrandi pour remplir le cadre à tout moment, sans bord vide.
   * false : le bloc flotte librement (colonnes de galerie, grand titre) sans rogner son contenu.
   */
  fill?: boolean;
}) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const a = Math.abs(speed);
  const sign = speed < 0 ? -1 : 1;
  const amp = fill ? (a / (1 + 2 * a)) * 100 : a * 100;
  const y = useTransform(scrollYProgress, [0, 1], [`${sign * amp}%`, `${-sign * amp}%`]);
  if (!fill) {
    return (
      <div ref={ref} className={className} style={style}>
        <motion.div style={{ y: reduced ? 0 : y, willChange: "transform" }}>{children}</motion.div>
      </div>
    );
  }
  return (
    <div ref={ref} className={className} style={{ ...style, overflow: "hidden", position: "relative" }}>
      <motion.div
        style={{
          y: reduced ? 0 : y,
          height: `${(1 + 2 * a) * 100}%`,
          marginTop: `${-a * 100}%`,
          willChange: "transform",
        }}
      >
        {children}
      </motion.div>
    </div>
  );
}

/* ---------- Bandeau défilant ---------- */

export function Marquee({
  items,
  speed = 38,
  className,
  style,
}: {
  items: string[];
  /** secondes pour un tour complet */
  speed?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const reduced = useReducedMotion();
  const row = (
    <>
      {items.map((t, i) => (
        <span key={i} className="pm-marquee-item">
          {t}
          <i aria-hidden className="pm-marquee-dot" />
        </span>
      ))}
    </>
  );
  return (
    <div className={className} style={{ ...style, overflow: "hidden", whiteSpace: "nowrap" }} aria-hidden>
      <div
        className="pm-marquee-track"
        style={{
          display: "inline-flex",
          animation: reduced ? "none" : `pm-marquee ${speed}s linear infinite`,
        }}
      >
        <div style={{ display: "inline-flex" }}>{row}</div>
        <div style={{ display: "inline-flex" }}>{row}</div>
      </div>
    </div>
  );
}

/* ---------- Bouton magnétique ---------- */

export function Magnetic({
  children,
  strength = 0.3,
}: {
  children: ReactNode;
  strength?: number;
}) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement | null>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 220, damping: 16, mass: 0.4 });
  const sy = useSpring(y, { stiffness: 220, damping: 16, mass: 0.4 });
  const fine = useRef(true);
  useEffect(() => {
    fine.current = window.matchMedia("(pointer: fine)").matches;
  }, []);
  return (
    <motion.div
      ref={ref}
      style={{ x: sx, y: sy, display: "inline-block" }}
      onMouseMove={(e) => {
        if (reduced || !fine.current || !ref.current) return;
        const r = ref.current.getBoundingClientRect();
        x.set((e.clientX - (r.left + r.width / 2)) * strength);
        y.set((e.clientY - (r.top + r.height / 2)) * strength);
      }}
      onMouseLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      {children}
    </motion.div>
  );
}

/* ---------- Halo qui suit le curseur ---------- */

export function CursorSpotlight({ color }: { color: string }) {
  const reduced = useReducedMotion();
  const x = useMotionValue(-400);
  const y = useMotionValue(-400);
  const sx = useSpring(x, { stiffness: 140, damping: 22, mass: 0.6 });
  const sy = useSpring(y, { stiffness: 140, damping: 22, mass: 0.6 });
  const [fine, setFine] = useState(false);
  useEffect(() => {
    setFine(window.matchMedia("(pointer: fine)").matches);
    const move = (e: PointerEvent) => {
      x.set(e.clientX - 260);
      y.set(e.clientY - 260);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [x, y]);
  if (reduced || !fine) return null;
  return (
    <motion.div
      aria-hidden
      style={{
        x: sx,
        y: sy,
        position: "fixed",
        top: 0,
        left: 0,
        width: 520,
        height: 520,
        borderRadius: "50%",
        background: `radial-gradient(circle, ${color} 0%, transparent 65%)`,
        pointerEvents: "none",
        zIndex: 1,
        mixBlendMode: "screen",
      }}
    />
  );
}

/* ---------- Carte inclinée en 3D ---------- */

export function TiltCard({
  children,
  className,
  style,
  onClick,
  max = 9,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  onClick?: () => void;
  max?: number;
}) {
  const reduced = useReducedMotion();
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const srx = useSpring(rx, { stiffness: 200, damping: 18 });
  const sry = useSpring(ry, { stiffness: 200, damping: 18 });
  const fine = useRef(true);
  useEffect(() => {
    fine.current = window.matchMedia("(pointer: fine)").matches;
  }, []);
  return (
    <motion.div
      className={className}
      onClick={onClick}
      style={{
        ...style,
        rotateX: srx,
        rotateY: sry,
        transformPerspective: 900,
        transformStyle: "preserve-3d",
      }}
      onMouseMove={(e) => {
        if (reduced || !fine.current) return;
        const r = e.currentTarget.getBoundingClientRect();
        ry.set(((e.clientX - r.left) / r.width - 0.5) * max * 2);
        rx.set(-((e.clientY - r.top) / r.height - 0.5) * max * 2);
      }}
      onMouseLeave={() => {
        rx.set(0);
        ry.set(0);
      }}
    >
      {children}
    </motion.div>
  );
}

/* ---------- Mot par mot allumé par le scroll (manifeste) ---------- */

export function ScrollWords({
  text,
  className,
  style,
  dim = 0.18,
}: {
  text: string;
  className?: string;
  style?: CSSProperties;
  dim?: number;
}) {
  const ref = useRef<HTMLParagraphElement | null>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 85%", "end 45%"] });
  const words = text.split(/\s+/).filter(Boolean);
  return (
    <p ref={ref} className={className} style={style}>
      {words.map((w, i) => (
        <ScrollWord key={i} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]} dim={dim}>
          {w}
        </ScrollWord>
      ))}
    </p>
  );
}

function ScrollWord({
  children,
  progress,
  range,
  dim,
}: {
  children: ReactNode;
  progress: MotionValue<number>;
  range: [number, number];
  dim: number;
}) {
  const opacity = useTransform(progress, range, [dim, 1]);
  return (
    <motion.span style={{ opacity, display: "inline-block", marginRight: "0.28em" }}>
      {children}
    </motion.span>
  );
}

/* ---------- Rideau d'entrée ---------- */

export function IntroCurtain({
  name,
  bg,
  ink,
  accent,
}: {
  name: string;
  bg: string;
  ink: string;
  accent: string;
}) {
  const reduced = useReducedMotion();
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (reduced) {
      setDone(true);
      return;
    }
    const t = setTimeout(() => setDone(true), 1500);
    return () => clearTimeout(t);
  }, [reduced]);
  if (reduced) return null;
  return (
    <motion.div
      aria-hidden
      initial={{ y: 0 }}
      animate={done ? { y: "-100%" } : { y: 0 }}
      transition={{ duration: 0.9, ease: [0.76, 0, 0.24, 1] }}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 200,
        background: bg,
        display: "grid",
        placeItems: "center",
        pointerEvents: done ? "none" : "auto",
      }}
    >
      <div style={{ textAlign: "center", overflow: "hidden" }}>
        <motion.div
          initial={{ y: "110%" }}
          animate={{ y: done ? "-110%" : "0%" }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: done ? 0 : 0.15 }}
          style={{ color: ink, fontSize: "clamp(1.6rem, 6vw, 3.4rem)", fontWeight: 700, letterSpacing: "0.04em" }}
        >
          {name}
        </motion.div>
        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: done ? 0 : 1 }}
          transition={{ duration: 1.1, ease: [0.76, 0, 0.24, 1] }}
          style={{ height: 2, background: accent, marginTop: 14, transformOrigin: "0 50%" }}
        />
      </div>
    </motion.div>
  );
}


/* ---------- Compteur animé ---------- */

export function CountUp({
  to,
  decimals = 0,
  className,
}: {
  to: number;
  decimals?: number;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(ref, { once: true });
  const [txt, setTxt] = useState(reduced ? to.toFixed(decimals) : (0).toFixed(decimals));
  useEffect(() => {
    if (reduced) {
      setTxt(to.toFixed(decimals));
      return;
    }
    if (!inView) return;
    const c = animate(0, to, {
      duration: 1.8,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setTxt(v.toFixed(decimals)),
    });
    return () => c.stop();
  }, [inView, to, decimals, reduced]);
  return (
    <span ref={ref} className={className}>
      {txt}
    </span>
  );
}

/* ---------- Profondeur : décalage selon la position du curseur ---------- */

export function useMouseDepth(strength = 1) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 60, damping: 20 });
  const sy = useSpring(y, { stiffness: 60, damping: 20 });
  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const move = (e: PointerEvent) => {
      x.set((e.clientX / window.innerWidth - 0.5) * 2 * strength);
      y.set((e.clientY / window.innerHeight - 0.5) * 2 * strength);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [x, y, strength]);
  return { x: sx, y: sy };
}
