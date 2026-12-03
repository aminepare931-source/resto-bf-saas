import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { m as mu, isOverridden, ps } from "@/lib/template-media";
import type { CSSProperties, ReactNode } from "react";
import {
  AnimatePresence,
  motion,
  useInView,
  useMotionValue,
  useScroll,
  useTransform,
  type MotionValue,
} from "motion/react";
import {
  ArrowRight,
  CalendarDays,
  CreditCard,
  Check,
  CheckCircle2,
  Copy,
  Minus,
  Navigation,
  Receipt,
  Search,
  Trash2,
  ChefHat,
  ChevronLeft,
  ChevronRight,
  Clock,
  Phone,
  ShoppingBag,
  Tag as TagIcon,
  Truck,
  Facebook,
  Heart,
  Instagram,
  MapPin,
  Menu as MenuIcon,
  MessageCircle,
  Moon,
  Play,
  Plus,
  Sandwich,
  Smile,
  Star,
  Sun,
  UtensilsCrossed,
  X,
  Youtube,
} from "lucide-react";
import { StorageImage } from "@/components/StorageImage";
import { StorageVideo } from "@/components/StorageVideo";
import {
  AdvancedReservationForm,
  FloatingWhatsApp,
  ReviewForm,
  ReviewList,
  avgRating,
  buildViewHref,
  groupByCategory,
} from "../shared";
import type { PublicMenuItem, TemplateProps, Theme } from "../shared";
import { useCart } from "../CartContext";
import { STATUS_ICONS, STATUS_LABELS, useOrderFlow } from "../OrderCart";
import {
  Appear,
  CountUp,
  IntroCurtain,
  Magnetic,
  Marquee,
  ScrollProgress,
  SmoothScroll,
  TiltCard,
  useMouseDepth,
  useReducedMotion,
  useSmoothScrollApi,
} from "../motion/kit";

/* ============================================================
   Premium « Fast-food & Street » : reproduction de la maquette
   (hero photo, à propos, carte en carrousel, réservation, footer)
   + motion design : titre cinétique, burger qui se compose au scroll,
   carrousel interactif, ajout au panier animé, thème clair/sombre.
   ============================================================ */

export const IMG = "/premium-motion/fastfood";

export type PageKey = "menu" | "experience" | "galerie" | "avis" | "localisation" | "reservation";
export type HomeCtx = {
  restaurant: TemplateProps["restaurant"];
  menu: PublicMenuItem[];
  reviews: TemplateProps["reviews"];
  rating: number | null;
  videos: { id: string; image_url: string }[];
  reduced: boolean;
  canAdd: boolean;
  poppedId: string | null;
  theme: Theme;
  light: boolean;
  waHref: string | null;
  head: string;
  hl: string;
  tail: string;
  sub: string;
  about: string;
  wall: WallPhoto[];
  ticker: string[];
  stats: { n: number; label: string; dec?: number; suffix?: string }[];
  onOpen: (d: PublicMenuItem, pt: Pt) => void;
  onAdd: (d: PublicMenuItem) => void;
  onVideo: () => void;
  visit: (k: ViewKey) => void;
};
export type FFSkin = {
  fonts: string;
  head: string;
  cls: string;
  css: string;
  palette: (light: boolean) => Palette;
  /** Photo d'en-tête des pages ; null = fond généré (braises, dégradé). */
  pagePhoto: (src: string) => string | null;
  logo: (size: number) => ReactNode;
  home: (c: HomeCtx) => ReactNode;
  story: (c: { restaurant: TemplateProps["restaurant"]; about: string; stats: HomeCtx["stats"]; reduced: boolean; visit: (k: ViewKey) => void }) => ReactNode;
  wall: (gallery: TemplateProps["gallery"], restaurant: TemplateProps["restaurant"]) => WallPhoto[];
  searchHint: string;
  menuSub: (n: number) => string;
  /** Écran de chargement propre au template (sinon rideau uni). */
  intro?: (name: string, pal: Palette) => ReactNode;
  /** Thème clair par défaut (sinon sombre). */
  defaultLight?: boolean;
  /** Page réservation propre au template (sinon page standard). */
  resa?: (c: { restaurant: TemplateProps["restaurant"]; theme: Theme; waHref: string | null; reduced: boolean }) => ReactNode;
};
const SkinCtx = createContext<FFSkin | null>(null);
function useSkin(): FFSkin {
  return useContext(SkinCtx) ?? FASTFOOD_SKIN;
}
const FONTS =
  "https://fonts.googleapis.com/css2?family=Poppins:ital,wght@0,400;0,500;0,600;0,700;0,800;1,700;1,800;1,900&family=Kaushan+Script&display=swap";

export const lum = (hex: string) => {
  let h = hex.replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h, 16);
  return 0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
};

export const fcfa = (n: number) => `${new Intl.NumberFormat("fr-FR").format(n)} FCFA`;

/* ---------- petites briques ---------- */

export function Line({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  const reduced = useReducedMotion();
  return (
    <span className="ff-line">
      <motion.span
        className={className}
        style={{ display: "inline-block", transformOrigin: "0 100%" }}
        initial={reduced ? false : { y: "115%", skewY: 9 }}
        animate={{ y: "0%", skewY: 0 }}
        transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1], delay }}
      >
        {children}
      </motion.span>
    </span>
  );
}

/** Trait dessiné à la main sous un mot. */
export function Swoosh({ delay = 0, color }: { delay?: number; color: string }) {
  const reduced = useReducedMotion();
  const ref = useRef<SVGSVGElement | null>(null);
  const inView = useInView(ref, { once: true });
  return (
    <svg ref={ref} className="ff-swoosh" viewBox="0 0 240 16" preserveAspectRatio="none" aria-hidden>
      <motion.path
        d="M3 11 C 45 2, 95 15, 140 7 S 205 4, 237 9"
        fill="none"
        stroke={color}
        strokeWidth="5"
        strokeLinecap="round"
        initial={reduced ? false : { pathLength: 0 }}
        animate={inView ? { pathLength: 1 } : undefined}
        transition={{ duration: 0.9, ease: [0.65, 0, 0.35, 1], delay }}
      />
    </svg>
  );
}

export function Tag({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <Appear y={16}>
      <span className="ff-tag">
        {icon}
        {children}
      </span>
    </Appear>
  );
}

export function Slashes({ className }: { className?: string }) {
  const reduced = useReducedMotion();
  return (
    <svg className={className} viewBox="0 0 48 52" aria-hidden>
      {[
        "M6 8 L26 18",
        "M2 26 L28 28",
        "M8 46 L26 38",
      ].map((d, i) => (
        <motion.path
          key={i}
          d={d}
          stroke="currentColor"
          strokeWidth="5"
          strokeLinecap="round"
          fill="none"
          animate={reduced ? undefined : { opacity: [0.35, 1, 0.35], x: [0, i === 1 ? 3 : 2, 0] }}
          transition={{ duration: 2.2, repeat: Infinity, delay: i * 0.25, ease: "easeInOut" }}
        />
      ))}
    </svg>
  );
}

export function FoodPic({ path, alt, fallback }: { path: string | null | undefined; alt: string; fallback?: string }) {
  const skin = useSkin();
  if (path && path.trim()) return <StorageImage path={path} alt={alt} className="ff-img" />;
  if (fallback) return <img src={mu(fallback)} alt={alt} className="ff-img" loading="lazy" decoding="async" style={ps(fallback) ? { objectPosition: ps(fallback) } : undefined} />;
  return (
    <div className="ff-img ff-noimg" role="img" aria-label={alt}>
      {skin.logo(46)}
    </div>
  );
}

/* ---------- Le plateau complet qui se compose au scroll ---------- */

const LAYERS = [
  { key: "pain", from: 0.07, to: 0.17 },
  { key: "sauce", from: 0.13, to: 0.23 },
  { key: "viande", from: 0.19, to: 0.29 },
  { key: "fromage", from: 0.25, to: 0.35 },
  { key: "tomate", from: 0.31, to: 0.41 },
  { key: "salade", from: 0.37, to: 0.45 },
  { key: "dessus", from: 0.41, to: 0.5 },
] as const;

const STEPS = [
  { label: "Le burger, fait minute", from: 0.06, to: 0.5 },
  { label: "Les frites dorées", from: 0.5, to: 0.64 },
  { label: "Le soda bien frais", from: 0.64, to: 0.78 },
  { label: "La sauce maison", from: 0.78, to: 0.88 },
  { label: "Votre plateau est prêt", from: 0.88, to: 0.98 },
] as const;

function BurgerLayer({
  progress,
  from,
  to,
  children,
}: {
  progress: MotionValue<number>;
  from: number;
  to: number;
  children: ReactNode;
}) {
  const y = useTransform(progress, [from, to], [-460, 0]);
  const opacity = useTransform(progress, [from, from + 0.025], [0, 1]);
  const rotate = useTransform(progress, [from, to], [-7, 0]);
  return (
    <motion.g style={{ y, opacity, rotate, transformOrigin: "210px 200px" }}>{children}</motion.g>
  );
}

function BurgerLabel({
  progress,
  from,
  to,
  label,
  index,
}: {
  progress: MotionValue<number>;
  from: number;
  to: number;
  label: string;
  index: number;
}) {
  const opacity = useTransform(progress, [from, to], [0.25, 1]);
  const x = useTransform(progress, [from, to], [18, 0]);
  const fill = useTransform(progress, [from, to], [0, 1]);
  return (
    <motion.li style={{ opacity, x }}>
      <span className="ff-bl-n">{String(index + 1).padStart(2, "0")}</span>
      <span className="ff-bl-t">{label}</span>
      <span className="ff-bl-bar">
        <motion.i style={{ scaleX: fill }} />
      </span>
    </motion.li>
  );
}

/** Une frite qui jaillit du carton. */
function Fry({ progress, k, x, h, r }: { progress: MotionValue<number>; k: number; x: number; h: number; r: number }) {
  const from = 0.54 + k * 0.006;
  const sy = useTransform(progress, [from, from + 0.07], [0, 1]);
  return (
    <motion.g style={{ scaleY: sy, transformOrigin: `${x + 3.5}px 246px`, rotate: r }}>
      <rect x={x} y={246 - h} width="7.5" height={h} rx="3" fill="#ffc21a" />
      <rect x={x + 4.5} y={246 - h + 2} width="2" height={h - 4} rx="1" fill="#e89b0c" opacity=".7" />
    </motion.g>
  );
}

function TrayBuilder({ reduced, onMenu }: { reduced: boolean; onMenu: () => void }) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end end"] });
  const still = useMotionValue(1);
  const progress = reduced ? still : scrollYProgress;

  const L = (k: string) => LAYERS.find((l) => l.key === k)!;
  const trayY = useTransform(progress, [0, 0.07], [120, 0]);
  const trayO = useTransform(progress, [0, 0.05], [0, 1]);
  const shadow = useTransform(progress, [0.05, 0.5], [0, 0.35]);
  const lift = useTransform(progress, [0.92, 0.97, 1], [1, 1.04, 1]);

  const friesY = useTransform(progress, [0.5, 0.6], [200, 0]);
  const friesO = useTransform(progress, [0.5, 0.53], [0, 1]);
  const cupY = useTransform(progress, [0.64, 0.74, 0.78], [-330, 10, 0]);
  const cupO = useTransform(progress, [0.64, 0.67], [0, 1]);
  const cupR = useTransform(progress, [0.64, 0.76], [-14, 0]);
  const sauceS = useTransform(progress, [0.78, 0.85, 0.88], [0, 1.18, 1]);
  const stampS = useTransform(progress, [0.9, 0.95, 0.98], [0, 1.25, 1]);
  const stampR = useTransform(progress, [0.9, 0.98], [-50, -12]);
  const steamO = useTransform(progress, [0.9, 1], [0, 1]);

  const fries = Array.from({ length: 9 }).map((_, k) => ({
    k,
    x: 272 + k * 8.4,
    h: 46 + ((k * 7) % 5) * 7,
    r: ((k % 5) - 2) * 5,
  }));

  return (
    <section
      id="plateau"
      ref={sectionRef}
      className={reduced ? "ff-burger ff-burger-static" : "ff-burger"}
      aria-label="Le plateau complet se compose sous vos yeux"
    >
      <div className="ff-burger-pin">
        <div className="ff-burger-copy">
          <p className="ff-eyebrow">Fait minute</p>
          <h2 className="ff-h2">
            Le plateau complet, <em>composé sous vos yeux</em>
            <span className="ff-red">.</span>
          </h2>
          <ul className="ff-bl">
            {STEPS.map((l, i) => (
              <BurgerLabel key={l.label} progress={progress} from={l.from} to={l.to} label={l.label} index={i} />
            ))}
          </ul>
          <button className="ff-btn ff-btn-red ff-tray-cta" onClick={onMenu}>
            Choisir mon plateau <ArrowRight size={16} />
          </button>
        </div>
        <motion.div className="ff-burger-art" style={{ scale: lift }}>
          <svg viewBox="0 0 560 420" role="img" aria-label="Un plateau fast-food : burger, frites, soda et sauce">
            <defs>
              <linearGradient id="ffBun" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#f3b04a" />
                <stop offset="1" stopColor="#c9721a" />
              </linearGradient>
              <linearGradient id="ffBun2" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#e8a23c" />
                <stop offset="1" stopColor="#b8620f" />
              </linearGradient>
              <linearGradient id="ffPatty" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#6b3a1d" />
                <stop offset="1" stopColor="#3a1d0c" />
              </linearGradient>
            <linearGradient id="ffTray" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#e11d2a" />
                <stop offset="1" stopColor="#8f0e17" />
              </linearGradient>
              <linearGradient id="ffCola" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#5a2a14" />
                <stop offset="1" stopColor="#25100a" />
              </linearGradient>
            </defs>
            {/* plateau */}
            <motion.g style={{ y: trayY, opacity: trayO }}>
              <path d="M18 298 H542 L516 374 a14 14 0 0 1 -13 9 H57 a14 14 0 0 1 -13 -9 Z" fill="url(#ffTray)" />
              <path d="M18 296 H542 a9 9 0 0 1 0 12 H18 a9 9 0 0 1 0 -12 Z" fill="#ff3b47" />
              <rect x="50" y="290" width="460" height="9" rx="4.5" fill="#fff1c9" />
              <path d="M64 336 H496" stroke="#ffc21a" strokeWidth="5" strokeLinecap="round" strokeDasharray="2 15" opacity=".85" />
            </motion.g>
            <motion.ellipse cx="124" cy="300" rx="112" ry="7" fill="#000" style={{ opacity: shadow }} />

            {/* burger */}
            <g transform="translate(-14 70) scale(.66)">
              <BurgerLayer progress={progress} from={L("pain").from} to={L("pain").to}>
                <path
                  d="M70 298 H350 a10 10 0 0 1 10 10 v6 a28 28 0 0 1 -28 28 H88 a28 28 0 0 1 -28 -28 v-6 a10 10 0 0 1 10 -10z"
                  fill="url(#ffBun2)"
                />
              </BurgerLayer>
              <BurgerLayer progress={progress} from={L("sauce").from} to={L("sauce").to}>
                <path
                  d="M62 290 q16 -15 32 0 t32 0 t32 0 t32 0 t32 0 t32 0 t32 0 t32 0 t32 0 v14 H62z"
                  fill="#e11d2a"
                />
              </BurgerLayer>
              <BurgerLayer progress={progress} from={L("viande").from} to={L("viande").to}>
                <rect x="58" y="254" width="304" height="42" rx="21" fill="url(#ffPatty)" />
                <path
                  d="M104 262 v26 M150 260 v30 M196 260 v30 M242 260 v30 M288 260 v30 M330 262 v26"
                  stroke="#1d0d05"
                  strokeWidth="4"
                  strokeLinecap="round"
                  opacity=".45"
                />
              </BurgerLayer>
              <BurgerLayer progress={progress} from={L("fromage").from} to={L("fromage").to}>
                <path d="M60 246 H360 v10 l-34 0 l-10 26 l-16 -26 H112 l-14 20 l-14 -20 H60z" fill="#ffc21a" />
              </BurgerLayer>
              <BurgerLayer progress={progress} from={L("tomate").from} to={L("tomate").to}>
                {[100, 155, 210, 265, 320].map((cx) => (
                  <g key={cx}>
                    <ellipse cx={cx} cy="236" rx="31" ry="13" fill="#d9232d" />
                    <ellipse cx={cx} cy="234" rx="20" ry="6" fill="#ef5a5f" opacity=".7" />
                  </g>
                ))}
              </BurgerLayer>
              <BurgerLayer progress={progress} from={L("salade").from} to={L("salade").to}>
                <path
                  d="M52 228 q14 -20 28 0 t28 0 t28 0 t28 0 t28 0 t28 0 t28 0 t28 0 t28 0 t28 0 t28 0 v14 H52z"
                  fill="#3fae3a"
                />
                <path d="M70 230 q10 -10 20 0 t20 0 t20 0 t20 0 t20 0" stroke="#7bd96b" strokeWidth="3" fill="none" opacity=".8" />
              </BurgerLayer>
              <BurgerLayer progress={progress} from={L("dessus").from} to={L("dessus").to}>
                <path d="M60 218 C60 128 128 82 210 82 S360 128 360 218 Z" fill="url(#ffBun)" />
                <path d="M96 150 C120 112 160 98 200 96" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity=".22" fill="none" />
                {[
                  [150, 132, -20],
                  [210, 118, 10],
                  [262, 136, 25],
                  [182, 164, 5],
                  [240, 170, -15],
                  [124, 176, 30],
                  [296, 176, -25],
                ].map(([x, y, r], i) => (
                  <ellipse key={i} cx={x} cy={y} rx="9" ry="4.5" fill="#fff1c8" transform={`rotate(${r} ${x} ${y})`} />
                ))}
              </BurgerLayer>
            </g>

            {/* frites */}
            <motion.g style={{ y: friesY, opacity: friesO }}>
              {fries.map((f) => (
                <Fry key={f.k} progress={progress} {...f} />
              ))}
              <path d="M262 240 H352 L343 299 H271 Z" fill="#e11d2a" />
              <path d="M262 240 H352 L350 252 H264 Z" fill="#ff3b47" />
              <path d="M286 262 q9 -9 18 0 t18 0 v10 H286 Z" fill="#ffc21a" />
            </motion.g>

            {/* soda */}
            <motion.g style={{ y: cupY, opacity: cupO, rotate: cupR, transformOrigin: "416px 298px" }}>
              <path d="M419 150 L446 92" stroke="#fff" strokeWidth="7" strokeLinecap="round" />
              <path d="M419 150 L446 92" stroke="#e11d2a" strokeWidth="7" strokeLinecap="round" strokeDasharray="7 7" />
              <path d="M378 168 H454 L445 298 H387 Z" fill="#ffffff" fillOpacity=".16" stroke="#fff" strokeOpacity=".55" strokeWidth="2" />
              <path d="M381 196 H451 L445 298 H387 Z" fill="url(#ffCola)" />
              <path d="M383 226 H449 L447 248 H385 Z" fill="#e11d2a" />
              {[[398, 204, 12], [424, 210, -10], [410, 222, 20]].map(([x, y, r], i) => (
                <rect key={i} x={x} y={y} width="16" height="16" rx="3" fill="#fff" opacity=".3" transform={`rotate(${r} ${x + 8} ${y + 8})`} />
              ))}
              <rect x="372" y="160" width="88" height="11" rx="5.5" fill="#e11d2a" />
              <path d="M380 160 C380 138 452 138 452 160 Z" fill="#fff" fillOpacity=".3" />
            </motion.g>

            {/* sauce */}
            <motion.g style={{ scale: sauceS, transformOrigin: "503px 292px" }}>
              <path d="M470 278 H536 C536 302 470 302 470 278 Z" fill="#1a1a1a" />
              <ellipse cx="503" cy="278" rx="33" ry="7" fill="#e11d2a" />
              <ellipse cx="495" cy="276" rx="10" ry="2.4" fill="#ff6a73" opacity=".8" />
            </motion.g>

            {/* vapeur */}
            <motion.g style={{ opacity: steamO }} fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="4" strokeLinecap="round">
              {[70, 118, 166].map((x, i) => (
                <motion.path
                  key={x}
                  d={`M${x} 92 q10 -14 0 -28 q-10 -14 0 -28`}
                  animate={reduced ? undefined : { y: [0, -16, 0], opacity: [0.2, 0.8, 0.2] }}
                  transition={{ duration: 2.6, repeat: Infinity, delay: i * 0.4, ease: "easeInOut" }}
                />
              ))}
            </motion.g>

            {/* tampon */}
            <motion.g style={{ scale: stampS, rotate: stampR, transformOrigin: "492px 64px" }}>
              <circle cx="492" cy="64" r="46" fill="#ffc21a" />
              <circle cx="492" cy="64" r="39" fill="none" stroke="#141414" strokeWidth="2" strokeDasharray="4 5" />
              <text x="492" y="72" textAnchor="middle" fontWeight="800" fontSize="22" fill="#141414" fontFamily="Poppins, sans-serif">
                PRÊT !
              </text>
            </motion.g>
          </svg>
        </motion.div>
      </div>
    </section>
  );
}

/* ---------- Hero : diaporama de photos ---------- */

export type Pt = { x: number; y: number };
export type WallPhoto = { src?: string | null; fallback?: string; alt: string };

const HERO_SLIDES = [
  { src: `${IMG}/hero.webp`, pos: "62% 40%" },
  { src: `${IMG}/gros-plan.webp`, pos: "50% 42%" },
  { src: `${IMG}/table.webp`, pos: "66% 30%" },
] as const;
const SLIDE_MS = 6000;

function useHeroSlides(reduced: boolean) {
  const [i, setI] = useState(0);
  const [prev, setPrev] = useState<number | null>(null);
  const cur = useRef(0);
  const go = (n: number) => {
    if (n === cur.current) return;
    setPrev(cur.current);
    cur.current = n;
    setI(n);
  };
  useEffect(() => {
    HERO_SLIDES.forEach((s) => {
      const im = new Image();
      im.src = s.src;
    });
  }, []);
  useEffect(() => {
    if (reduced) return;
    const t = setTimeout(() => go((cur.current + 1) % HERO_SLIDES.length), SLIDE_MS);
    return () => clearTimeout(t);
  }, [i, reduced]);
  return { i, prev, go };
}

function HeroSlides({ i, prev }: { i: number; prev: number | null }) {
  const cur = HERO_SLIDES[i];
  return (
    <div className="ff-slides">
      {prev !== null && (
        <img
          key={`p${prev}`}
          className="ff-slide"
          src={mu(HERO_SLIDES[prev].src)}
          style={{ objectPosition: ps(HERO_SLIDES[prev].src, HERO_SLIDES[prev].pos), transform: "scale(1.07)" }}
          alt=""
        />
      )}
      <motion.img
        key={`c${i}`}
        className="ff-slide"
        src={mu(cur.src)}
        alt=""
        decoding="async"
        style={{ objectPosition: ps(cur.src, cur.pos) }}
        initial={prev === null ? { clipPath: "inset(0 0 0 0%)", scale: 1 } : { clipPath: "inset(0 0 0 100%)", scale: 1 }}
        animate={{ clipPath: "inset(0 0 0 0%)", scale: 1.07 }}
        transition={{
          clipPath: { duration: 1.1, ease: [0.76, 0, 0.24, 1] },
          scale: { duration: SLIDE_MS / 1000 + 1.1, ease: "linear" },
        }}
      />
    </div>
  );
}

/* ---------- Galerie : mur de photos en parallaxe ---------- */

export function PhotoWall({
  photos,
  videos,
  reduced,
  hideHead,
  onPick,
}: {
  photos: WallPhoto[];
  videos: { id: string; image_url: string }[];
  reduced: boolean;
  hideHead?: boolean;
  onPick?: (i: number) => void;
}) {
  const ref = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const k = reduced ? 0 : 1;
  const y0 = useTransform(scrollYProgress, [0, 1], [70 * k, -70 * k]);
  const y1 = useTransform(scrollYProgress, [0, 1], [-30 * k, 90 * k]);
  const y2 = useTransform(scrollYProgress, [0, 1], [90 * k, -40 * k]);
  const ys = [y0, y1, y2];
  const ratios = ["4 / 5", "1 / 1", "3 / 4"];

  return (
    <section id="galerie" ref={ref} className="ff-section ff-wall">
      {!hideHead && (
        <>
          <Tag icon={<Heart size={14} />}>Galerie</Tag>
          <h2 className="ff-h2">
            <Line>Ça donne faim,&nbsp;</Line>
            <Line delay={0.1}>
              <em className="ff-yellow">rien qu'à les voir</em>
            </Line>
          </h2>
        </>
      )}
      <div className="ff-wall-grid">
        {[0, 1, 2].map((c) => (
          <motion.div key={c} className="ff-wall-col" style={{ y: ys[c] }}>
            {photos
              .map((ph, gi) => ({ ph, gi }))
              .filter((_, n) => n % 3 === c)
              .map(({ ph, gi }, n) => (
                <motion.div
                  key={`${c}-${n}`}
                  onClick={onPick ? () => onPick(gi) : undefined}
                  initial="hide"
                  whileInView="show"
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ delay: n * 0.08 }}
                >
                  <motion.figure
                    className="ff-wall-fig"
                    style={{ aspectRatio: ratios[(c + n) % 3] }}
                    variants={{
                      hide: reduced ? { clipPath: "inset(0% 0 0 0)" } : { clipPath: "inset(100% 0 0 0)" },
                      show: { clipPath: "inset(0% 0 0 0)", transition: { duration: 1, ease: [0.76, 0, 0.24, 1], delay: n * 0.08 } },
                    }}
                  >
                    <FoodPic path={ph.src} alt={ph.alt} fallback={ph.fallback} />
                  </motion.figure>
                </motion.div>
              ))}
          </motion.div>
        ))}
      </div>
      {videos.length > 0 && (
        <div className="ff-wall-videos">
          {videos.slice(0, 4).map((v) => (
            <StorageVideo key={v.id} path={v.image_url} className="ff-video" />
          ))}
        </div>
      )}
      {!hideHead && (
        <div className="ff-more">
          <a className="ff-btn ff-btn-line" href={buildViewHref("galerie")}>
            Voir toute la galerie <ArrowRight size={16} />
          </a>
        </div>
      )}
    </section>
  );
}

/* ---------- Page plat plein écran ---------- */

const rise = {
  hide: { opacity: 0, y: 34 },
  show: { opacity: 1, y: 0, transition: { duration: 0.75, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] } },
};

function DishPage({
  open,
  menu,
  restaurant,
  whatsapp,
  onClose,
  onSwitch,
  onReserve,
}: {
  open: { dish: PublicMenuItem; pt: Pt };
  menu: PublicMenuItem[];
  restaurant: TemplateProps["restaurant"];
  whatsapp: string;
  onClose: () => void;
  onSwitch: (d: PublicMenuItem) => void;
  onReserve: () => void;
}) {
  const { dish, pt } = open;
  const cart = useCart();
  const reduced = useReducedMotion();
  const [qty, setQty] = useState(1);
  const box = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setQty(1);
    box.current?.scrollTo({ top: 0, behavior: "smooth" });
  }, [dish.id]);
  useEffect(() => {
    const on = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [onClose]);

  const total = dish.price * qty;
  const delivery = restaurant.offers_delivery === true;
  const related = useMemo(() => {
    const same = menu.filter((m) => m.id !== dish.id && m.category === dish.category);
    const rest = menu.filter((m) => m.id !== dish.id && m.category !== dish.category);
    return [...same, ...rest].slice(0, 4);
  }, [menu, dish]);
  const waHref = whatsapp
    ? `https://wa.me/${whatsapp}?text=${encodeURIComponent(
        `Bonjour ${restaurant.name}, je souhaite commander : ${qty} x ${dish.name} (${fcfa(total)}).`,
      )}`
    : null;

  const facts: { i: ReactNode; a: string; b: string }[] = [
    { i: <TagIcon size={18} />, a: "Catégorie", b: dish.category },
    { i: <Truck size={18} />, a: "Service", b: delivery ? "Sur place ou livraison" : "Sur place" },
  ];
  if (restaurant.hours) facts.push({ i: <Clock size={18} />, a: "Horaires", b: restaurant.hours });

  const addToCart = () => {
    if (!cart) return;
    onClose();
    for (let n = 0; n < qty; n++) cart.addItem(dish.id);
  };

  return (
    <motion.div
      className="ff-dish"
      role="dialog"
      aria-modal="true"
      aria-label={dish.name}
      data-lenis-prevent
      initial={{ clipPath: `circle(0px at ${pt.x}px ${pt.y}px)` }}
      animate={{ clipPath: `circle(160% at ${pt.x}px ${pt.y}px)` }}
      exit={{ clipPath: `circle(0px at ${pt.x}px ${pt.y}px)` }}
      transition={{ duration: reduced ? 0.01 : 0.75, ease: [0.76, 0, 0.24, 1] }}
    >
      <div className="ff-dish-scroll" ref={box}>
        <button className="ff-dish-close" onClick={onClose}>
          <X size={18} /> Retour à la carte
        </button>

        <div className="ff-dish-grid">
          <motion.div
            key={`m-${dish.id}`}
            className="ff-dish-media"
            initial={reduced ? false : { opacity: 0, scale: 0.92, y: 40 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="ff-dish-pic">
              <motion.div
                style={{ width: "100%", height: "100%" }}
                animate={reduced ? undefined : { scale: [1, 1.07] }}
                transition={{ duration: 12, repeat: Infinity, repeatType: "reverse", ease: "easeInOut" }}
              >
                <FoodPic path={dish.image_url} alt={dish.name} />
              </motion.div>
            </div>
            <motion.span
              className="ff-dish-tag"
              initial={reduced ? false : { scale: 0, rotate: -40 }}
              animate={{ scale: 1, rotate: 8 }}
              transition={{ delay: 0.8, type: "spring", stiffness: 260, damping: 14 }}
            >
              {fcfa(dish.price)}
            </motion.span>
            <Slashes className="ff-slashes ff-dish-slashes" />
          </motion.div>

          <motion.div
            key={`i-${dish.id}`}
            className="ff-dish-info"
            initial="hide"
            animate="show"
            variants={{ show: { transition: { staggerChildren: 0.07, delayChildren: 0.4 } } }}
          >
            <motion.span variants={rise} className="ff-tag">
              {dish.category}
            </motion.span>
            <h1 className="ff-dish-title">
              <Line delay={0.45}>{dish.name}</Line>
            </h1>
            <motion.p variants={rise} className="ff-dish-desc">
              {dish.description?.trim() || "Préparé à la commande et servi chaud, comme on l'aime."}
            </motion.p>

            <motion.ul variants={rise} className="ff-facts">
              {facts.map((f) => (
                <li key={f.a} className="ff-fact">
                  {f.i}
                  <small>{f.a}</small>
                  <b>{f.b}</b>
                </li>
              ))}
            </motion.ul>

            <motion.div variants={rise} className="ff-qty-row">
              <div className="ff-qty">
                <button aria-label="Moins" onClick={() => setQty((q) => Math.max(1, q - 1))}>
                  −
                </button>
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.b
                    key={qty}
                    initial={{ y: 14, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: -14, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    {qty}
                  </motion.b>
                </AnimatePresence>
                <button aria-label="Plus" onClick={() => setQty((q) => Math.min(50, q + 1))}>
                  +
                </button>
              </div>
              <span className="ff-total">{fcfa(total)}</span>
            </motion.div>

            <motion.div variants={rise} className="ff-how">
              <h2>Comment commander</h2>
              {cart && (
                <Magnetic strength={0.12}>
                  <button className="ff-btn ff-btn-red ff-btn-lg ff-dish-cta" onClick={addToCart}>
                    <ShoppingBag size={18} /> Ajouter au panier · {fcfa(total)}
                  </button>
                </Magnetic>
              )}
              <div className="ff-how-grid">
                {waHref && (
                  <a className="ff-how-card" href={waHref} target="_blank" rel="noopener noreferrer">
                    <MessageCircle size={20} />
                    <b>WhatsApp</b>
                    <small>Envoyer ma commande</small>
                  </a>
                )}
                {restaurant.phone && (
                  <a className="ff-how-card" href={`tel:${restaurant.phone}`}>
                    <Phone size={20} />
                    <b>Appeler</b>
                    <small>{restaurant.phone}</small>
                  </a>
                )}
                <button className="ff-how-card" onClick={onReserve}>
                  <CalendarDays size={20} />
                  <b>Réserver</b>
                  <small>Une table pour déguster</small>
                </button>
              </div>
              {cart && (
                <p className="ff-how-note">
                  Dans votre panier, choisissez {delivery ? "sur place ou livraison" : "votre table"} et validez la commande.
                </p>
              )}
            </motion.div>
          </motion.div>
        </div>

        {related.length > 0 && (
          <div className="ff-rel">
            <h2>Vous aimerez aussi</h2>
            <div className="ff-rel-grid">
              {related.map((r, n) => (
                <motion.button
                  key={r.id}
                  className="ff-rel-card"
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: n * 0.07, duration: 0.6 }}
                  whileHover={{ y: -4 }}
                  onClick={() => onSwitch(r)}
                >
                  <span className="pic">
                    <FoodPic path={r.image_url} alt={r.name} />
                  </span>
                  <b>{r.name}</b>
                  <small>{fcfa(r.price)}</small>
                </motion.button>
              ))}
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}

/* ---------- Carte : carrousel ---------- */

export function DishCard({
  d,
  i,
  onOpen,
  onAdd,
  popped,
  canAdd = true,
}: {
  d: PublicMenuItem;
  i: number;
  onOpen: (d: PublicMenuItem, pt: Pt) => void;
  onAdd: (d: PublicMenuItem) => void;
  popped: boolean;
  canAdd?: boolean;
}) {
  return (
    <motion.article
      layout
      className="ff-card-wrap"
      initial={{ opacity: 0, y: 40, scale: 0.94 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1], delay: Math.min(i, 5) * 0.06 }}
    >
      <TiltCard className="ff-card" max={5}>
        <button className="ff-card-media" onClick={(e) => onOpen(d, { x: e.clientX, y: e.clientY })} aria-label={`Voir ${d.name}`}>
          <FoodPic path={d.image_url} alt={d.name} />
        </button>
        <div className="ff-card-body">
          <h3>
            <button className="ff-card-title" onClick={(e) => onOpen(d, { x: e.clientX, y: e.clientY })}>
              {d.name}
            </button>
          </h3>
          {d.description && <p>{d.description}</p>}
          <div className="ff-card-foot">
            <strong>{fcfa(d.price)}</strong>
            {canAdd && (
            <motion.button
              className="ff-plus"
              aria-label={`Ajouter ${d.name}`}
              whileTap={{ scale: 0.82, rotate: 90 }}
              whileHover={{ scale: 1.1 }}
              onClick={() => onAdd(d)}
            >
              <Plus size={20} strokeWidth={3} />
              <AnimatePresence>
                {popped && (
                  <motion.span
                    className="ff-pop"
                    initial={{ opacity: 1, y: 0, scale: 0.8 }}
                    animate={{ opacity: 0, y: -44, scale: 1.2 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                  >
                    +1
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>
            )}
          </div>
        </div>
      </TiltCard>
    </motion.article>
  );
}

export function MenuSection({
  menu,
  onOpen,
  onAdd,
  poppedId,
  canAdd,
}: {
  menu: PublicMenuItem[];
  onOpen: (d: PublicMenuItem, pt: Pt) => void;
  onAdd: (d: PublicMenuItem) => void;
  poppedId: string | null;
  canAdd: boolean;
}) {
  const groups = useMemo(() => groupByCategory(menu.filter((m) => m.available)), [menu]);
  const [active, setActive] = useState("Tous");
  const [all, setAll] = useState(false);
  const rail = useRef<HTMLDivElement | null>(null);
  const rows = useMemo(() => {
    const flat = menu.filter((m) => m.available);
    return active === "Tous" ? flat : flat.filter((m) => m.category === active);
  }, [menu, active]);
  const names = ["Tous", ...groups.map(([n]) => n)];

  const slide = (dir: 1 | -1) => {
    const el = rail.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(260, el.clientWidth * 0.8), behavior: "smooth" });
  };

  return (
    <section id="menu" className="ff-section ff-menu">
      <div className="ff-menu-head">
        <div>
          <Tag icon={<UtensilsCrossed size={14} />}>Notre menu</Tag>
          <h2 className="ff-h2 ff-h2-menu">
            <Line>Découvrez notre&nbsp;</Line>
            <span className="ff-hl">
              <Line delay={0.12}>
                <em>carte</em>
              </Line>
              <Swoosh color="var(--ff-yellow)" delay={0.5} />
            </span>
          </h2>
        </div>
        <Magnetic strength={0.2}>
          <a className="ff-btn ff-btn-line" href={buildViewHref("menu")}>
            Voir tout le menu <ArrowRight size={16} />
          </a>
        </Magnetic>
      </div>

      <div className="ff-pills" role="tablist">
        {names.map((n) => (
          <button
            key={n}
            role="tab"
            aria-selected={active === n}
            className={active === n ? "on" : ""}
            onClick={() => setActive(n)}
          >
            {active === n && (
              <motion.span
                layoutId="ff-pill"
                className="ff-pill-bg"
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
              />
            )}
            <span>{n}</span>
          </button>
        ))}
      </div>

      <div className="ff-rail-wrap">
        {!all && (
          <>
            <button className="ff-arrow ff-arrow-l" onClick={() => slide(-1)} aria-label="Précédent">
              <ChevronLeft size={20} />
            </button>
            <button className="ff-arrow ff-arrow-r" onClick={() => slide(1)} aria-label="Suivant">
              <ChevronRight size={20} />
            </button>
          </>
        )}
        <div ref={rail} className={all ? "ff-rail ff-rail-grid" : "ff-rail"}>
          <AnimatePresence mode="popLayout" initial={false}>
            {rows.map((d, i) => (
              <DishCard key={d.id} d={d} i={i} onOpen={onOpen} onAdd={onAdd} popped={poppedId === d.id} canAdd={canAdd} />
            ))}
          </AnimatePresence>
        </div>
      </div>
      {!rows.length && <p className="ff-empty">Le menu arrive très bientôt.</p>}
    </section>
  );
}

/* ============================================================
   Pages séparées (vue = ?view=...) + localisation + commande
   ============================================================ */

export const VIEW_KEYS = ["accueil", "menu", "experience", "galerie", "avis", "localisation", "reservation"] as const;
export type ViewKey = (typeof VIEW_KEYS)[number];
const NAV_LINKS: { k: ViewKey; label: string }[] = [
  { k: "accueil", label: "Accueil" },
  { k: "menu", label: "Menu" },
  { k: "experience", label: "Notre histoire" },
  { k: "galerie", label: "Galerie" },
  { k: "avis", label: "Avis" },
  { k: "localisation", label: "Localisation" },
];
export const viewHref = (k: ViewKey) => buildViewHref(k);

export function PageHero({
  crumb,
  eyebrow,
  icon,
  title,
  em,
  sub,
  photo,
}: {
  crumb: string;
  eyebrow: string;
  icon: ReactNode;
  title: string;
  em: string;
  sub?: string;
  photo: string;
}) {
  const src = useSkin().pagePhoto(photo);
  return (
    <section className="ff-phero">
      <div className="ff-phero-bg" aria-hidden>
        {src ? (
          <motion.img
            src={mu(src)}
            alt=""
            initial={{ scale: 1.22 }}
            animate={{ scale: 1.04 }}
            transition={{ duration: 2.6, ease: [0.16, 1, 0.3, 1] }}
          />
        ) : (
          <div className="ff-phero-fx" />
        )}
        <div className="ff-phero-shade" />
      </div>
      <div className="ff-phero-in">
        <motion.nav
          className="ff-crumb"
          aria-label="Fil d'Ariane"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <a href={viewHref("accueil")}>Accueil</a>
          <ChevronRight size={14} />
          <span>{crumb}</span>
        </motion.nav>
        <Tag icon={icon}>{eyebrow}</Tag>
        <h1 className="ff-h1 ff-phero-h">
          <Line delay={0.55}>{title}</Line>
          <span className="ff-hl ff-hl-big">
            <Line delay={0.67} className="ff-yellow">
              {em}
            </Line>
            <Swoosh color="var(--ff-red)" delay={1.3} />
          </span>
        </h1>
        {sub && (
          <Appear delay={1} y={16}>
            <p className="ff-lead ff-clamp">{sub}</p>
          </Appear>
        )}
      </div>
    </section>
  );
}

/* ---------- Page Menu ---------- */

function OnlinePayChip({ restaurant }: { restaurant: TemplateProps["restaurant"] }) {
  if ((restaurant as { online_payments_enabled?: boolean }).online_payments_enabled !== true) return null;
  return (
    <p className="ff-onpay-chip">
      <CreditCard size={18} />
      <span>
        <b>Payez en ligne</b> depuis votre téléphone : Orange Money, Moov, Wave ou carte.
      </span>
    </p>
  );
}

function MenuPage({
  menu,
  onOpen,
  onAdd,
  poppedId,
  canAdd,
  restaurant,
}: {
  restaurant: TemplateProps["restaurant"];
  menu: PublicMenuItem[];
  onOpen: (d: PublicMenuItem, pt: Pt) => void;
  onAdd: (d: PublicMenuItem) => void;
  poppedId: string | null;
  canAdd: boolean;
}) {
  const skin = useSkin();
  const all = useMemo(() => menu.filter((m) => m.available), [menu]);
  const cats = useMemo(() => Array.from(new Set(all.map((m) => m.category))), [all]);
  const [cat, setCat] = useState("Tous");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<"carte" | "asc" | "desc">("carte");

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    let r = all.filter(
      (m) =>
        (cat === "Tous" || m.category === cat) &&
        (!needle || m.name.toLowerCase().includes(needle) || (m.description ?? "").toLowerCase().includes(needle)),
    );
    if (sort === "asc") r = [...r].sort((a, b) => a.price - b.price);
    if (sort === "desc") r = [...r].sort((a, b) => b.price - a.price);
    return r;
  }, [all, cat, q, sort]);

  const grouped = cat === "Tous" && !q.trim() && sort === "carte";

  return (
    <>
      <PageHero
        crumb="Menu"
        eyebrow="La carte"
        icon={<UtensilsCrossed size={14} />}
        title="Toute notre"
        em="carte"
        sub={skin.menuSub(all.length)}
        photo={`${IMG}/plat.webp`}
      />
      <section className="ff-section ff-mpage">
        {canAdd && <OnlinePayChip restaurant={restaurant} />}
        <div className="ff-toolbar">
          <label className="ff-search">
            <Search size={18} />
            <input value={q} onChange={(e) => setQ(e.target.value.slice(0, 60))} placeholder={skin.searchHint} />
            {q && (
              <button type="button" aria-label="Effacer" onClick={() => setQ("")}>
                <X size={16} />
              </button>
            )}
          </label>
          <select className="ff-sort" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label="Trier">
            <option value="carte">Ordre de la carte</option>
            <option value="asc">Prix croissant</option>
            <option value="desc">Prix décroissant</option>
          </select>
        </div>
        <div className="ff-pills ff-pills-sticky" role="tablist">
          {["Tous", ...cats].map((n) => (
            <button key={n} role="tab" aria-selected={cat === n} className={cat === n ? "on" : ""} onClick={() => setCat(n)}>
              {cat === n && (
                <motion.span layoutId="ff-pill-page" className="ff-pill-bg" transition={{ type: "spring", stiffness: 420, damping: 34 }} />
              )}
              <span>
                {n}
                <small>{n === "Tous" ? all.length : all.filter((m) => m.category === n).length}</small>
              </span>
            </button>
          ))}
        </div>

        {grouped ? (
          cats.map((c) => (
            <div key={c} className="ff-cat-block">
              <motion.h2
                className="ff-cat-title"
                initial={{ opacity: 0, x: -30 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              >
                {c}
                <i />
              </motion.h2>
              <div className="ff-grid">
                {all
                  .filter((m) => m.category === c)
                  .map((d, i) => (
                    <DishCard key={d.id} d={d} i={i} onOpen={onOpen} onAdd={onAdd} popped={poppedId === d.id} canAdd={canAdd} />
                  ))}
              </div>
            </div>
          ))
        ) : (
          <div className="ff-grid">
            <AnimatePresence mode="popLayout" initial={false}>
              {rows.map((d, i) => (
                <DishCard key={d.id} d={d} i={i} onOpen={onOpen} onAdd={onAdd} popped={poppedId === d.id} canAdd={canAdd} />
              ))}
            </AnimatePresence>
          </div>
        )}
        {!rows.length && (
          <div className="ff-empty-box">
            <Sandwich size={40} />
            <p>Aucun plat ne correspond à « {q} ».</p>
            <button className="ff-btn ff-btn-line" onClick={() => { setQ(""); setCat("Tous"); }}>
              Tout afficher
            </button>
          </div>
        )}
      </section>
    </>
  );
}

/* ---------- Page Notre histoire ---------- */

function StoryPage({
  restaurant,
  about,
  stats,
  reduced,
  onMenu,
}: {
  restaurant: TemplateProps["restaurant"];
  about: string;
  stats: { n: number; label: string; dec?: number; suffix?: string }[];
  reduced: boolean;
  onMenu: () => void;
}) {
  const values = [
    { i: <ChefHat size={30} strokeWidth={1.6} />, a: "Qualité avant tout", b: "Des produits choisis avec soin et une cuisine faite à la commande." },
    { i: <Smile size={30} strokeWidth={1.6} />, a: "Un service rapide", b: "Votre repas arrive vite, sans jamais sacrifier l'accueil." },
    { i: <Star size={30} strokeWidth={1.6} />, a: "Un goût inoubliable", b: "Des recettes généreuses qui donnent envie de revenir." },
  ];
  return (
    <>
      <PageHero
        crumb="Notre histoire"
        eyebrow="Notre histoire"
        icon={<Smile size={14} />}
        title="Une expérience"
        em="unique"
        sub={`${restaurant.name} · ${restaurant.city}`}
        photo={`${IMG}/table.webp`}
      />
      <section className="ff-section ff-story">
        <div className="ff-story-grid">
          <div className="ff-photos ff-photos-story">
            <Slashes className="ff-slashes ff-slashes-a" />
            <motion.figure
              className="ff-polaroid ff-p1"
              initial={reduced ? false : { opacity: 0, x: -80, rotate: -14 }}
              whileInView={{ opacity: 1, x: 0, rotate: -4 }}
              whileHover={{ rotate: 0, scale: 1.03 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
            >
              <FoodPic path={null} alt="La salle" fallback={`${IMG}/salle.webp`} />
            </motion.figure>
            <motion.figure
              className="ff-polaroid ff-p2"
              initial={reduced ? false : { opacity: 0, x: 80, y: 40, rotate: 16 }}
              whileInView={{ opacity: 1, x: 0, y: 0, rotate: 5 }}
              whileHover={{ rotate: 0, scale: 1.05 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 1, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
            >
              <FoodPic path={null} alt="Notre cuisine" fallback={`${IMG}/chef.webp`} />
            </motion.figure>
          </div>
          <div>
            <h2 className="ff-h2">
              <Line>Bien plus qu'un repas,&nbsp;</Line>
              <Line delay={0.1}>
                <em className="ff-yellow">une ambiance</em>
              </Line>
            </h2>
            <Appear delay={0.15} y={20}>
              <p className="ff-p ff-story-p">{about}</p>
            </Appear>
            <Appear delay={0.3} y={20}>
              <a className="ff-btn ff-btn-red" href={viewHref("menu")}>
                Voir la carte <ArrowRight size={16} />
              </a>
            </Appear>
          </div>
        </div>

        <ul className="ff-stats">
          {stats.map((s) => (
            <motion.li
              key={s.label}
              initial={reduced ? false : { opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            >
              <b>
                <CountUp to={s.n} decimals={s.dec ?? 0} />
                {s.suffix}
              </b>
              <span>{s.label}</span>
            </motion.li>
          ))}
        </ul>

        <ul className="ff-values">
          {values.map((v, k) => (
            <motion.li
              key={v.a}
              initial={reduced ? false : { opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              whileHover={{ y: -6 }}
              viewport={{ once: true }}
              transition={{ delay: k * 0.1, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            >
              <span className="ff-feat-ic">{v.i}</span>
              <h3>{v.a}</h3>
              <p>{v.b}</p>
            </motion.li>
          ))}
        </ul>
      </section>
      <TrayBuilder reduced={reduced} onMenu={onMenu} />
      <section className="ff-band">
        <AmbianceVideo className="ff-band-v" />
        <h2 className="ff-h2">
          <Line>Prêt à craquer ?</Line>
        </h2>
        <OnlinePayChip restaurant={restaurant} />
        <div className="ff-band-cta">
          <a className="ff-btn ff-btn-yellow ff-btn-lg" href={viewHref("menu")}>
            Commander <ArrowRight size={18} />
          </a>
          <a className="ff-btn ff-btn-line ff-btn-lg" href={viewHref("reservation")}>
            Réserver une table
          </a>
        </div>
      </section>
    </>
  );
}

/* ---------- Page Galerie + visionneuse ---------- */

function Lightbox({
  photos,
  index,
  onIndex,
  onClose,
}: {
  photos: WallPhoto[];
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
}) {
  const n = photos.length;
  const prev = () => onIndex((index - 1 + n) % n);
  const next = () => onIndex((index + 1) % n);
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") prev();
      if (e.key === "ArrowRight") next();
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  });
  const ph = photos[index];
  return (
    <motion.div className="ff-lightbox" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} role="dialog" aria-modal="true" aria-label="Photo en grand">
      <button className="ff-vclose" aria-label="Fermer" onClick={onClose}>
        <X size={22} />
      </button>
      <button className="ff-lb-arrow ff-lb-l" aria-label="Photo précédente" onClick={(e) => { e.stopPropagation(); prev(); }}>
        <ChevronLeft size={26} />
      </button>
      <button className="ff-lb-arrow ff-lb-r" aria-label="Photo suivante" onClick={(e) => { e.stopPropagation(); next(); }}>
        <ChevronRight size={26} />
      </button>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={index}
          className="ff-lb-pic"
          initial={{ opacity: 0, scale: 0.92, x: 40 }}
          animate={{ opacity: 1, scale: 1, x: 0 }}
          exit={{ opacity: 0, scale: 0.95, x: -40 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.4}
          onDragEnd={(_, info) => {
            if (info.offset.x < -80) next();
            else if (info.offset.x > 80) prev();
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <FoodPic path={ph.src} alt={ph.alt} fallback={ph.fallback} />
        </motion.div>
      </AnimatePresence>
      <span className="ff-lb-count">
        {index + 1} / {n}
      </span>
    </motion.div>
  );
}

function GalleryPage({
  photos,
  videos,
  reduced,
}: {
  photos: WallPhoto[];
  videos: { id: string; image_url: string }[];
  reduced: boolean;
}) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <>
      <PageHero
        crumb="Galerie"
        eyebrow="Galerie"
        icon={<Heart size={14} />}
        title="Ça donne faim,"
        em="rien qu'à les voir"
        sub={`${photos.length} photos${videos.length ? ` et ${videos.length} vidéo${videos.length > 1 ? "s" : ""}` : ""}.`}
        photo={`${IMG}/gros-plan.webp`}
      />
      <PhotoWall photos={photos} videos={videos} reduced={reduced} hideHead onPick={(i) => setOpen(i)} />
      <AnimatePresence>
        {open !== null && <Lightbox photos={photos} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />}
      </AnimatePresence>
    </>
  );
}

/* ---------- Page Avis ---------- */

function ReviewsPage({
  restaurant,
  reviews,
  theme,
  light,
}: {
  restaurant: TemplateProps["restaurant"];
  reviews: TemplateProps["reviews"];
  theme: Theme;
  light: boolean;
}) {
  const avg = avgRating(reviews) ?? 0;
  const dist = [5, 4, 3, 2, 1].map((s) => ({ s, n: reviews.filter((r) => Math.round(r.rating) === s).length }));
  const max = Math.max(1, ...dist.map((d) => d.n));
  return (
    <>
      <PageHero
        crumb="Avis"
        eyebrow="Avis clients"
        icon={<Star size={14} />}
        title="Ils ont goûté,"
        em="ils en parlent"
        photo={`${IMG}/mangeur.webp`}
      />
      <section className="ff-section ff-rpage">
        <div className="ff-rgrid">
          <motion.aside
            className="ff-score"
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          >
            <b className="ff-score-n">
              {reviews.length ? <CountUp to={avg} decimals={1} /> : "—"}
              <small>/5</small>
            </b>
            <div className="ff-stars ff-stars-lg" aria-hidden>
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} size={22} fill="currentColor" style={{ opacity: i < Math.round(avg) ? 1 : 0.25 }} />
              ))}
            </div>
            <p>
              {reviews.length ? `${reviews.length} avis sur ${restaurant.name}` : "Soyez le premier à donner votre avis"}
            </p>
            <ul className="ff-dist">
              {dist.map((d) => (
                <li key={d.s}>
                  <span>{d.s}</span>
                  <Star size={12} fill="currentColor" />
                  <em>
                    <motion.i
                      initial={{ scaleX: 0 }}
                      whileInView={{ scaleX: d.n / max }}
                      viewport={{ once: true }}
                      transition={{ duration: 1, delay: 0.2 + (5 - d.s) * 0.08, ease: [0.16, 1, 0.3, 1] }}
                    />
                  </em>
                  <small>{d.n}</small>
                </li>
              ))}
            </ul>
          </motion.aside>
          <div>
            <Appear>
              <ReviewList reviews={reviews} theme={{ ...theme, surface: light ? "#fff" : "#1a1a1a" }} />
            </Appear>
            <Appear delay={0.1}>
              <div className="ff-glass ff-glass-gap">
                <ReviewForm restaurantId={restaurant.id} theme={theme} />
              </div>
            </Appear>
          </div>
        </div>
      </section>
    </>
  );
}

/* ---------- Localisation ---------- */

export function LocationBlock({
  restaurant,
  waHref,
  full,
}: {
  restaurant: TemplateProps["restaurant"];
  waHref: string | null;
  full?: boolean;
}) {
  const skin = useSkin();
  const [copied, setCopied] = useState(false);
  const hasCity = !!restaurant.address && !!restaurant.city && restaurant.address.toLowerCase().includes(restaurant.city.toLowerCase());
  const address = [restaurant.address, hasCity ? "" : restaurant.city, "Burkina Faso"].filter(Boolean).join(", ");
  const q = encodeURIComponent(address);
  const mapSrc = `https://www.google.com/maps?q=${q}&z=16&output=embed`;
  const dir = `https://www.google.com/maps/dir/?api=1&destination=${q}`;
  const view = `https://www.google.com/maps/search/?api=1&query=${q}`;
  const delivery = restaurant.offers_delivery === true;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* presse-papiers indisponible */
    }
  };

  const cards: { i: ReactNode; a: string; b: ReactNode }[] = [
    {
      i: <MapPin size={22} />,
      a: "Adresse",
      b: (
        <>
          <span>{address}</span>
          <button className="ff-copy" onClick={copy}>
            {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? "Copié" : "Copier"}
          </button>
        </>
      ),
    },
  ];
  if (restaurant.hours) cards.push({ i: <Clock size={22} />, a: "Horaires", b: <span>{restaurant.hours}</span> });
  if (restaurant.phone)
    cards.push({
      i: <Phone size={22} />,
      a: "Téléphone",
      b: <a href={`tel:${restaurant.phone}`}>{restaurant.phone}</a>,
    });
  if (delivery)
    cards.push({ i: <Truck size={22} />, a: "Livraison", b: <span>Nous livrons autour de {restaurant.city}.</span> });

  return (
    <section id="localisation" className={`ff-section ff-loc${full ? " ff-loc-full" : ""}`}>
      {!full && (
        <>
          <Tag icon={<MapPin size={14} />}>Où nous trouver</Tag>
          <h2 className="ff-h2">
            <Line>Venez nous&nbsp;</Line>
            <span className="ff-hl">
              <Line delay={0.12}>
                <em className="ff-yellow">rendre visite</em>
              </Line>
              <Swoosh color="var(--ff-red)" delay={0.6} />
            </span>
          </h2>
        </>
      )}
      <div className="ff-loc-grid">
        <motion.div
          className="ff-map"
          initial={{ opacity: 0, scale: 0.94, y: 40 }}
          whileInView={{ opacity: 1, scale: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="ff-radar" aria-hidden>
            <i />
            <i />
            <i />
            <MapPin size={34} />
          </div>
          <iframe title={`Carte : ${restaurant.name}`} src={mapSrc} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
          <motion.div
            className="ff-map-card"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.5, duration: 0.7 }}
          >
            <span className="ff-logo-mark">{skin.logo(20)}</span>
            <div>
              <b>{restaurant.name}</b>
              <small>{hasCity ? restaurant.address : [restaurant.address, restaurant.city].filter(Boolean).join(", ")}</small>
            </div>
          </motion.div>
        </motion.div>

        <div className="ff-loc-info">
          <ul className="ff-loc-cards">
            {cards.map((c, k) => (
              <motion.li
                key={c.a}
                initial={{ opacity: 0, x: 40 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ delay: k * 0.1, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              >
                <span className="ff-loc-ic">{c.i}</span>
                <div>
                  <small>{c.a}</small>
                  {c.b}
                </div>
              </motion.li>
            ))}
          </ul>
          <div className="ff-loc-cta">
            <Magnetic strength={0.15}>
              <a className="ff-btn ff-btn-red" href={dir} target="_blank" rel="noopener noreferrer">
                <Navigation size={16} /> Itinéraire
              </a>
            </Magnetic>
            <a className="ff-btn ff-btn-line" href={view} target="_blank" rel="noopener noreferrer">
              Ouvrir dans Maps
            </a>
            {waHref && (
              <a className="ff-btn ff-btn-line" href={waHref} target="_blank" rel="noopener noreferrer">
                <MessageCircle size={16} /> WhatsApp
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- Réservation (accueil + page) ---------- */

export function ResaSection({
  restaurant,
  theme,
  waHref,
}: {
  restaurant: TemplateProps["restaurant"];
  theme: Theme;
  waHref: string | null;
}) {
  const skin = useSkin();
  const resaBg = skin.pagePhoto(`${IMG}/salle.webp`);
  return (
    <section id="reservation" className="ff-resa">
      <div className="ff-resa-bg" aria-hidden>
        {resaBg ? <FoodPic path={null} alt="" fallback={resaBg} /> : <div className="ff-phero-fx" />}
        <div className="ff-resa-shade" />
      </div>
      <div className="ff-resa-in">
        <div>
          <Tag icon={<CalendarDays size={14} />}>Réservation</Tag>
          <h2 className="ff-h2">
            <Line>Réservez votre table</Line>
            <Line delay={0.1}>
              en <em className="ff-yellow">quelques clics</em>
              <b className="ff-red"> !</b>
            </Line>
          </h2>
          <Appear delay={0.15} y={20}>
            <p className="ff-p">
              Profitez d'un service rapide et d'une ambiance unique pour vos repas en famille, entre amis ou en équipe.
            </p>
          </Appear>
          {restaurant.hours && (
            <Appear delay={0.2} y={16}>
              <p className="ff-resa-hours">
                <Clock size={16} /> {restaurant.hours}
              </p>
            </Appear>
          )}
          {waHref && (
            <Appear delay={0.25} y={20}>
              <Magnetic strength={0.2}>
                <a className="ff-btn ff-btn-yellow" href={waHref} target="_blank" rel="noopener noreferrer">
                  <MessageCircle size={18} /> Réserver sur WhatsApp <ArrowRight size={16} />
                </a>
              </Magnetic>
            </Appear>
          )}
        </div>
        <Appear delay={0.1} y={40}>
          <div className="ff-glass ff-glass-form">
            <AdvancedReservationForm restaurantId={restaurant.id} restaurantName={restaurant.name} theme={theme} waLink={waHref} />
          </div>
        </Appear>
      </div>
    </section>
  );
}

function ReservationPage(props: { restaurant: TemplateProps["restaurant"]; theme: Theme; waHref: string | null }) {
  const steps = [
    { i: <CalendarDays size={24} />, a: "Choisissez", b: "la date et l'heure qui vous arrangent." },
    { i: <Smile size={24} />, a: "Précisez", b: "le nombre de personnes et vos souhaits." },
    { i: <CheckCircle2 size={24} />, a: "Envoyez", b: "votre demande, on s'occupe du reste." },
  ];
  return (
    <>
      <PageHero
        crumb="Réservation"
        eyebrow="Réservation"
        icon={<CalendarDays size={14} />}
        title="Réservez votre"
        em="table"
        photo={`${IMG}/salle.webp`}
      />
      <section className="ff-section ff-steps-sec">
        <ol className="ff-steps">
          {steps.map((s, k) => (
            <motion.li
              key={s.a}
              initial={{ opacity: 0, y: 36 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: k * 0.12, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            >
              <span className="ff-step-n">{k + 1}</span>
              <span className="ff-feat-ic">{s.i}</span>
              <b>{s.a}</b>
              <small>{s.b}</small>
            </motion.li>
          ))}
        </ol>
      </section>
      <ResaSection {...props} />
    </>
  );
}

/* ---------- Commande : panier, infos, suivi ---------- */

type OrderFlow = ReturnType<typeof useOrderFlow>;

const TRACK = ["new", "in_kitchen", "ready", "served"] as const;
const TRACK_HINT: Record<string, string> = {
  new: "Votre commande est bien arrivée en cuisine.",
  in_kitchen: "La cuisine prépare votre commande.",
  ready: "C'est prêt ! Bon appétit.",
  served: "Servie. Merci et à bientôt !",
  paid: "Payée. Merci et à bientôt !",
  cancelled: "Cette commande a été annulée.",
};

function OrderLine({
  l,
  img,
  onQty,
}: {
  l: { menu_item_id: string; name: string; price: number; qty: number };
  img: string | null;
  onQty: (q: number) => void;
}) {
  return (
    <motion.li
      layout
      className="ff-oline"
      initial={{ opacity: 0, x: -40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 60, height: 0, marginBottom: 0 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
    >
      <span className="ff-oline-pic">
        <FoodPic path={img} alt={l.name} />
      </span>
      <div className="ff-oline-info">
        <b>{l.name}</b>
        <small>{fcfa(l.price)}</small>
        <div className="ff-qty ff-qty-sm">
          <button aria-label="Moins" onClick={() => onQty(l.qty - 1)}>
            <Minus size={14} />
          </button>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.b key={l.qty} initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -10, opacity: 0 }} transition={{ duration: 0.18 }}>
              {l.qty}
            </motion.b>
          </AnimatePresence>
          <button aria-label="Plus" onClick={() => onQty(l.qty + 1)}>
            <Plus size={14} />
          </button>
        </div>
      </div>
      <div className="ff-oline-end">
        <strong>{fcfa(l.price * l.qty)}</strong>
        <button className="ff-trash" aria-label={`Retirer ${l.name}`} onClick={() => onQty(0)}>
          <Trash2 size={16} />
        </button>
      </div>
    </motion.li>
  );
}

function FastfoodOrder({
  o,
  restaurant,
  tableNumber,
  onClose,
}: {
  o: OrderFlow;
  restaurant: TemplateProps["restaurant"];
  tableNumber: string | null;
  onClose: () => void;
}) {
  const reduced = useReducedMotion();
  const [step, setStep] = useState<0 | 1>(0);
  const phase: 0 | 1 | 2 = o.done ? 2 : step;
  const imgOf = (id: string) => o.available.find((m) => m.id === id)?.image_url ?? null;
  const upsell = useMemo(() => o.available.filter((m) => !((o.items[m.id] ?? 0) > 0)).slice(0, 6), [o.available, o.items]);
  const delivery = o.canDeliver && o.mode === "livraison" && !tableNumber;
  const sur = !tableNumber && !delivery;
  const idx = TRACK.indexOf(o.orderStatus as (typeof TRACK)[number]);
  const cancelled = o.orderStatus === "cancelled";
  const now = useMemo(
    () => new Date().toLocaleString("fr-FR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }),
    [],
  );

  useEffect(() => {
    const on = (e: KeyboardEvent) => e.key === "Escape" && !o.busy && onClose();
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [o.busy, onClose]);

  const clearAll = () => {
    Object.keys(o.items).forEach((id) => o.setQty(id, 0));
    o.reset();
    setStep(0);
  };

  const steps = ["Panier", "Vos infos", "Suivi"];
  const StatusIcon = STATUS_ICONS[o.orderStatus] ?? Receipt;

  return (
    <motion.div
      className="ff-order"
      role="dialog"
      aria-modal="true"
      aria-label="Ma commande"
      data-lenis-prevent
      initial={{ y: "100%" }}
      animate={{ y: 0 }}
      exit={{ y: "100%" }}
      transition={{ duration: reduced ? 0.01 : 0.65, ease: [0.76, 0, 0.24, 1] }}
    >
      <div className="ff-order-scroll">
        <header className="ff-order-top">
          <button className="ff-dish-close ff-order-close" onClick={() => !o.busy && onClose()}>
            <X size={18} /> Fermer
          </button>
          <ol className="ff-osteps" aria-label="Étapes">
            {steps.map((s, k) => (
              <li key={s} className={k === phase ? "on" : k < phase ? "done" : ""}>
                <span>{k < phase ? <Check size={14} /> : k + 1}</span>
                {s}
              </li>
            ))}
          </ol>
        </header>

        <div className="ff-order-grid">
          <div className="ff-order-main">
            <AnimatePresence mode="wait" initial={false}>
              {phase === 0 && (
                <motion.div key="p0" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.4 }}>
                  <p className="ff-eyebrow">Étape 1</p>
                  <h2 className="ff-order-h">
                    Votre <em className="ff-yellow">plateau</em>
                  </h2>
                  {o.lines.length === 0 ? (
                    <div className="ff-empty-box">
                      <motion.span animate={reduced ? undefined : { y: [0, -10, 0], rotate: [0, -6, 6, 0] }} transition={{ duration: 3, repeat: Infinity }}>
                        <Sandwich size={56} />
                      </motion.span>
                      <p>Votre plateau est vide pour l'instant.</p>
                      <a className="ff-btn ff-btn-red" href={viewHref("menu")} onClick={onClose}>
                        Voir la carte <ArrowRight size={16} />
                      </a>
                    </div>
                  ) : (
                    <ul className="ff-olines">
                      <AnimatePresence initial={false} mode="popLayout">
                        {o.lines.map((l) => (
                          <OrderLine key={l.menu_item_id} l={l} img={imgOf(l.menu_item_id)} onQty={(q) => o.setQty(l.menu_item_id, q)} />
                        ))}
                      </AnimatePresence>
                    </ul>
                  )}
                  {upsell.length > 0 && (
                    <div className="ff-upsell">
                      <h3>{o.lines.length ? "Complétez votre plateau" : "Nos plats du moment"}</h3>
                      <div className="ff-upsell-rail">
                        {upsell.map((m) => (
                          <button key={m.id} className="ff-up" onClick={() => o.setQty(m.id, (o.items[m.id] ?? 0) + 1)}>
                            <span className="ff-up-pic">
                              <FoodPic path={m.image_url} alt={m.name} />
                            </span>
                            <b>{m.name}</b>
                            <small>{fcfa(Number(m.price))}</small>
                            <span className="ff-up-add">
                              <Plus size={16} strokeWidth={3} />
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </motion.div>
              )}

              {phase === 1 && (
                <motion.div key="p1" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ duration: 0.4 }}>
                  <p className="ff-eyebrow">Étape 2</p>
                  <h2 className="ff-order-h">
                    Comment <em className="ff-yellow">vous servir</em> ?
                  </h2>

                  {tableNumber ? (
                    <div className="ff-modecard on">
                      <UtensilsCrossed size={26} />
                      <b>À votre table</b>
                      <small>Table {tableNumber}, on vous apporte tout.</small>
                    </div>
                  ) : (
                    <div className={`ff-modes${o.canDeliver ? "" : " one"}`}>
                      <button type="button" className={`ff-modecard${o.mode === "sur_place" || !o.canDeliver ? " on" : ""}`} onClick={() => o.setMode("sur_place")}>
                        <UtensilsCrossed size={26} />
                        <b>Sur place</b>
                        <small>Servi à votre table</small>
                      </button>
                      {o.canDeliver && (
                        <button type="button" className={`ff-modecard${o.mode === "livraison" ? " on" : ""}`} onClick={() => o.setMode("livraison")}>
                          <Truck size={26} />
                          <b>Livraison</b>
                          <small>Chez vous</small>
                        </button>
                      )}
                    </div>
                  )}

                  <div className="ff-fields">
                    {sur && (
                      <label className="ff-field">
                        <span>Numéro de table *</span>
                        <input value={o.tableInput} onChange={(e) => o.setTableInput(e.target.value.slice(0, 20))} placeholder="Ex : 4, Terrasse 2" />
                      </label>
                    )}
                    <label className="ff-field">
                      <span>Votre nom</span>
                      <input value={o.customer.name} onChange={(e) => o.setCustomer({ ...o.customer, name: e.target.value.slice(0, 80) })} placeholder="Optionnel" autoComplete="name" />
                    </label>
                    <label className="ff-field">
                      <span>Téléphone *</span>
                      <input value={o.customer.phone} onChange={(e) => o.setCustomer({ ...o.customer, phone: e.target.value.slice(0, 20) })} placeholder="Pour vous joindre" inputMode="tel" autoComplete="tel" />
                    </label>
                    {delivery && (
                      <>
                        <label className="ff-field ff-field-wide">
                          <span>Adresse de livraison *</span>
                          <input value={o.customer.address} onChange={(e) => o.setCustomer({ ...o.customer, address: e.target.value.slice(0, 200) })} placeholder="Quartier, rue, repère" autoComplete="street-address" />
                        </label>
                        <button type="button" className={`ff-geo${o.geoStatus === "done" ? " on" : ""}`} onClick={o.detectLocation} disabled={o.geoStatus === "loading"}>
                          <Navigation size={16} />
                          {o.geoStatus === "loading" ? "Détection en cours…" : o.geoStatus === "done" ? "Position précise partagée" : "Partager ma position exacte (recommandé)"}
                        </button>
                      </>
                    )}
                    <label className="ff-field ff-field-wide">
                      <span>Notes pour la cuisine</span>
                      <textarea rows={2} value={o.customer.notes} onChange={(e) => o.setCustomer({ ...o.customer, notes: e.target.value.slice(0, 500) })} placeholder="Allergies, sans oignon, cuisson…" />
                    </label>
                  </div>
                </motion.div>
              )}

              {phase === 2 && (
                <motion.div key="p2" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
                  <p className="ff-eyebrow">Étape 3</p>
                  <h2 className="ff-order-h">
                    Suivi <em className="ff-yellow">en direct</em>
                  </h2>

                  <div className="ff-track-hero">
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.span
                        key={o.orderStatus}
                        className={`ff-track-ic${cancelled ? " bad" : ""}`}
                        initial={{ scale: 0, rotate: -40 }}
                        animate={{ scale: 1, rotate: 0 }}
                        exit={{ scale: 0, rotate: 40 }}
                        transition={{ type: "spring", stiffness: 260, damping: 16 }}
                      >
                        <StatusIcon size={46} strokeWidth={1.6} />
                      </motion.span>
                    </AnimatePresence>
                    <div>
                      <b>{STATUS_LABELS[o.orderStatus] ?? "Reçue"}</b>
                      <p>{TRACK_HINT[o.orderStatus] ?? ""}</p>
                    </div>
                  </div>

                  {!cancelled && (
                    <ol className="ff-track">
                      <span className="ff-track-line" aria-hidden>
                        <motion.i initial={false} animate={{ scaleX: Math.max(0, idx) / (TRACK.length - 1) }} transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }} />
                      </span>
                      {TRACK.map((s, k) => {
                        const Ic = STATUS_ICONS[s] ?? Receipt;
                        return (
                          <li key={s} className={k < idx ? "done" : k === idx ? "now" : ""}>
                            <span>
                              <Ic size={20} />
                            </span>
                            <small>{STATUS_LABELS[s]}</small>
                          </li>
                        );
                      })}
                    </ol>
                  )}

                  {o.statusHistory.length > 0 && (
                    <ul className="ff-hist">
                      {o.statusHistory.map((h, k) => (
                        <li key={k}>
                          <span>{STATUS_LABELS[h.status] ?? h.status}</span>
                          <small>{h.time.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}</small>
                        </li>
                      ))}
                    </ul>
                  )}

                  {o.onlineEnabled && !o.paidOnline && o.orderStatus !== "cancelled" && o.paymentInfo?.status !== "confirmed" && (
                    <div className="ff-onpay">
                      <b>Payez maintenant, sans attendre</b>
                      <p>Orange Money, Moov, Wave ou carte bancaire. Votre commande est validée tout de suite.</p>
                      <button className="ff-btn ff-btn-yellow ff-btn-lg" onClick={o.payOnline} disabled={o.payingOnline}>
                        <CreditCard size={18} /> {o.payingOnline ? "Redirection…" : `Payer ${fcfa(o.total)}`}
                      </button>
                    </div>
                  )}
                  {o.paidOnline && (
                    <div className="ff-pay ok">
                      <CheckCircle2 size={18} /> <b>Paiement en ligne reçu, merci !</b>
                    </div>
                  )}

                  {!o.paidOnline && o.paymentInfo && o.paymentInfo.status !== "confirmed" && (
                    <div className="ff-pay">
                      {o.paymentInfo.status === "pending" ? (
                        <>
                          <b>Paiement à effectuer</b>
                          <p>
                            Payez <strong>{Number(o.paymentInfo.amount).toLocaleString("fr-FR")} FCFA</strong> via{" "}
                            <strong>
                              {o.paymentInfo.method === "orange_money" ? "Orange Money" : o.paymentInfo.method === "moov_money" ? "Moov Money" : "Wave"}
                            </strong>
                            . Indiquez cette référence dans le libellé : <code>{o.paymentInfo.code}</code>
                          </p>
                          <button className="ff-btn ff-btn-yellow" onClick={o.claimPayment} disabled={o.claimingPayment}>
                            {o.claimingPayment ? "…" : "J'ai payé"}
                          </button>
                        </>
                      ) : (
                        <>
                          <b>En attente de validation</b>
                          <p>Le restaurant vérifie votre paiement, ça ne devrait pas tarder.</p>
                        </>
                      )}
                    </div>
                  )}
                  {o.paymentInfo?.status === "confirmed" && (
                    <div className="ff-pay ok">
                      <CheckCircle2 size={18} /> <b>Paiement confirmé</b>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <aside className="ff-ticket">
            <div className="ff-ticket-in">
              <p className="ff-ticket-brand">{restaurant.name}</p>
              <small className="ff-ticket-date">{now}{tableNumber ? ` · Table ${tableNumber}` : ""}</small>
              <ul className="ff-ticket-lines">
                {o.lines.length === 0 && <li className="mut">Aucun article</li>}
                {o.lines.map((l) => (
                  <li key={l.menu_item_id}>
                    <span>
                      {l.qty} × {l.name}
                    </span>
                    <b>{fcfa(l.price * l.qty)}</b>
                  </li>
                ))}
              </ul>
              <div className="ff-ticket-total">
                <span>Total</span>
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.strong key={o.total} initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -14, opacity: 0 }} transition={{ duration: 0.22 }}>
                    {fcfa(o.total)}
                  </motion.strong>
                </AnimatePresence>
              </div>
              {o.onlineEnabled && (
                <p className="ff-ticket-online">
                  <CreditCard size={14} /> Paiement en ligne disponible après l'envoi
                </p>
              )}
              {phase === 0 && (
                <button className="ff-btn ff-btn-red ff-btn-lg ff-ticket-cta" disabled={o.lines.length === 0} onClick={() => setStep(1)}>
                  Continuer <ArrowRight size={18} />
                </button>
              )}
              {phase === 1 && (
                <>
                  <button className="ff-btn ff-btn-red ff-btn-lg ff-ticket-cta" disabled={o.busy || o.lines.length === 0} onClick={o.submit}>
                    {o.busy ? "Envoi…" : "Envoyer à la cuisine"}
                  </button>
                  <button className="ff-ticket-back" onClick={() => setStep(0)} disabled={o.busy}>
                    <ChevronLeft size={16} /> Modifier mon plateau
                  </button>
                </>
              )}
              {phase === 2 && (
                <button className="ff-btn ff-btn-line ff-ticket-cta" onClick={clearAll}>
                  Nouvelle commande
                </button>
              )}
              <p className="ff-ticket-note">Vous paierez comme convenu avec le restaurant.</p>
            </div>
          </aside>
        </div>
      </div>
    </motion.div>
  );
}

function CartPill({
  count,
  total,
  tracking,
  status,
  onOpen,
}: {
  count: number;
  total: number;
  tracking: boolean;
  status: string;
  onOpen: () => void;
}) {
  const show = count > 0 || tracking;
  return (
    <AnimatePresence>
      {show && (
        <motion.button
          key="pill"
          className="ff-pill-cart"
          onClick={onOpen}
          initial={{ y: 80, opacity: 0, scale: 0.8 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: 80, opacity: 0, scale: 0.8 }}
          transition={{ type: "spring", stiffness: 320, damping: 24 }}
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.95 }}
        >
          {tracking ? (
            <>
              <Receipt size={18} /> Ma commande · {STATUS_LABELS[status] ?? "Reçue"}
            </>
          ) : (
            <>
              <ShoppingBag size={18} />
              <motion.b key={count} initial={{ scale: 1.6 }} animate={{ scale: 1 }} className="ff-pill-n">
                {count}
              </motion.b>
              Voir mon panier · {fcfa(total)}
            </>
          )}
        </motion.button>
      )}
    </AnimatePresence>
  );
}

/* ---------- Showreel : vidéo verticale plein de gourmandise ---------- */

function AmbianceVideo({ className }: { className?: string }) {
  const reduced = useReducedMotion();
  if (reduced) return <img className={className} src={mu(`${IMG}/ambiance.webp`)} alt="" />;
  return (
    <video className={className} src={mu(`${IMG}/ambiance.mp4`)} poster={isOverridden(`${IMG}/ambiance.mp4`) ? undefined : mu(`${IMG}/ambiance.webp`)} autoPlay muted loop playsInline preload="metadata" aria-hidden />
  );
}

function Showreel({ restaurant }: { restaurant: TemplateProps["restaurant"] }) {
  return (
    <section className="ff-reel">
      <div className="ff-reel-bg" aria-hidden>
        <AmbianceVideo className="ff-reel-bgv" />
      </div>
      <div className="ff-reel-in">
        <div className="ff-reel-copy">
          <Tag icon={<Play size={14} />}>En images</Tag>
          <h2 className="ff-h2">
            <Line>Ça se prépare,&nbsp;</Line>
            <span className="ff-hl">
              <Line delay={0.12}>
                <em className="ff-yellow">ça se savoure</em>
              </Line>
              <Swoosh color="var(--ff-red)" delay={0.6} />
            </span>
          </h2>
          <Appear delay={0.15} y={20}>
            <p className="ff-p">
              Des produits généreux, une cuisine faite à la commande et ce petit supplément de gourmandise qui fait la
              différence chez {restaurant.name}.
            </p>
          </Appear>
          <Appear delay={0.3} y={20}>
            <a className="ff-btn ff-btn-red" href={viewHref("menu")}>
              Voir la carte <ArrowRight size={16} />
            </a>
          </Appear>
        </div>
        <motion.div
          className="ff-reel-phone"
          initial={{ opacity: 0, y: 70, rotate: 6 }}
          whileInView={{ opacity: 1, y: 0, rotate: -3 }}
          whileHover={{ rotate: 0, scale: 1.02 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
        >
          <AmbianceVideo className="ff-reel-v" />
        </motion.div>
      </div>
    </section>
  );
}

/* ---------- Template ---------- */

export type Palette = Record<string, string>;

export function palette(light: boolean): Palette {
  const base: Palette = light
    ? {
        "--ff-bg": "#fffaf0",
        "--ff-bg2": "#fff0d2",
        "--ff-surface": "#ffffff",
        "--ff-text": "#1b1208",
        "--ff-muted": "#6c6253",
        "--ff-border": "rgba(27,18,8,0.14)",
        "--ff-shade": "255, 250, 240",
      }
    : {
        "--ff-bg": "#0d0d0d",
        "--ff-bg2": "#141414",
        "--ff-surface": "#1a1a1a",
        "--ff-text": "#ffffff",
        "--ff-muted": "#bdbdbd",
        "--ff-border": "rgba(255,255,255,0.13)",
        "--ff-shade": "13, 13, 13",
      };
  // Identité volontairement fixe : rouge & jaune, quelle que soit la couleur du restaurant.
  const red = "#e11d2a";
  return {
    ...base,
    "--ff-red": red,
    "--ff-red-ink": lum(red) > 160 ? "#141414" : "#ffffff",
    "--ff-yellow": light ? "#f5b400" : "#ffc21a",
  };
}

function HomeTop({
  reduced,
  slides,
  head,
  hl,
  tail,
  sub,
  about,
  videos,
  onVideo,
  reviews,
  rating,
}: {
  reduced: boolean;
  slides: ReturnType<typeof useHeroSlides>;
  head: string;
  hl: string;
  tail: string;
  sub: string;
  about: string;
  videos: { id: string; image_url: string }[];
  onVideo: () => void;
  reviews: TemplateProps["reviews"];
  rating: number | null;
}) {
  const depth = useMouseDepth(1);
  const bx = useTransform(depth.x, (n) => n * -16);
  const by = useTransform(depth.y, (n) => n * -10);
  const fx = useTransform(depth.x, (n) => n * 28);
  const fy = useTransform(depth.y, (n) => n * 20);

  const heroRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress: heroP } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const imgY = useTransform(heroP, [0, 1], ["0%", reduced ? "0%" : "14%"]);
  const copyY = useTransform(heroP, [0, 1], ["0%", reduced ? "0%" : "-12%"]);

  const aboutRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress: aboutP } = useScroll({ target: aboutRef, offset: ["start end", "end start"] });
  const bigBurgerY = useTransform(aboutP, [0, 1], [reduced ? 0 : 60, reduced ? 0 : -60]);
  const bigBurgerR = useTransform(aboutP, [0, 1], [reduced ? 0 : -6, reduced ? 0 : 6]);

  return (
    <>
        {/* ===== Hero ===== */}
        <section id="accueil" ref={heroRef} className="ff-hero">
          <motion.div className="ff-hero-photo" style={{ y: imgY }}>
            <motion.div
              className="ff-hero-kb"
              style={{ x: bx, y: by }}
              initial={reduced ? false : { scale: 1.25, opacity: 0 }}
              animate={reduced ? { opacity: 1 } : { scale: [1.04, 1.12], opacity: 1 }}
              transition={{
                opacity: { duration: 1.2, delay: 0.9 },
                scale: { duration: 22, repeat: Infinity, repeatType: "reverse", ease: "easeInOut" },
              }}
            >
              <HeroSlides i={slides.i} prev={slides.prev} />
            </motion.div>
            <div className="ff-hero-shade" />
          </motion.div>
          <div className="ff-dots" role="tablist" aria-label="Photos">
            {HERO_SLIDES.map((_, k) => (
              <button key={k} role="tab" aria-selected={slides.i === k} aria-label={`Photo ${k + 1}`} className={slides.i === k ? "on" : ""} onClick={() => slides.go(k)}>
                <i style={slides.i === k && !reduced ? { animationDuration: `${SLIDE_MS}ms` } : undefined} />
              </button>
            ))}
          </div>

          {!reduced && (
            <motion.div className="ff-bits" style={{ x: fx, y: fy }} aria-hidden>
              {Array.from({ length: 12 }).map((_, i) => (
                <i
                  key={i}
                  className={`ff-bit b${i % 3}`}
                  style={{
                    left: `${48 + ((i * 29) % 50)}%`,
                    top: `${8 + ((i * 41) % 78)}%`,
                    animationDelay: `${-(i % 6) * 1.1}s`,
                    animationDuration: `${6 + (i % 5)}s`,
                  }}
                />
              ))}
            </motion.div>
          )}

          <motion.div className="ff-hero-copy" style={{ y: copyY }}>
            <Slashes className="ff-slashes" />
            <h1 className="ff-h1">
              <Line delay={1.0}>{head}</Line>
              <span className="ff-hl ff-hl-big">
                <Line delay={1.12} className="ff-yellow">
                  {hl}
                </Line>
                <Swoosh color="var(--ff-red)" delay={1.9} />
              </span>
              {tail && (
                <Line delay={1.25} className="ff-h1-tail">
                  {tail} <b className="ff-red">!</b>
                </Line>
              )}
            </h1>
            <Appear delay={1.6} y={18}>
              <p className="ff-lead ff-clamp">{sub}</p>
            </Appear>
            <Appear delay={1.8} y={18}>
              <div className="ff-cta">
                <Magnetic>
                  <a className="ff-btn ff-btn-red ff-btn-lg" href={viewHref("reservation")}>
                    <UtensilsCrossed size={18} /> Réserver maintenant <ArrowRight size={18} />
                  </a>
                </Magnetic>
                {videos && videos.length > 0 ? (
                  <button className="ff-play" onClick={() => onVideo()}>
                    <span className="ff-play-dot">
                      <Play size={18} fill="currentColor" />
                    </span>
                    Voir la vidéo
                  </button>
                ) : (
                  <a className="ff-play" href={viewHref("menu")}>
                    <span className="ff-play-dot">
                      <ArrowRight size={18} />
                    </span>
                    Voir la carte
                  </a>
                )}
              </div>
            </Appear>
            {reviews.length > 0 && (
              <Appear delay={2.0} y={18}>
                <div className="ff-proof">
                  <div className="ff-avatars">
                    {reviews.slice(0, 4).map((r, i) => (
                      <span key={r.id} style={{ background: ["#e11d2a", "#ffc21a", "#ff7a00", "#2bb673"][i % 4] }}>
                        {r.author_name.charAt(0).toUpperCase()}
                      </span>
                    ))}
                  </div>
                  <div>
                    <b>
                      {reviews.length} avis · <CountUp to={rating ?? 0} decimals={1} />/5
                    </b>
                    <div className="ff-stars" aria-hidden>
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} size={14} fill="currentColor" style={{ opacity: i < Math.round(rating ?? 0) ? 1 : 0.25 }} />
                      ))}
                    </div>
                  </div>
                </div>
              </Appear>
            )}
          </motion.div>
        </section>

        {/* ===== À propos ===== */}
        <section id="apropos" ref={aboutRef} className="ff-about">
          <div className="ff-about-glow" aria-hidden />
          <div className="ff-about-in">
            <div className="ff-photos">
              <Slashes className="ff-slashes ff-slashes-a" />
              <motion.figure
                className="ff-polaroid ff-p1"
                initial={reduced ? false : { opacity: 0, x: -80, rotate: -14 }}
                whileInView={{ opacity: 1, x: 0, rotate: -4 }}
                whileHover={{ rotate: 0, scale: 1.03 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
              >
                <FoodPic path={null} alt="La salle" fallback={`${IMG}/salle.webp`} />
              </motion.figure>
              <motion.figure
                className="ff-polaroid ff-p2"
                initial={reduced ? false : { opacity: 0, x: 80, y: 40, rotate: 16 }}
                whileInView={{ opacity: 1, x: 0, y: 0, rotate: 5 }}
                whileHover={{ rotate: 0, scale: 1.05 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 1, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
              >
                <FoodPic path={null} alt="Notre cuisine" fallback={`${IMG}/chef.webp`} />
              </motion.figure>
            </div>

            <div className="ff-about-copy">
              <Tag icon={<Smile size={14} />}>À propos</Tag>
              <h2 className="ff-h2">
                <Line>Une expérience</Line>
                <Line delay={0.1}>
                  culinaire <em className="ff-yellow">unique</em>
                  <b className="ff-red"> !</b>
                </Line>
              </h2>
              <Appear delay={0.15} y={20}>
                <p className="ff-p">{about}</p>
              </Appear>
              <ul className="ff-feats">
                {[
                  { i: <ChefHat size={30} strokeWidth={1.6} />, a: "Qualité", b: "avant tout" },
                  { i: <Smile size={30} strokeWidth={1.6} />, a: "Service", b: "rapide" },
                  { i: <Star size={30} strokeWidth={1.6} />, a: "Goût", b: "inoubliable" },
                ].map((f, k) => (
                  <motion.li
                    key={k}
                    initial={reduced ? false : { opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.25 + k * 0.12, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <motion.span
                      whileHover={{ rotate: [0, -12, 12, 0], scale: 1.15 }}
                      transition={{ duration: 0.5 }}
                      className="ff-feat-ic"
                    >
                      {f.i}
                    </motion.span>
                    <b>{f.a}</b>
                    <small>{f.b}</small>
                  </motion.li>
                ))}
              </ul>
              <Appear delay={0.5} y={16}>
                <Magnetic strength={0.2}>
                  <a className="ff-btn ff-btn-red" href={viewHref("experience")}>
                    Découvrir notre histoire <ArrowRight size={16} />
                  </a>
                </Magnetic>
              </Appear>
            </div>
          </div>
          <motion.div className="ff-bigburger" style={{ y: bigBurgerY, rotate: bigBurgerR }} aria-hidden>
            <img src={mu(`${IMG}/burger-gros.webp`)} alt="" loading="lazy" decoding="async" />
          </motion.div>
        </section>

    </>
  );
}

function FastfoodHome(c: HomeCtx) {
  const { restaurant, menu, reviews, rating, videos, reduced, canAdd, poppedId, theme, light, waHref, head, hl, tail, sub, about, wall, ticker, onOpen, onAdd, onVideo, visit } = c;
  const slides = useHeroSlides(reduced);
  return (
    <>
        <HomeTop
          reduced={reduced}
          slides={slides}
          head={head}
          hl={hl}
          tail={tail}
          sub={sub}
          about={about}
          videos={videos}
          onVideo={onVideo}
          reviews={reviews}
          rating={rating}
        />

        <Marquee items={ticker} className="ff-ticker" speed={26} />

        {/* ===== Burger au scroll ===== */}
        <TrayBuilder reduced={reduced} onMenu={() => visit("menu")} />

        <Showreel restaurant={restaurant} />

        {/* ===== Carte ===== */}
        <MenuSection
          menu={menu}
          onOpen={onOpen}
          onAdd={onAdd}
          poppedId={poppedId}
          canAdd={canAdd}
        />

        {/* ===== Galerie ===== */}
        <PhotoWall photos={wall} videos={videos} reduced={reduced} />

        {/* ===== Avis ===== */}
        <section id="avis" className="ff-section ff-reviews">
          <Tag icon={<Star size={14} />}>Avis clients</Tag>
          <h2 className="ff-h2">
            <Line>Ils ont goûté,&nbsp;</Line>
            <Line delay={0.1}>
              <em className="ff-yellow">ils en parlent</em>
            </Line>
          </h2>
          <Appear>
            <ReviewList reviews={reviews} theme={{ ...theme, surface: light ? "#fff" : "#1a1a1a" }} />
          </Appear>
          <Appear delay={0.1}>
            <div className="ff-glass">
              <ReviewForm restaurantId={restaurant.id} theme={theme} />
            </div>
          </Appear>
          <div className="ff-more">
            <a className="ff-btn ff-btn-line" href={viewHref("avis")}>
              Tous les avis <ArrowRight size={16} />
            </a>
          </div>
        </section>

        {/* ===== Localisation ===== */}
        <LocationBlock restaurant={restaurant} waHref={waHref} />

        {/* ===== Réservation ===== */}
        <ResaSection restaurant={restaurant} theme={theme} waHref={waHref} />
    </>
  );
}

const FASTFOOD_FONTS = FONTS;

const FASTFOOD_SKIN: FFSkin = {
  fonts: FASTFOOD_FONTS,
  head: "'Poppins'",
  cls: "",
  css: "",
  palette: (light) => palette(light),
  pagePhoto: (src) => src,
  logo: (n) => <Sandwich size={n} />,
  home: (c) => <FastfoodHome {...c} />,
  story: (c) => <StoryPage restaurant={c.restaurant} about={c.about} stats={c.stats} reduced={c.reduced} onMenu={() => c.visit("menu")} />,
  wall: (gallery, restaurant) =>
    [
      ...gallery.slice(0, 9).map((g, k) => ({ src: g.image_url, alt: `Photo ${k + 1} de ${restaurant.name}` })),
      ...["plat", "mangeur", "gros-plan", "boisson", "salle", "chef"].map((n) => ({ src: null, fallback: `${IMG}/${n}.webp`, alt: "Ambiance et plats" })),
    ].slice(0, 9),
  searchHint: "Rechercher un burger, une boisson…",
  menuSub: (n) => `${n} ${n > 1 ? "plats et boissons" : "plat"}, préparés à la commande.`,
};

export function TplMotionFastfood(props: TemplateProps) {
  return (
    <SmoothScroll>
      <FastfoodShell {...props} skin={FASTFOOD_SKIN} />
    </SmoothScroll>
  );
}

export function FastfoodShell({ restaurant, menu, reviews, gallery, videos, view, table, canOrder, skin }: TemplateProps & { skin: FFSkin }) {
  const reduced = useReducedMotion();
  const scroller = useSmoothScrollApi();
  const cart = useCart();
  const [light, setLight] = useState(!!skin.defaultLight);
  const [solid, setSolid] = useState(false);
  const [mob, setMob] = useState(false);
  const current: ViewKey = (VIEW_KEYS as readonly string[]).includes(view ?? "") ? (view as ViewKey) : "accueil";
  const rootRef = useRef<HTMLDivElement | null>(null);
  const order = useOrderFlow({ restaurant, menu, tableNumber: table ?? null });
  const canAdd = !!canOrder && !!cart;
  const [wipe, setWipe] = useState(0);
  const firstView = useRef(true);
  const [openDish, setOpenDish] = useState<{ dish: PublicMenuItem; pt: Pt } | null>(null);
  const [poppedId, setPoppedId] = useState<string | null>(null);
  const [video, setVideo] = useState(false);

  const pal = useMemo(() => skin.palette(light), [light, skin]);

  const rating = avgRating(reviews);
  const available = menu.filter((m) => m.available);
  const whatsapp = restaurant.whatsapp?.replace(/\D/g, "") ?? "";
  const waHref = whatsapp
    ? `https://wa.me/${whatsapp}?text=${encodeURIComponent(`Bonjour ${restaurant.name}, je souhaite commander ou réserver.`)}`
    : null;
  const social = restaurant.social_links;

  const theme: Theme = {
    bg: light ? "#ffffff" : "#1a1a1a",
    surface: light ? "#ffffff" : "#1a1a1a",
    surfaceAlt: light ? "#fff0d2" : "#242424",
    text: light ? "#1b1208" : "#ffffff",
    textMuted: light ? "#6c6253" : "#bdbdbd",
    accent: pal["--ff-red"],
    accentInk: pal["--ff-red-ink"],
    border: light ? "rgba(27,18,8,0.16)" : "rgba(255,255,255,0.16)",
    radius: "14px",
  };

  useEffect(() => {
    try {
      const t = localStorage.getItem("ff-theme");
      if (t === "light") setLight(true);
      else if (t === "dark") setLight(false);
    } catch {
      /* stockage indisponible : on garde le thème sombre */
    }
  }, []);
  const toggleTheme = () =>
    setLight((l) => {
      try {
        localStorage.setItem("ff-theme", l ? "dark" : "light");
      } catch {
        /* ignoré */
      }
      return !l;
    });

  useEffect(() => {
    const on = () => setSolid(window.scrollY > 40);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  useEffect(() => {
    setMob(false);
    if (firstView.current) {
      firstView.current = false;
      return;
    }
    setWipe((n) => n + 1);
    const t = setTimeout(() => window.scrollTo(0, 0), 420);
    return () => clearTimeout(t);
  }, [current]);

  /** Navigation vers une page, via un vrai lien (intercepté par le routeur). */
  const visit = (k: ViewKey) => {
    const a = document.createElement("a");
    a.href = viewHref(k);
    rootRef.current?.appendChild(a);
    a.click();
    a.remove();
  };

  const go = (id: string) => {
    setMob(false);
    scroller.scrollTo(id, id === "#accueil" ? 0 : -70);
  };
  const stats = [
    { n: available.length, label: "plats à la carte" },
    { n: Array.from(new Set(available.map((m) => m.category))).length, label: "catégories" },
    { n: reviews.length, label: "avis clients" },
    { n: rating ?? 0, dec: 1, suffix: "/5", label: "note moyenne" },
  ];

  const onAdd = (d: PublicMenuItem) => {
    if (!canAdd) {
      setOpenDish({ dish: d, pt: { x: window.innerWidth / 2, y: window.innerHeight / 2 } });
      return;
    }
    order.setQty(d.id, (order.items[d.id] ?? 0) + 1);
    setPoppedId(d.id);
    setTimeout(() => setPoppedId((p) => (p === d.id ? null : p)), 900);
  };

  // Titre du hero
  const rawTitle = restaurant.hero_title?.trim();
  // Un titre long casserait la composition : on ne le garde que s'il est court.
  const custom = rawTitle && rawTitle.length <= 26 && rawTitle.split(/\s+/).length <= 4 ? rawTitle : "";
  const words = custom ? custom.split(/\s+/) : [];
  const head = custom ? words.slice(0, -1).join(" ") : "Le Goût du";
  const cuisineWord = restaurant.cuisine?.trim() || "";
  const hl = custom ? words[words.length - 1] : cuisineWord && cuisineWord.length <= 16 ? cuisineWord : "Fast-Food";
  const tail = custom ? "" : "à chaque bouchée";
  const sub =
    restaurant.hero_subtitle?.trim() ||
    restaurant.description ||
    "Burgers, grillades, snacks et bien plus... Dans une ambiance moderne et conviviale.";
  const about =
    restaurant.about_text?.trim() ||
    "Nous vous offrons bien plus qu'un repas : une cuisine gourmande dans une ambiance moderne, chaleureuse et conviviale.";

  const wall = useMemo(() => skin.wall(gallery, restaurant), [skin, gallery, restaurant]);
  const mixes = Array.from(new Set(available.map((m) => m.category.toUpperCase()))).slice(0, 5);
  const ticker = mixes.length ? mixes : ["BURGERS", "GRILLADES", "FRITES", "BOISSONS"];

  const cssVars = { ...pal, "--ff-head": skin.head } as CSSProperties;

  return (
    <SkinCtx.Provider value={skin}>
    <div className={`ff ${skin.cls}`} ref={rootRef} style={cssVars} data-theme={light ? "light" : "dark"}>
      <link rel="stylesheet" href={skin.fonts} />
      <style>{CSS + skin.css}</style>

      {skin.intro ? (
        skin.intro(restaurant.name, pal)
      ) : (
        <IntroCurtain name={restaurant.name} bg={pal["--ff-red"]} ink={pal["--ff-red-ink"]} accent={pal["--ff-yellow"]} />
      )}
      <ScrollProgress color={pal["--ff-yellow"]} />

      {/* Navigation */}
      <header className={`ff-nav${solid ? " solid" : ""}`}>
        <a className="ff-logo" href={viewHref("accueil")} aria-label={restaurant.name}>
          {restaurant.logo_url ? (
            <StorageImage path={restaurant.logo_url} alt={restaurant.name} className="ff-logo-img" />
          ) : (
            <span className="ff-logo-mark">{skin.logo(22)}</span>
          )}
          <span className="ff-logo-name">{restaurant.name}</span>
        </a>
        <nav className="ff-links" aria-label="Navigation principale">
          {NAV_LINKS.map((l) => (
            <a key={l.k} href={viewHref(l.k)} className={current === l.k ? "on" : ""}>
              {l.label}
              {current === l.k && <motion.i layoutId="ff-nav-ul" className="ff-ul" />}
            </a>
          ))}
        </nav>
        <div className="ff-nav-cta">
          <button className="ff-icon-btn" onClick={toggleTheme} aria-label={light ? "Thème sombre" : "Thème clair"}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={light ? "sun" : "moon"}
                initial={{ rotate: -90, scale: 0, opacity: 0 }}
                animate={{ rotate: 0, scale: 1, opacity: 1 }}
                exit={{ rotate: 90, scale: 0, opacity: 0 }}
                transition={{ duration: 0.25 }}
                style={{ display: "grid" }}
              >
                {light ? <Sun size={18} /> : <Moon size={18} />}
              </motion.span>
            </AnimatePresence>
          </button>
          {canAdd && (
            <button className="ff-icon-btn ff-cart-btn" onClick={() => order.setOpen(true)} aria-label="Ouvrir mon panier">
              <ShoppingBag size={18} />
              {order.count > 0 && (
                <motion.b key={order.count} className="ff-badge" initial={{ scale: 1.7 }} animate={{ scale: 1 }}>
                  {order.count}
                </motion.b>
              )}
            </button>
          )}
          <Magnetic strength={0.2}>
            <a className="ff-btn ff-btn-red ff-btn-sm" href={viewHref("reservation")}>
              <CalendarDays size={16} /> <span className="ff-hide-s">Réserver une table</span>
              <span className="ff-show-s">Réserver</span>
            </a>
          </Magnetic>
          <button className="ff-icon-btn ff-burger-btn" aria-label="Menu" onClick={() => setMob((s) => !s)}>
            {mob ? <X size={20} /> : <MenuIcon size={20} />}
          </button>
        </div>
      </header>

      <AnimatePresence>
        {mob && (
          <motion.div
            className="ff-mobnav"
            initial={{ clipPath: "circle(0% at 90% 4%)" }}
            animate={{ clipPath: "circle(150% at 90% 4%)" }}
            exit={{ clipPath: "circle(0% at 90% 4%)" }}
            transition={{ duration: 0.55, ease: [0.76, 0, 0.24, 1] }}
          >
            {[...NAV_LINKS, { k: "reservation" as ViewKey, label: "Réservation" }].map((l, i) => (
              <motion.a
                key={l.k}
                href={viewHref(l.k)}
                className={current === l.k ? "on" : ""}
                initial={{ y: 40, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.2 + i * 0.07 }}
              >
                {l.label}
              </motion.a>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      <main>
        <motion.div key={current} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5, delay: current === "accueil" ? 0 : 0.35 }}>
          {current === "accueil" &&
            skin.home({ restaurant, menu: available, reviews, rating, videos: videos ?? [], reduced, canAdd, poppedId, theme, light, waHref, head, hl, tail, sub, about, wall, ticker, stats, onOpen: (d, pt) => setOpenDish({ dish: d, pt }), onAdd, onVideo: () => setVideo(true), visit })}
          {current === "menu" && <MenuPage restaurant={restaurant} menu={menu} onOpen={(d, pt) => setOpenDish({ dish: d, pt })} onAdd={onAdd} poppedId={poppedId} canAdd={canAdd} />}
          {current === "experience" && skin.story({ restaurant, about, stats, reduced, visit })}
          {current === "galerie" && <GalleryPage photos={wall} videos={videos ?? []} reduced={reduced} />}
          {current === "avis" && <ReviewsPage restaurant={restaurant} reviews={reviews} theme={theme} light={light} />}
          {current === "localisation" && (
            <>
              <PageHero crumb="Localisation" eyebrow="Où nous trouver" icon={<MapPin size={14} />} title="Venez nous" em="rendre visite" sub={`${restaurant.address ? restaurant.address + ", " : ""}${restaurant.city}`} photo={`${IMG}/salle.webp`} />
              <LocationBlock restaurant={restaurant} waHref={waHref} full />
            </>
          )}
          {current === "reservation" &&
            (skin.resa ? skin.resa({ restaurant, theme, waHref, reduced }) : <ReservationPage restaurant={restaurant} theme={theme} waHref={waHref} />)}
        </motion.div>
      </main>

      {/* ===== Footer ===== */}
      <footer className="ff-footer">
        <div className="ff-stripe" aria-hidden />
        <div className="ff-footer-in">
          <div className="ff-social">
            {social?.facebook && (
              <a href={social.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook">
                <Facebook size={22} />
              </a>
            )}
            {social?.instagram && (
              <a href={social.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram">
                <Instagram size={22} />
              </a>
            )}
            {social?.tiktok && (
              <a href={social.tiktok} target="_blank" rel="noopener noreferrer" aria-label="TikTok">
                <Youtube size={22} />
              </a>
            )}
            {waHref && (
              <a href={waHref} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp">
                <MessageCircle size={22} />
              </a>
            )}
          </div>
          <nav className="ff-flinks" aria-label="Liens du pied de page">
            {[...NAV_LINKS, { k: "reservation" as ViewKey, label: "Réservation" }].map((l) => (
              <a key={l.k} href={viewHref(l.k)}>
                {l.label}
              </a>
            ))}
            <a href={`tel:${restaurant.phone}`}>Contact</a>
          </nav>
          <div className="ff-where">
            <span>
              <MapPin size={16} /> {restaurant.address ? `${restaurant.address}, ` : ""}
              {restaurant.city}, Burkina Faso
            </span>
            <motion.span
              className="ff-bonappetit"
              animate={reduced ? undefined : { rotate: [-2, 2, -2] }}
              transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            >
              Bon appétit !{" "}
              <motion.span
                style={{ display: "inline-block", color: "var(--ff-red)" }}
                animate={reduced ? undefined : { scale: [1, 1.25, 1] }}
                transition={{ duration: 1.1, repeat: Infinity }}
              >
                <Heart size={18} fill="currentColor" />
              </motion.span>
            </motion.span>
          </div>
        </div>
      </footer>

      <FloatingWhatsApp href={waHref} accent="#25d366" ink="#ffffff" />

      {canAdd && !order.open && order.onlineEnabled && (
        <div className="ff-onpay-float">
          <CreditCard size={15} /> Paiement en ligne disponible
        </div>
      )}
      {canAdd && !order.open && (
        <CartPill count={order.count} total={order.total} tracking={!!order.lastOrderId && order.count === 0} status={order.orderStatus} onOpen={() => order.setOpen(true)} />
      )}
      <AnimatePresence>
        {canAdd && order.open && <FastfoodOrder key="order" o={order} restaurant={restaurant} tableNumber={table ?? null} onClose={() => order.setOpen(false)} />}
      </AnimatePresence>

      <AnimatePresence>
        {wipe > 0 && (
          <motion.div key={wipe} aria-hidden className="ff-wipe-wrap" initial={false} animate={{}} exit={{}}>
            <motion.div className="ff-wipe ff-wipe2" initial={{ y: "100%" }} animate={{ y: ["100%", "0%", "-100%"] }} transition={{ duration: 0.95, times: [0, 0.45, 1], ease: [0.76, 0, 0.24, 1] }} onAnimationComplete={() => setWipe(0)} />
            <motion.div className="ff-wipe" initial={{ y: "100%" }} animate={{ y: ["100%", "0%", "-100%"] }} transition={{ duration: 0.95, delay: 0.08, times: [0, 0.45, 1], ease: [0.76, 0, 0.24, 1] }} />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {openDish && (
          <DishPage
            key="dish"
            open={openDish}
            menu={available}
            restaurant={restaurant}
            whatsapp={whatsapp}
            onClose={() => setOpenDish(null)}
            onSwitch={(d) => setOpenDish({ dish: d, pt: openDish.pt })}
            onReserve={() => {
              setOpenDish(null);
              setTimeout(() => visit("reservation"), 450);
            }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {video && videos && videos[0] && (
          <motion.div
            className="ff-videomodal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setVideo(false)}
          >
            <button className="ff-vclose" aria-label="Fermer" onClick={() => setVideo(false)}>
              <X size={22} />
            </button>
            <motion.div
              initial={{ scale: 0.9, y: 30 }}
              animate={{ scale: 1, y: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="ff-vframe"
            >
              <StorageVideo path={videos[0].image_url} className="ff-video" />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
    </SkinCtx.Provider>
  );
}

/* ============================================================
   Styles (scopés sous .ff)
   ============================================================ */

const CSS = `
@keyframes ff-float { 0%,100% { transform: translateY(0) rotate(0) } 50% { transform: translateY(-22px) rotate(25deg) } }
@keyframes ff-stripe { from { background-position: 0 0 } to { background-position: 200px 0 } }
@keyframes pm-marquee { from { transform: translateX(0) } to { transform: translateX(-50%) } }

/* html/body en overflow-x:hidden deviennent des conteneurs de scroll et cassent position:sticky */
html:has(.ff), body:has(.ff) { overflow-x: clip !important; }
.ff { background: var(--ff-bg); color: var(--ff-text); font-family: 'Poppins', system-ui, sans-serif; min-height: 100vh; overflow-x: clip; position: relative; -webkit-font-smoothing: antialiased; transition: background .5s, color .5s; }
.ff *, .ff *::before, .ff *::after { box-sizing: border-box; }
.ff :where(button) { font: inherit; color: inherit; background: none; border: 0; cursor: pointer; }
.ff :where(a) { color: inherit; text-decoration: none; }
.ff .ff-img { width: 100%; height: 100%; object-fit: cover; display: block; }
.ff-noimg { display: grid; place-items: center; background: linear-gradient(135deg, color-mix(in srgb, var(--ff-red) 55%, #000), color-mix(in srgb, var(--ff-yellow) 40%, #000)); color: var(--ff-yellow); }
.ff-red { color: var(--ff-red); }
.ff-yellow { color: var(--ff-yellow); }
.ff-hide-s { display: none; } .ff-show-s { display: inline; }
@media (min-width: 640px) { .ff-hide-s { display: inline; } .ff-show-s { display: none; } }

/* Boutons */
.ff-btn { display: inline-flex; align-items: center; justify-content: center; gap: 9px; padding: 13px 24px; border-radius: 999px; font-weight: 600; font-size: .92rem; transition: box-shadow .3s, background .3s, color .3s; white-space: nowrap; }
.ff-btn-sm { padding: 10px 18px; font-size: .85rem; }
.ff-btn-lg { padding: 16px 30px; font-size: 1rem; }
.ff-btn-red { background: var(--ff-red); color: var(--ff-red-ink); box-shadow: 0 12px 30px -12px var(--ff-red); }
.ff-btn-red:hover { box-shadow: 0 18px 40px -10px var(--ff-red); }
.ff-btn-yellow { background: var(--ff-yellow); color: #1a1100; box-shadow: 0 12px 30px -12px var(--ff-yellow); }
.ff-btn-line { border: 1px solid var(--ff-border) !important; }
.ff-btn-line:hover { background: color-mix(in srgb, var(--ff-text) 8%, transparent); }
.ff-icon-btn { width: 42px; height: 42px; display: grid; place-items: center; border-radius: 50%; border: 1px solid var(--ff-border) !important; }
.ff-burger-btn { display: grid; }
@media (min-width: 900px) { .ff-burger-btn { display: none; } }

/* Nav */
.ff-nav { position: fixed; top: 0; left: 0; right: 0; z-index: 60; display: flex; align-items: center; justify-content: space-between; gap: 14px; padding: 14px clamp(14px, 4vw, 48px); border-bottom: 1px solid transparent; transition: background .4s, backdrop-filter .4s, border-color .4s, padding .4s; }
.ff-nav.solid { background: color-mix(in srgb, var(--ff-bg) 82%, transparent); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); border-color: var(--ff-border); padding-top: 9px; padding-bottom: 9px; }
.ff-logo { display: inline-flex; align-items: center; gap: 10px; font-weight: 800; font-size: 1.05rem; min-width: 0; }
.ff-logo-mark { width: 44px; height: 44px; border-radius: 14px; display: grid; place-items: center; background: linear-gradient(135deg, var(--ff-yellow), var(--ff-red)); color: #fff; flex: none; }
.ff-logo-img { width: 44px; height: 44px; border-radius: 14px; object-fit: cover; flex: none; }
.ff-logo-name { display: none; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 40vw; }
@media (min-width: 640px) { .ff-logo-name { display: inline; } }
.ff-links { display: none; gap: 34px; }
.ff-links button { position: relative; font-size: .88rem; font-weight: 500; padding: 8px 0; color: color-mix(in srgb, var(--ff-text) 78%, transparent); transition: color .25s; }
.ff-links button:hover, .ff-links button.on { color: var(--ff-text); }
.ff-ul { position: absolute; left: 0; right: 0; bottom: 0; height: 2px; background: var(--ff-red); border-radius: 2px; }
.ff-nav-cta { display: flex; align-items: center; gap: 10px; }
@media (min-width: 900px) { .ff-links { display: flex; } }
.ff-mobnav { position: fixed; inset: 0; z-index: 65; background: var(--ff-bg); display: flex; flex-direction: column; justify-content: center; gap: 4px; padding: 0 9vw; }
.ff-mobnav button { text-align: left; font-size: clamp(2rem, 10vw, 3.4rem); font-weight: 800; font-style: italic; line-height: 1.2; }

/* Titres */
.ff-line { display: inline-block; overflow: hidden; vertical-align: bottom; padding-bottom: .14em; margin-bottom: -.14em; }
.ff-h1 { font-family: var(--ff-head), sans-serif; font-style: italic; font-weight: 800; font-size: clamp(2.5rem, 7.2vw, 5.4rem); line-height: 1.02; margin: 0; letter-spacing: -.01em; }
.ff-h1 .ff-line { display: block; }
.ff-h1-tail { font-size: .62em; font-weight: 700; }
.ff-h2 { font-family: var(--ff-head), sans-serif; font-style: italic; font-weight: 800; font-size: clamp(1.9rem, 4.6vw, 3.1rem); line-height: 1.1; margin: 14px 0 0; }
.ff-h2 em { font-style: italic; }
.ff-hl { position: relative; display: inline-block; }
.ff-hl-big { display: block; width: fit-content; }
.ff-swoosh { position: absolute; left: 0; right: 0; bottom: -.1em; width: 100%; height: .28em; overflow: visible; pointer-events: none; }
.ff-eyebrow { font-size: .78rem; letter-spacing: .26em; text-transform: uppercase; color: var(--ff-red); font-weight: 600; margin: 0; }
.ff-tag { display: inline-flex; align-items: center; gap: 7px; padding: 6px 14px; border-radius: 8px; background: var(--ff-red); color: var(--ff-red-ink); font-size: .74rem; font-weight: 600; }
.ff-p { color: var(--ff-muted); line-height: 1.7; font-size: .98rem; max-width: 52ch; margin: 18px 0 0; }
.ff-lead { color: color-mix(in srgb, var(--ff-text) 86%, transparent); line-height: 1.65; font-size: clamp(.98rem, 1.8vw, 1.12rem); max-width: 40ch; margin: 22px 0 0; }
.ff-section { padding: clamp(56px, 9vw, 110px) clamp(16px, 5vw, 64px); max-width: 1320px; margin: 0 auto; position: relative; }

/* Hero */
.ff-hero { position: relative; min-height: 100svh; display: flex; align-items: center; padding: 110px clamp(16px, 5vw, 64px) 60px; overflow: hidden; }
.ff-hero-photo { position: absolute; inset: 0; }
.ff-hero-kb { position: absolute; inset: -6%; }
.ff-hero-kb .ff-img { object-position: 72% 30%; }
.ff-hero-shade { position: absolute; inset: 0; background: linear-gradient(0deg, rgb(var(--ff-shade)) 0%, rgba(var(--ff-shade), .55) 45%, rgba(var(--ff-shade), .78) 100%); }
@media (min-width: 900px) { .ff-hero-shade { background: linear-gradient(90deg, rgb(var(--ff-shade)) 4%, rgba(var(--ff-shade), .86) 32%, rgba(var(--ff-shade), .12) 66%, transparent 100%), linear-gradient(0deg, rgb(var(--ff-shade)) 0%, transparent 22%); } }
.ff-hero-copy { position: relative; z-index: 3; max-width: 640px; width: 100%; margin: 0 auto 0 0; }
@media (min-width: 1320px) { .ff-hero-copy { margin-left: calc((100vw - 1320px) / 2); } }
.ff-slashes { position: absolute; width: 44px; color: var(--ff-yellow); right: 8%; top: -34px; }
.ff-cta { display: flex; flex-wrap: wrap; align-items: center; gap: 18px 22px; margin-top: 30px; }
.ff-play { display: inline-flex; align-items: center; gap: 12px; font-weight: 600; font-size: .95rem; }
.ff-play-dot { width: 50px; height: 50px; border-radius: 50%; display: grid; place-items: center; border: 2px solid var(--ff-yellow); color: var(--ff-yellow); position: relative; }
.ff-play-dot::after { content: ""; position: absolute; inset: -2px; border-radius: 50%; border: 2px solid var(--ff-yellow); animation: ff-ring 2s ease-out infinite; }
@keyframes ff-ring { from { transform: scale(1); opacity: .7 } to { transform: scale(1.7); opacity: 0 } }
.ff-proof { display: flex; align-items: center; gap: 14px; margin-top: 30px; font-size: .82rem; }
.ff-proof b { font-weight: 600; }
.ff-avatars { display: flex; }
.ff-avatars span { width: 38px; height: 38px; border-radius: 50%; display: grid; place-items: center; font-weight: 700; color: #111; border: 2px solid var(--ff-bg); margin-left: -10px; }
.ff-avatars span:first-child { margin-left: 0; }
.ff-stars { display: flex; gap: 2px; color: var(--ff-yellow); margin-top: 4px; }
.ff-bits { position: absolute; inset: 0; z-index: 2; pointer-events: none; }
.ff-bit { position: absolute; display: block; border-radius: 4px; animation: ff-float ease-in-out infinite; opacity: .85; }
.ff-bit.b0 { width: 10px; height: 10px; background: var(--ff-yellow); border-radius: 50%; }
.ff-bit.b1 { width: 14px; height: 6px; background: var(--ff-red); }
.ff-bit.b2 { width: 8px; height: 16px; background: #ff9d1a; }

/* À propos */
.ff-about { position: relative; overflow: hidden; padding: clamp(60px, 9vw, 110px) clamp(16px, 5vw, 64px); background: var(--ff-bg2); }
.ff-about-glow { position: absolute; left: -12%; bottom: -30%; width: 60%; height: 90%; background: radial-gradient(circle, color-mix(in srgb, var(--ff-red) 55%, transparent), transparent 65%); filter: blur(30px); pointer-events: none; }
.ff-about-in { position: relative; z-index: 2; max-width: 1320px; margin: 0 auto; display: grid; gap: 56px; align-items: center; }
@media (min-width: 900px) { .ff-about-in { grid-template-columns: 1fr 1fr; padding-right: 17%; } }
.ff-photos { position: relative; min-height: 340px; }
.ff-slashes-a { left: -2%; top: 6%; right: auto; }
.ff-polaroid { margin: 0; position: absolute; background: #fff; padding: 8px; border-radius: 6px; box-shadow: 0 24px 50px -16px rgba(0,0,0,.6); overflow: hidden; }
.ff-polaroid .ff-img { border-radius: 3px; }
.ff-p1 { width: 78%; aspect-ratio: 16/11; left: 4%; top: 0; }
.ff-p2 { width: 46%; aspect-ratio: 1; right: 0; bottom: -8%; }
@media (max-width: 899px) { .ff-photos { min-height: 400px; } }
.ff-feats { list-style: none; padding: 0; margin: 28px 0 30px; display: flex; gap: clamp(18px, 4vw, 40px); flex-wrap: wrap; }
.ff-feats li { display: grid; grid-template-columns: auto 1fr; column-gap: 12px; align-items: center; }
.ff-feat-ic { grid-row: span 2; color: var(--ff-yellow); display: grid; }
.ff-feats b { font-size: .88rem; font-weight: 600; }
.ff-feats small { font-size: .74rem; color: var(--ff-muted); }
.ff-bigburger { position: absolute; right: -6%; top: 6%; width: min(24vw, 330px); z-index: 1; opacity: .95; -webkit-mask-image: radial-gradient(closest-side, #000 62%, transparent 100%); mask-image: radial-gradient(closest-side, #000 62%, transparent 100%); display: none; }
.ff-bigburger img { width: 100%; display: block; }
@media (min-width: 900px) { .ff-bigburger { display: block; } }

/* Ticker */
.ff-ticker { background: var(--ff-red); color: var(--ff-red-ink); padding: 16px 0; overflow: hidden; }
.ff-ticker .pm-marquee-item { font-weight: 800; font-style: italic; font-size: clamp(1.4rem, 3.6vw, 2.4rem); padding: 0 26px; display: inline-flex; align-items: center; }
.ff-ticker .pm-marquee-dot { width: 12px; height: 12px; border-radius: 50%; background: var(--ff-yellow); margin-left: 52px; display: inline-block; }

/* Burger */
.ff-burger { height: 520vh; position: relative; background: radial-gradient(70% 60% at 70% 45%, color-mix(in srgb, var(--ff-red) 30%, transparent), transparent 70%), var(--ff-bg); }
.ff-burger-static { height: auto; padding: 80px 0; }
.ff-burger-pin { position: sticky; top: 0; height: 100svh; display: grid; align-items: center; gap: 10px; padding: 80px clamp(16px, 5vw, 64px) 30px; max-width: 1320px; margin: 0 auto; }
.ff-burger-static .ff-burger-pin { position: static; height: auto; }
@media (min-width: 900px) { .ff-burger-pin { grid-template-columns: 1fr 1fr; gap: 40px; } }
.ff-burger-copy { position: relative; z-index: 2; }
.ff-bl { list-style: none; padding: 0; margin: 28px 0 0; display: grid; gap: 12px; max-width: 360px; }
.ff-bl li { display: grid; grid-template-columns: 34px 1fr 90px; align-items: center; gap: 10px; font-weight: 600; font-size: .95rem; }
.ff-bl-n { color: var(--ff-yellow); font-size: .78rem; }
.ff-bl-bar { height: 3px; background: var(--ff-border); border-radius: 3px; overflow: hidden; }
.ff-bl-bar i { display: block; height: 100%; background: var(--ff-yellow); transform-origin: 0 50%; }
.ff-burger-art { width: min(100%, 640px); margin: 0 auto; filter: drop-shadow(0 30px 40px rgba(0,0,0,.45)); }
.ff-burger-art svg { width: 100%; height: auto; display: block; overflow: visible; }
@media (max-width: 899px) { .ff-burger-pin { align-content: center; } .ff-burger-art { width: min(78vw, 360px); } .ff-bl { gap: 7px; margin-top: 16px; } .ff-bl li { font-size: .82rem; } }

/* Carte */
.ff-menu-head { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 18px; }
.ff-h2-menu { display: flex; flex-wrap: wrap; align-items: baseline; }
.ff-pills { display: flex; gap: 10px; flex-wrap: wrap; margin: 30px 0 26px; }
.ff-pills button { position: relative; padding: 10px 20px; border-radius: 999px; border: 1px solid var(--ff-border) !important; font-size: .86rem; font-weight: 500; color: var(--ff-muted); transition: color .3s; }
.ff-pills button.on { color: var(--ff-red-ink); border-color: transparent !important; }
.ff-pill-bg { position: absolute; inset: 0; border-radius: 999px; background: var(--ff-red); }
.ff-pills button > span:not(.ff-pill-bg) { position: relative; }
.ff-rail-wrap { position: relative; }
.ff-rail { display: flex; gap: 18px; overflow-x: auto; scroll-snap-type: x proximity; padding: 8px 4px 20px; scrollbar-width: none; -webkit-overflow-scrolling: touch; }
.ff-rail::-webkit-scrollbar { display: none; }
.ff-rail-grid { flex-wrap: wrap; overflow: visible; }
.ff-card-wrap { flex: none; width: clamp(220px, 62vw, 260px); scroll-snap-align: start; }
.ff-rail-grid .ff-card-wrap { width: calc(50% - 9px); }
@media (min-width: 720px) { .ff-rail-grid .ff-card-wrap { width: calc(33.33% - 12px); } }
@media (min-width: 1100px) { .ff-rail-grid .ff-card-wrap { width: calc(20% - 15px); } }
.ff-card { background: var(--ff-surface); border: 1px solid var(--ff-border); border-radius: 16px; overflow: hidden; height: 100%; display: flex; flex-direction: column; transition: box-shadow .4s, border-color .4s; }
.ff-card:hover { border-color: color-mix(in srgb, var(--ff-yellow) 60%, transparent); box-shadow: 0 24px 50px -24px var(--ff-yellow); }
.ff-card-media { display: block; width: 100%; aspect-ratio: 4/3; overflow: hidden; }
.ff-card-media .ff-img { transition: transform .8s cubic-bezier(.16,1,.3,1); }
.ff-card:hover .ff-card-media .ff-img { transform: scale(1.1); }
.ff-card-body { padding: 14px 14px 16px; display: flex; flex-direction: column; gap: 6px; flex: 1; }
.ff-card-body h3 { margin: 0; font-size: .98rem; font-weight: 700; }
.ff-card-body p { margin: 0; font-size: .78rem; color: var(--ff-muted); line-height: 1.45; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.ff-card-foot { margin-top: auto; padding-top: 10px; display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.ff-card-foot strong { color: var(--ff-yellow); font-size: 1rem; font-weight: 800; }
.ff-plus { position: relative; width: 36px; height: 36px; border-radius: 10px; background: var(--ff-yellow); color: #1a1100; display: grid; place-items: center; flex: none; }
.ff-pop { position: absolute; top: -4px; left: 50%; margin-left: -12px; font-weight: 800; font-size: .9rem; color: var(--ff-yellow); pointer-events: none; }
.ff-arrow { position: absolute; top: 38%; z-index: 4; width: 40px; height: 40px; border-radius: 50%; display: none; place-items: center; background: color-mix(in srgb, var(--ff-bg) 85%, transparent); backdrop-filter: blur(8px); border: 1px solid var(--ff-border) !important; transition: background .3s, transform .3s; }
.ff-arrow:hover { background: var(--ff-red); color: var(--ff-red-ink); transform: scale(1.08); }
.ff-arrow-l { left: -14px; } .ff-arrow-r { right: -14px; }
@media (min-width: 900px) { .ff-arrow { display: grid; } }
.ff-empty { text-align: center; color: var(--ff-muted); padding: 40px 0; }

/* Avis */
.ff-reviews { max-width: 1100px; }
.ff-glass { margin-top: 28px; background: color-mix(in srgb, var(--ff-surface) 82%, transparent); border: 1px solid var(--ff-border); border-radius: 20px; padding: clamp(18px, 4vw, 34px); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); }

/* Réservation */
.ff-resa { position: relative; overflow: hidden; padding: clamp(60px, 9vw, 110px) clamp(16px, 5vw, 64px); }
.ff-resa-bg { position: absolute; inset: 0; }
.ff-resa-shade { position: absolute; inset: 0; background: linear-gradient(90deg, rgba(var(--ff-shade), .94) 10%, rgba(var(--ff-shade), .72) 55%, rgba(var(--ff-shade), .5) 100%); }
.ff-resa-in { position: relative; z-index: 2; max-width: 1320px; margin: 0 auto; display: grid; gap: 40px; align-items: center; }
@media (min-width: 900px) { .ff-resa-in { grid-template-columns: 1.05fr .95fr; gap: 64px; } }
.ff-glass-form { margin-top: 0; }

/* Footer */
.ff-footer { background: var(--ff-bg); position: relative; }
.ff-stripe { height: 5px; background: repeating-linear-gradient(90deg, var(--ff-red) 0 100px, var(--ff-yellow) 100px 200px); background-size: 200px 5px; animation: ff-stripe 6s linear infinite; }
.ff-footer-in { max-width: 1320px; margin: 0 auto; padding: 38px clamp(16px, 5vw, 64px) 100px; display: grid; gap: 28px; align-items: center; }
@media (min-width: 900px) { .ff-footer-in { grid-template-columns: auto 1fr auto; gap: 48px; padding-bottom: 60px; } .ff-flinks { justify-content: center; } }
.ff-social { display: flex; gap: 18px; }
.ff-social a { display: grid; place-items: center; width: 42px; height: 42px; border-radius: 50%; transition: background .3s, color .3s, transform .3s; }
.ff-social a:hover { background: var(--ff-red); color: var(--ff-red-ink); transform: translateY(-4px); }
.ff-flinks { display: flex; flex-wrap: wrap; gap: 10px 26px; font-size: .86rem; font-weight: 500; }
.ff-flinks button:hover, .ff-flinks a:hover { color: var(--ff-yellow); }
.ff-where { display: grid; gap: 10px; justify-items: start; font-size: .8rem; color: var(--ff-muted); }
@media (min-width: 900px) { .ff-where { justify-items: end; text-align: right; } }
.ff-where > span:first-child { display: inline-flex; align-items: center; gap: 6px; }
.ff-bonappetit { font-family: 'Kaushan Script', cursive; font-size: 1.7rem; color: var(--ff-text); display: inline-flex; align-items: center; gap: 8px; }

/* Vidéo */
.ff-videomodal { position: fixed; inset: 0; z-index: 400; background: rgba(0,0,0,.9); display: grid; place-items: center; padding: 20px; }
.ff-vframe { width: min(960px, 94vw); }
.ff-video { width: 100%; max-height: 80vh; border-radius: 14px; background: #000; }
.ff-vclose { position: absolute; top: 16px; right: 16px; width: 46px; height: 46px; border-radius: 50%; display: grid; place-items: center; background: rgba(255,255,255,.12) !important; color: #fff; }

@media (prefers-reduced-motion: reduce) { .ff *, .ff *::before, .ff *::after { animation: none !important; transition-duration: .01ms !important; } }

/* ===== Hero diaporama ===== */
@keyframes ff-fill { from { transform: scaleX(0) } to { transform: scaleX(1) } }
.ff-slides { position: absolute; inset: 0; }
.ff-slide { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; display: block; will-change: transform, clip-path; }
.ff-dots { position: absolute; z-index: 4; right: clamp(16px, 5vw, 64px); bottom: 26px; display: flex; gap: 8px; }
.ff-dots button { width: 38px; height: 22px; display: grid; align-items: center; }
.ff-dots i { display: block; height: 3px; width: 100%; background: rgba(255,255,255,.35); border-radius: 3px; position: relative; overflow: hidden; }
.ff-dots .on i::after { content: ""; position: absolute; inset: 0; background: var(--ff-yellow); transform-origin: 0 50%; animation: ff-fill .01s linear forwards; animation-duration: inherit; }
@media (max-width: 700px) { .ff-dots { right: auto; left: 50%; transform: translateX(-50%); bottom: 20px; } }
.ff-clamp { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }

/* ===== Plateau ===== */
.ff-burger::before { content: ""; position: absolute; inset: 0; background: url(/premium-motion/fastfood/plat.webp) center / cover; opacity: .07; filter: blur(6px); pointer-events: none; }
.ff-tray-cta { margin-top: 26px; }
@media (max-width: 899px) { .ff-tray-cta { display: none; } .ff-burger-art { width: min(86vw, 340px) !important; } }

/* ===== Galerie ===== */
.ff-wall { overflow: hidden; padding-bottom: 130px; }
.ff-wall-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: clamp(8px, 1.6vw, 22px); max-width: 1200px; margin: 48px auto 0; align-items: start; }
.ff-wall-col { display: grid; gap: clamp(8px, 1.6vw, 22px); }
.ff-wall-fig { margin: 0; width: 100%; border-radius: clamp(12px, 2vw, 26px); overflow: hidden; background: var(--ff-surface); }
.ff-wall-fig .ff-img { transition: transform .9s cubic-bezier(.16,1,.3,1); }
.ff-wall-fig:hover .ff-img { transform: scale(1.08); }
.ff-wall-videos { max-width: 1200px; margin: 56px auto 0; display: grid; gap: 16px; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); }
.ff-wall-videos .ff-video { width: 100%; aspect-ratio: 16 / 9; border-radius: 20px; background: #000; }

/* ===== Carte : titre cliquable ===== */
.ff-card-title { text-align: left; font: inherit; color: inherit; }
.ff-card-title:hover { color: var(--ff-yellow); }

/* ===== Page plat ===== */
.ff-dish { position: fixed; inset: 0; z-index: 90; background: var(--ff-bg); color: var(--ff-text); }
.ff-dish::before { content: ""; position: absolute; inset: 0; background: radial-gradient(60% 50% at 80% 10%, color-mix(in srgb, var(--ff-red) 28%, transparent), transparent 70%), radial-gradient(50% 40% at 0% 100%, color-mix(in srgb, var(--ff-yellow) 14%, transparent), transparent 70%); pointer-events: none; }
.ff-dish-scroll { position: absolute; inset: 0; overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; }
.ff-dish-close { position: sticky; top: 14px; z-index: 6; margin: 14px 0 0 clamp(14px, 4vw, 48px); display: inline-flex; align-items: center; gap: 8px; padding: 10px 16px; border-radius: 999px; background: color-mix(in srgb, var(--ff-surface) 82%, transparent); backdrop-filter: blur(10px); border: 1px solid var(--ff-border); font-weight: 600; font-size: .9rem; }
.ff-dish-grid { position: relative; max-width: 1240px; margin: 0 auto; padding: 24px clamp(16px, 4vw, 48px) 56px; display: grid; gap: 30px; }
@media (min-width: 900px) { .ff-dish-grid { grid-template-columns: 1.05fr 1fr; gap: 56px; align-items: start; } .ff-dish-media { position: sticky; top: 84px; } }
.ff-dish-media { position: relative; }
.ff-dish-pic { aspect-ratio: 4 / 3.3; border-radius: 28px; overflow: hidden; box-shadow: 0 40px 80px rgba(0,0,0,.45); background: var(--ff-surface); }
.ff-dish-tag { position: absolute; right: -6px; top: -16px; background: var(--ff-yellow); color: #141414; padding: 10px 18px; border-radius: 16px; font-weight: 800; box-shadow: 0 14px 30px rgba(0,0,0,.35); }
.ff-dish-slashes { position: absolute; left: -22px; bottom: 22px; width: 42px; color: var(--ff-yellow); }
.ff-dish-info { position: relative; display: grid; align-content: start; gap: 0; }
.ff-dish-info .ff-tag { justify-self: start; }
.ff-dish-title { font-size: clamp(2rem, 5vw, 3.5rem); font-weight: 800; line-height: 1.06; margin: 14px 0 4px; font-family: var(--ff-head), sans-serif; }
.ff-dish-price { font-size: clamp(1.5rem, 3vw, 2.1rem); font-weight: 800; color: var(--ff-yellow); margin: 0 0 12px; }
.ff-dish-desc { color: var(--ff-muted); line-height: 1.75; max-width: 56ch; margin: 0; }
.ff-facts { list-style: none; padding: 0; margin: 22px 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; }
.ff-fact { padding: 12px 14px; border-radius: 16px; border: 1px solid var(--ff-border); background: var(--ff-surface); display: grid; gap: 2px; justify-items: start; }
.ff-fact svg { color: var(--ff-red); }
.ff-fact small { color: var(--ff-muted); font-size: .74rem; text-transform: uppercase; letter-spacing: .08em; }
.ff-fact b { font-size: .92rem; }
.ff-qty-row { display: flex; align-items: center; justify-content: space-between; gap: 14px; padding: 12px 14px; border: 1px solid var(--ff-border); border-radius: 16px; background: var(--ff-surface); margin-bottom: 6px; }
.ff-qty { display: flex; align-items: center; gap: 12px; }
.ff-qty button { width: 38px; height: 38px; border-radius: 50%; border: 1px solid var(--ff-border); display: grid; place-items: center; font-weight: 800; font-size: 1.15rem; transition: background .2s, transform .2s; }
.ff-qty button:hover { background: var(--ff-red); color: var(--ff-red-ink); }
.ff-qty button:active { transform: scale(.88); }
.ff-qty b { min-width: 28px; text-align: center; font-size: 1.15rem; }
.ff-total { font-weight: 800; font-size: 1.3rem; color: var(--ff-yellow); }
.ff-how h2 { font-size: .8rem; text-transform: uppercase; letter-spacing: .16em; color: var(--ff-muted); margin: 26px 0 12px; font-weight: 700; }
.ff-dish-cta { width: 100%; justify-content: center; }
.ff-how-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 10px; margin-top: 12px; }
.ff-how-card { display: grid; gap: 2px; justify-items: start; padding: 14px; border-radius: 16px; border: 1px solid var(--ff-border); background: var(--ff-surface); text-align: left; transition: transform .3s, border-color .3s; min-width: 0; }
.ff-how-card:hover { transform: translateY(-3px); border-color: var(--ff-red); }
.ff-how-card svg { color: var(--ff-red); margin-bottom: 4px; }
.ff-how-card small { color: var(--ff-muted); font-size: .76rem; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ff-how-note { font-size: .82rem; color: var(--ff-muted); margin: 12px 0 0; line-height: 1.5; }
.ff-rel { position: relative; max-width: 1240px; margin: 0 auto; padding: 0 clamp(16px, 4vw, 48px) 90px; }
.ff-rel h2 { font-size: 1.3rem; font-weight: 800; margin: 0 0 16px; }
.ff-rel-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
@media (min-width: 900px) { .ff-rel-grid { grid-template-columns: repeat(4, 1fr); } }
.ff-rel-card { display: grid; text-align: left; border-radius: 18px; overflow: hidden; border: 1px solid var(--ff-border); background: var(--ff-surface); align-content: start; }
.ff-rel-card .pic { display: block; aspect-ratio: 4 / 3; overflow: hidden; }
.ff-rel-card b { padding: 10px 12px 0; font-size: .92rem; }
.ff-rel-card small { padding: 2px 12px 12px; color: var(--ff-yellow); font-weight: 700; }

/* ===== Navigation par pages ===== */
.ff-links a { position: relative; font-size: .88rem; font-weight: 500; padding: 8px 0; color: color-mix(in srgb, var(--ff-text) 78%, transparent); transition: color .25s; }
.ff-links a:hover, .ff-links a.on { color: var(--ff-text); }
@media (min-width: 1100px) { .ff-links { gap: 24px; } }
@media (min-width: 1300px) { .ff-links { gap: 32px; } }
.ff-mobnav a { font-family: var(--ff-head), sans-serif; font-style: italic; font-weight: 800; font-size: clamp(1.7rem, 7vw, 2.4rem); text-align: left; padding: 6px 0; }
.ff-mobnav a.on { color: var(--ff-yellow); }
.ff-flinks a { color: var(--ff-muted); font-size: .9rem; transition: color .25s; }
.ff-flinks a:hover { color: var(--ff-yellow); }
.ff-cart-btn { position: relative; }
.ff-badge { position: absolute; top: -4px; right: -4px; min-width: 20px; height: 20px; padding: 0 5px; border-radius: 10px; background: var(--ff-yellow); color: #1a1100; font-size: .7rem; font-weight: 800; display: grid; place-items: center; }

/* transition de page */
.ff-wipe { position: fixed; inset: 0; z-index: 130; pointer-events: none; background: var(--ff-red); }
.ff-wipe2 { background: var(--ff-yellow); z-index: 129; }

/* ===== En-tête de page ===== */
.ff-phero { position: relative; min-height: 56svh; display: grid; align-items: end; padding: 130px clamp(16px, 5vw, 64px) 56px; overflow: hidden; }
.ff-phero-bg { position: absolute; inset: 0; }
.ff-phero-bg img { width: 100%; height: 100%; object-fit: cover; object-position: 62% 40%; display: block; }
.ff-phero-shade { position: absolute; inset: 0; background: linear-gradient(90deg, rgba(12,7,7,.92) 0%, rgba(12,7,7,.6) 55%, rgba(12,7,7,.25) 100%), linear-gradient(0deg, var(--ff-bg) 0%, transparent 30%); }
.ff-phero-in { position: relative; z-index: 2; max-width: 1320px; width: 100%; margin: 0 auto; }
.ff-crumb { display: flex; align-items: center; gap: 6px; font-size: .85rem; color: rgba(255,255,255,.75); margin-bottom: 16px; }
.ff-crumb a:hover { color: var(--ff-yellow); }
.ff-phero .ff-tag { margin-bottom: 4px; }
.ff-phero-h { color: #fff; margin-top: 12px; font-size: clamp(2.2rem, 6.4vw, 4.6rem); }
.ff-phero .ff-lead { color: rgba(255,255,255,.85); max-width: 52ch; margin-top: 16px; }

/* ===== Page menu ===== */
.ff-mpage { padding-top: 24px; }
.ff-toolbar { display: flex; gap: 12px; flex-wrap: wrap; margin-bottom: 8px; }
.ff-search { flex: 1; min-width: 220px; display: flex; align-items: center; gap: 10px; padding: 0 18px; height: 50px; border-radius: 999px; border: 1px solid var(--ff-border); background: var(--ff-surface); transition: border-color .3s, box-shadow .3s; }
.ff-search:focus-within { border-color: var(--ff-red); box-shadow: 0 0 0 4px color-mix(in srgb, var(--ff-red) 22%, transparent); }
.ff-search input { flex: 1; min-width: 0; background: none; border: 0; outline: 0; color: inherit; font: inherit; font-size: .95rem; }
.ff-search button { display: grid; opacity: .6; }
.ff-sort { height: 50px; padding: 0 16px; border-radius: 999px; border: 1px solid var(--ff-border); background: var(--ff-surface); color: inherit; font: inherit; font-size: .88rem; }
.ff-pills-sticky { position: sticky; top: 66px; z-index: 20; margin: 8px 0 18px; padding: 10px 0; background: color-mix(in srgb, var(--ff-bg) 88%, transparent); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; }
.ff-pills-sticky::-webkit-scrollbar { display: none; }
.ff-pills-sticky button { flex: none; }
.ff-pills small { margin-left: 7px; opacity: .65; font-size: .72rem; }
.ff-cat-block { margin-top: 38px; }
.ff-cat-title { display: flex; align-items: center; gap: 16px; font-family: var(--ff-head), sans-serif; font-style: italic; font-size: clamp(1.4rem, 3vw, 2rem); font-weight: 800; margin: 0 0 18px; }
.ff-cat-title i { flex: 1; height: 2px; background: linear-gradient(90deg, var(--ff-red), transparent); }
.ff-grid { display: grid; gap: 18px; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); }
.ff-grid .ff-card-wrap { width: auto; }
@media (max-width: 600px) { .ff-grid { grid-template-columns: repeat(2, 1fr); gap: 10px; } }
.ff-empty-box { display: grid; justify-items: center; gap: 14px; text-align: center; padding: 56px 0; color: var(--ff-muted); }
.ff-empty-box svg { color: var(--ff-yellow); }

/* ===== Page histoire ===== */
.ff-story-grid { display: grid; gap: 56px; align-items: center; }
@media (min-width: 900px) { .ff-story-grid { grid-template-columns: 1fr 1fr; } }
.ff-photos-story { min-height: 380px; }
.ff-story-p { max-width: 56ch; margin-bottom: 28px; }
.ff-stats { list-style: none; padding: 0; margin: 80px 0 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 14px; }
.ff-stats li { padding: 26px 20px; border-radius: 20px; border: 1px solid var(--ff-border); background: var(--ff-surface); text-align: center; display: grid; gap: 4px; }
.ff-stats b { font-family: var(--ff-head), sans-serif; font-size: clamp(2rem, 5vw, 3rem); font-weight: 800; color: var(--ff-yellow); line-height: 1; }
.ff-stats span { color: var(--ff-muted); font-size: .85rem; }
.ff-values { list-style: none; padding: 0; margin: 28px 0 0; display: grid; gap: 14px; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); }
.ff-values li { padding: 28px; border-radius: 22px; border: 1px solid var(--ff-border); background: var(--ff-surface); }
.ff-values h3 { font-size: 1.15rem; font-weight: 700; margin: 16px 0 6px; }
.ff-values p { margin: 0; color: var(--ff-muted); line-height: 1.6; font-size: .92rem; }
.ff-band { text-align: center; padding: clamp(60px, 10vw, 120px) clamp(16px, 5vw, 64px); background: linear-gradient(120deg, var(--ff-red), color-mix(in srgb, var(--ff-red) 60%, #000)); color: var(--ff-red-ink); }
.ff-band .ff-h2 { color: inherit; }
.ff-band-cta { display: flex; gap: 12px; justify-content: center; flex-wrap: wrap; margin-top: 28px; }
.ff-band .ff-btn-line { color: #fff; border-color: rgba(255,255,255,.6) !important; }

/* ===== Galerie ===== */
.ff-wall-fig { cursor: zoom-in; }
.ff-more { display: flex; justify-content: center; margin-top: 56px; position: relative; z-index: 2; }
.ff-lightbox { position: fixed; inset: 0; z-index: 140; background: rgba(0,0,0,.94); display: grid; place-items: center; padding: 20px; }
.ff-lb-pic { width: min(92vw, 1100px); height: min(78vh, 760px); border-radius: 18px; overflow: hidden; cursor: grab; }
.ff-lb-pic .ff-img { object-fit: contain; background: #000; }
.ff-lb-arrow { position: absolute; top: 50%; width: 52px; height: 52px; margin-top: -26px; border-radius: 50%; display: grid; place-items: center; background: rgba(255,255,255,.12); color: #fff; backdrop-filter: blur(8px); transition: background .25s, transform .25s; z-index: 2; }
.ff-lb-arrow:hover { background: var(--ff-red); transform: scale(1.08); }
.ff-lb-l { left: clamp(8px, 3vw, 36px); }
.ff-lb-r { right: clamp(8px, 3vw, 36px); }
.ff-lb-count { position: absolute; bottom: 22px; left: 50%; transform: translateX(-50%); color: #fff; font-size: .85rem; letter-spacing: .1em; opacity: .8; }

/* ===== Avis ===== */
.ff-rgrid { display: grid; gap: 28px; align-items: start; }
@media (min-width: 900px) { .ff-rgrid { grid-template-columns: 340px 1fr; gap: 44px; } .ff-score { position: sticky; top: 90px; } }
.ff-score { padding: 30px; border-radius: 26px; border: 1px solid var(--ff-border); background: var(--ff-surface); display: grid; gap: 10px; justify-items: center; text-align: center; }
.ff-score-n { font-family: var(--ff-head), sans-serif; font-size: 4.6rem; font-weight: 800; line-height: 1; color: var(--ff-yellow); }
.ff-score-n small { font-size: 1.3rem; color: var(--ff-muted); margin-left: 4px; }
.ff-stars-lg { justify-content: center; }
.ff-score p { margin: 0; color: var(--ff-muted); font-size: .9rem; }
.ff-dist { list-style: none; padding: 0; margin: 14px 0 0; width: 100%; display: grid; gap: 8px; }
.ff-dist li { display: grid; grid-template-columns: 14px 14px 1fr 26px; align-items: center; gap: 8px; font-size: .82rem; }
.ff-dist svg { color: var(--ff-yellow); }
.ff-dist em { display: block; height: 8px; border-radius: 8px; background: var(--ff-border); overflow: hidden; }
.ff-dist em i { display: block; height: 100%; background: linear-gradient(90deg, var(--ff-yellow), var(--ff-red)); transform-origin: 0 50%; border-radius: 8px; }
.ff-dist small { color: var(--ff-muted); text-align: right; }
.ff-glass-gap { margin-top: 28px; }

/* ===== Localisation ===== */
.ff-loc-grid { display: grid; gap: 28px; margin-top: 40px; align-items: stretch; }
@media (min-width: 960px) { .ff-loc-grid { grid-template-columns: 1.25fr 1fr; gap: 44px; } }
.ff-loc-full .ff-loc-grid { margin-top: 0; }
.ff-map { position: relative; min-height: 380px; border-radius: 28px; overflow: hidden; border: 1px solid var(--ff-border); background: var(--ff-surface); box-shadow: 14px 14px 0 -2px color-mix(in srgb, var(--ff-yellow) 85%, transparent), 0 40px 80px -30px rgba(0,0,0,.6); }
.ff-map iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; z-index: 1; }
.ff[data-theme="dark"] .ff-map iframe { filter: invert(.92) hue-rotate(180deg) saturate(.8) contrast(.92); }
.ff-radar { position: absolute; inset: 0; display: grid; place-items: center; color: var(--ff-red); }
.ff-radar i { position: absolute; width: 90px; height: 90px; border-radius: 50%; border: 2px solid var(--ff-red); opacity: 0; animation: ff-ping 3s ease-out infinite; }
.ff-radar i:nth-child(2) { animation-delay: 1s; }
.ff-radar i:nth-child(3) { animation-delay: 2s; }
@keyframes ff-ping { 0% { transform: scale(.4); opacity: .8; } 100% { transform: scale(3.4); opacity: 0; } }
.ff-map-card { position: absolute; z-index: 3; left: 16px; bottom: 16px; right: 16px; max-width: 360px; display: flex; align-items: center; gap: 12px; padding: 12px 16px; border-radius: 16px; background: color-mix(in srgb, var(--ff-bg) 90%, transparent); backdrop-filter: blur(12px); border: 1px solid var(--ff-border); box-shadow: 0 14px 34px rgba(0,0,0,.35); }
.ff-map-card b { display: block; font-size: .95rem; }
.ff-map-card small { color: var(--ff-muted); font-size: .8rem; }
.ff-loc-info { display: grid; align-content: center; gap: 22px; }
.ff-loc-cards { list-style: none; padding: 0; margin: 0; display: grid; gap: 12px; }
.ff-loc-cards li { display: flex; gap: 16px; align-items: flex-start; padding: 18px; border-radius: 20px; border: 1px solid var(--ff-border); background: var(--ff-surface); transition: transform .35s, border-color .35s; }
.ff-loc-cards li:hover { transform: translateX(6px); border-color: var(--ff-red); }
.ff-loc-ic { flex: none; width: 46px; height: 46px; border-radius: 14px; display: grid; place-items: center; background: var(--ff-red); color: var(--ff-red-ink); }
.ff-loc-cards small { display: block; color: var(--ff-muted); font-size: .72rem; text-transform: uppercase; letter-spacing: .12em; margin-bottom: 3px; }
.ff-loc-cards span, .ff-loc-cards a { font-weight: 600; font-size: .95rem; line-height: 1.45; }
.ff-loc-cards a:hover { color: var(--ff-yellow); }
.ff-copy { display: inline-flex; align-items: center; gap: 6px; margin: 8px 0 0 0; padding: 5px 12px; border-radius: 999px; border: 1px solid var(--ff-border); font-size: .76rem; color: var(--ff-muted); transition: color .25s, border-color .25s; }
.ff-copy:hover { color: var(--ff-yellow); border-color: var(--ff-yellow); }
.ff-loc-cards li > div > .ff-copy { display: flex; width: max-content; }
.ff-loc-cta { display: flex; gap: 10px; flex-wrap: wrap; }

/* ===== Réservation ===== */
.ff-resa-hours { display: inline-flex; align-items: center; gap: 8px; margin: 18px 0 0; color: var(--ff-yellow); font-weight: 600; font-size: .92rem; }
.ff-steps-sec { padding-bottom: 20px; }
.ff-steps { list-style: none; padding: 0; margin: 0; display: grid; gap: 14px; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); counter-reset: s; }
.ff-steps li { position: relative; padding: 26px; border-radius: 22px; border: 1px solid var(--ff-border); background: var(--ff-surface); display: grid; gap: 6px; justify-items: start; }
.ff-steps .ff-step-n { position: absolute; top: 16px; right: 18px; font-family: var(--ff-head), sans-serif; font-size: 2.6rem; font-weight: 800; color: color-mix(in srgb, var(--ff-yellow) 40%, transparent); line-height: 1; }
.ff-steps small { color: var(--ff-muted); line-height: 1.5; }

/* ===== Commande ===== */
.ff-order { position: fixed; inset: 0; z-index: 100; background: var(--ff-bg); color: var(--ff-text); }
.ff-order::before { content: ""; position: absolute; inset: 0; background: radial-gradient(60% 45% at 85% 0%, color-mix(in srgb, var(--ff-red) 26%, transparent), transparent 70%), radial-gradient(50% 40% at 0% 100%, color-mix(in srgb, var(--ff-yellow) 12%, transparent), transparent 70%); pointer-events: none; }
.ff-order-scroll { position: absolute; inset: 0; overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; }
.ff-order-top { position: sticky; top: 0; z-index: 8; display: flex; align-items: center; gap: 14px; flex-wrap: wrap; justify-content: space-between; padding: 14px clamp(14px, 4vw, 48px); background: color-mix(in srgb, var(--ff-bg) 88%, transparent); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); border-bottom: 1px solid var(--ff-border); }
.ff-order-close { position: static; margin: 0; }
.ff-osteps { list-style: none; display: flex; gap: clamp(8px, 2vw, 22px); padding: 0; margin: 0; font-size: .82rem; font-weight: 600; color: var(--ff-muted); }
.ff-osteps li { display: flex; align-items: center; gap: 8px; }
.ff-osteps li span { width: 26px; height: 26px; border-radius: 50%; display: grid; place-items: center; border: 1px solid var(--ff-border); font-size: .75rem; transition: background .3s, color .3s, border-color .3s; }
.ff-osteps li.on { color: var(--ff-text); }
.ff-osteps li.on span { background: var(--ff-red); color: var(--ff-red-ink); border-color: var(--ff-red); }
.ff-osteps li.done span { background: var(--ff-yellow); color: #1a1100; border-color: var(--ff-yellow); }
@media (max-width: 520px) { .ff-osteps li { font-size: 0; gap: 0; } }
.ff-order-grid > * { min-width: 0; }
.ff-order-grid { position: relative; max-width: 1180px; margin: 0 auto; padding: 28px clamp(14px, 4vw, 48px) 60px; display: grid; gap: 26px; align-items: start; }
@media (min-width: 960px) { .ff-order-grid { grid-template-columns: minmax(0, 1fr) 380px; gap: 44px; } .ff-ticket { position: sticky; top: 84px; } }
.ff-order-h { font-family: var(--ff-head), sans-serif; font-style: italic; font-weight: 800; font-size: clamp(1.8rem, 4.4vw, 2.8rem); margin: 8px 0 22px; line-height: 1.1; }
.ff-olines { list-style: none; padding: 0; margin: 0; display: grid; gap: 12px; }
.ff-oline { display: flex; align-items: center; gap: 14px; padding: 12px; border-radius: 20px; border: 1px solid var(--ff-border); background: var(--ff-surface); overflow: hidden; }
.ff-oline-pic { flex: none; width: 86px; height: 86px; border-radius: 14px; overflow: hidden; display: block; }
.ff-oline-info { flex: 1; min-width: 0; display: grid; gap: 2px; }
.ff-oline-info b { font-size: .98rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ff-oline-info small { color: var(--ff-muted); }
.ff-oline-end { display: grid; justify-items: end; gap: 8px; }
.ff-oline-end strong { color: var(--ff-yellow); font-size: .98rem; white-space: nowrap; }
.ff-trash { color: var(--ff-muted); display: grid; padding: 6px; border-radius: 8px; transition: color .25s, background .25s; }
.ff-trash:hover { color: var(--ff-red); background: color-mix(in srgb, var(--ff-red) 12%, transparent); }
.ff-qty-sm { margin-top: 6px; gap: 10px; }
.ff-qty-sm button { width: 30px; height: 30px; }
.ff-qty-sm b { min-width: 22px; font-size: .95rem; }
.ff-upsell { margin-top: 34px; }
.ff-upsell h3 { font-size: 1rem; font-weight: 700; margin: 0 0 12px; }
.ff-upsell-rail { display: flex; gap: 12px; overflow-x: auto; padding: 4px 2px 12px; scrollbar-width: none; }
.ff-upsell-rail::-webkit-scrollbar { display: none; }
.ff-up { position: relative; flex: none; width: 148px; text-align: left; border-radius: 16px; border: 1px solid var(--ff-border); background: var(--ff-surface); overflow: hidden; display: grid; padding-bottom: 10px; transition: transform .3s, border-color .3s; }
.ff-up:hover { transform: translateY(-4px); border-color: var(--ff-red); }
.ff-up-pic { display: block; aspect-ratio: 4 / 3; overflow: hidden; }
.ff-up b { padding: 8px 10px 0; font-size: .82rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ff-up small { padding: 0 10px; color: var(--ff-yellow); font-weight: 700; font-size: .8rem; }
.ff-up-add { position: absolute; right: 8px; top: 8px; width: 30px; height: 30px; border-radius: 50%; background: var(--ff-red); color: var(--ff-red-ink); display: grid; place-items: center; box-shadow: 0 6px 14px rgba(0,0,0,.4); }
.ff-modes { display: grid; gap: 12px; grid-template-columns: 1fr 1fr; margin-bottom: 22px; }
.ff-modes.one { grid-template-columns: 1fr; }
.ff-modecard { display: grid; gap: 4px; justify-items: start; text-align: left; padding: 18px; border-radius: 20px; border: 1.5px solid var(--ff-border); background: var(--ff-surface); transition: border-color .3s, background .3s, transform .3s; }
.ff-modecard svg { color: var(--ff-red); margin-bottom: 4px; }
.ff-modecard small { color: var(--ff-muted); }
.ff-modecard.on { border-color: var(--ff-red); background: color-mix(in srgb, var(--ff-red) 12%, var(--ff-surface)); transform: translateY(-2px); }
.ff-fields { display: grid; gap: 14px; grid-template-columns: 1fr 1fr; }
@media (max-width: 560px) { .ff-fields { grid-template-columns: 1fr; } }
.ff-field { display: grid; gap: 6px; }
.ff-field-wide { grid-column: 1 / -1; }
.ff-field span { font-size: .76rem; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: var(--ff-muted); }
.ff-field input, .ff-field textarea { width: 100%; padding: 14px 16px; border-radius: 14px; border: 1.5px solid var(--ff-border); background: var(--ff-surface); color: inherit; font: inherit; font-size: .95rem; outline: 0; transition: border-color .25s, box-shadow .25s; resize: vertical; }
.ff-field input:focus, .ff-field textarea:focus { border-color: var(--ff-red); box-shadow: 0 0 0 4px color-mix(in srgb, var(--ff-red) 20%, transparent); }
.ff-geo { grid-column: 1 / -1; display: inline-flex; align-items: center; justify-content: center; gap: 10px; padding: 13px; border-radius: 14px; border: 1.5px dashed var(--ff-border); font-weight: 600; font-size: .88rem; transition: border-color .3s, color .3s, background .3s; }
.ff-geo:hover { border-color: var(--ff-yellow); }
.ff-geo.on { border-style: solid; border-color: #2bb673; color: #2bb673; background: color-mix(in srgb, #2bb673 10%, transparent); }
.ff-ticket-in { position: relative; padding: 24px 22px 34px; background: var(--ff-surface); border: 1px solid var(--ff-border); border-radius: 22px 22px 0 0; display: grid; gap: 8px; box-shadow: 0 30px 60px -30px rgba(0,0,0,.6); }
.ff-ticket-in::after { content: ""; position: absolute; left: -1px; right: -1px; bottom: -12px; height: 12px; background: linear-gradient(-45deg, transparent 8px, var(--ff-surface) 0) 0 0 / 16px 12px, linear-gradient(45deg, transparent 8px, var(--ff-surface) 0) 0 0 / 16px 12px; background-repeat: repeat-x; }
.ff-ticket-brand { margin: 0; text-align: center; font-family: var(--ff-head), sans-serif; font-weight: 800; font-size: 1.15rem; }
.ff-ticket-date { text-align: center; color: var(--ff-muted); margin-bottom: 8px; }
.ff-ticket-lines { list-style: none; padding: 12px 0; margin: 0; display: grid; gap: 8px; border-top: 1.5px dashed var(--ff-border); border-bottom: 1.5px dashed var(--ff-border); font-size: .88rem; }
.ff-ticket-lines li { display: flex; justify-content: space-between; gap: 12px; }
.ff-ticket-lines li.mut { color: var(--ff-muted); justify-content: center; }
.ff-ticket-lines b { white-space: nowrap; font-weight: 600; }
.ff-ticket-total { display: flex; justify-content: space-between; align-items: baseline; padding: 10px 0 6px; font-weight: 700; overflow: hidden; }
.ff-ticket-total strong { font-family: var(--ff-head), sans-serif; font-size: 1.6rem; color: var(--ff-yellow); }
.ff-ticket-cta { width: 100%; justify-content: center; }
.ff-ticket-cta:disabled { opacity: .5; cursor: not-allowed; box-shadow: none; }
.ff-ticket-back { display: inline-flex; align-items: center; justify-content: center; gap: 4px; padding: 8px; color: var(--ff-muted); font-size: .85rem; }
.ff-ticket-back:hover { color: var(--ff-text); }
.ff-ticket-note { margin: 4px 0 0; text-align: center; font-size: .76rem; color: var(--ff-muted); }
@media (max-width: 959px) {
  .ff-ticket { position: sticky; bottom: 0; z-index: 7; margin: 0 -14px -60px; }
  .ff-ticket-in { border-radius: 22px 22px 0 0; padding: 14px 16px 18px; }
  .ff-ticket-in::after { display: none; }
  .ff-ticket-lines, .ff-ticket-brand, .ff-ticket-date, .ff-ticket-note { display: none; }
  .ff-ticket-total { padding: 0 0 8px; }
}
.ff-track-hero { display: flex; align-items: center; gap: 20px; padding: 22px; border-radius: 24px; border: 1px solid var(--ff-border); background: var(--ff-surface); margin-bottom: 26px; }
.ff-track-hero b { font-size: 1.3rem; font-weight: 800; }
.ff-track-hero p { margin: 4px 0 0; color: var(--ff-muted); }
.ff-track-ic { flex: none; width: 84px; height: 84px; border-radius: 50%; display: grid; place-items: center; background: var(--ff-red); color: var(--ff-red-ink); box-shadow: 0 0 0 10px color-mix(in srgb, var(--ff-red) 20%, transparent); }
.ff-track-ic.bad { background: #555; box-shadow: none; }
.ff-track { position: relative; list-style: none; padding: 0; margin: 0 0 26px; display: grid; grid-template-columns: repeat(4, 1fr); }
.ff-track-line { position: absolute; left: 12.5%; right: 12.5%; top: 21px; height: 4px; border-radius: 4px; background: var(--ff-border); overflow: hidden; }
.ff-track-line i { display: block; height: 100%; background: linear-gradient(90deg, var(--ff-yellow), var(--ff-red)); transform-origin: 0 50%; }
.ff-track li { position: relative; display: grid; justify-items: center; gap: 8px; text-align: center; }
.ff-track li span { width: 46px; height: 46px; border-radius: 50%; display: grid; place-items: center; background: var(--ff-bg); border: 2px solid var(--ff-border); color: var(--ff-muted); transition: all .5s; }
.ff-track li small { font-size: .74rem; color: var(--ff-muted); font-weight: 600; }
.ff-track li.done span { background: var(--ff-yellow); border-color: var(--ff-yellow); color: #1a1100; }
.ff-track li.now span { background: var(--ff-red); border-color: var(--ff-red); color: var(--ff-red-ink); animation: ff-beat 1.4s ease-in-out infinite; }
.ff-track li.now small { color: var(--ff-text); }
@keyframes ff-beat { 0%, 100% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--ff-red) 55%, transparent); } 50% { box-shadow: 0 0 0 12px transparent; } }
.ff-hist { list-style: none; padding: 0; margin: 0 0 22px; display: grid; gap: 6px; font-size: .86rem; }
.ff-hist li { display: flex; justify-content: space-between; padding: 8px 14px; border-radius: 10px; background: var(--ff-surface); }
.ff-hist small { color: var(--ff-muted); }
.ff-onpay { padding: 22px; border-radius: 20px; border: 2px solid var(--ff-yellow); background: color-mix(in srgb, var(--ff-yellow) 14%, transparent); display: grid; gap: 10px; justify-items: start; box-shadow: 0 10px 30px color-mix(in srgb, var(--ff-yellow) 22%, transparent); }
.ff-onpay b { font-size: 1.15rem; }
.ff-onpay p { margin: 0; color: var(--ff-muted); line-height: 1.55; font-size: .92rem; }
.ff-onpay .ff-btn { width: 100%; justify-content: center; }
.ff-onpay-float { position: fixed; z-index: 69; left: 20px; bottom: 78px; display: inline-flex; align-items: center; gap: 8px; padding: 8px 14px; border-radius: 999px; background: var(--ff-yellow); color: #1a1100; font-weight: 700; font-size: .78rem; box-shadow: 0 10px 28px -8px rgba(0,0,0,.5); }
.ff-onpay-chip { display: flex; align-items: center; gap: 10px; margin: 0 auto 18px; width: fit-content; max-width: 100%; padding: 10px 16px; border-radius: 999px; border: 1.5px solid var(--ff-yellow); background: color-mix(in srgb, var(--ff-yellow) 12%, transparent); color: var(--ff-text); font-size: .88rem; line-height: 1.35; }
.ff-onpay-chip svg { flex: none; color: var(--ff-yellow); }
.ff-band .ff-onpay-chip { margin-bottom: 22px; }
.ff-ticket-online { display: flex; align-items: center; gap: 6px; margin: 10px 0 0; font-size: .78rem; opacity: .85; }
.ff-pay { padding: 20px; border-radius: 20px; border: 1.5px solid var(--ff-yellow); background: color-mix(in srgb, var(--ff-yellow) 10%, transparent); display: grid; gap: 10px; justify-items: start; }
.ff-pay p { margin: 0; color: var(--ff-muted); line-height: 1.6; font-size: .92rem; }
.ff-pay code { font-weight: 800; color: var(--ff-text); background: var(--ff-surface); padding: 2px 8px; border-radius: 6px; }
.ff-pay.ok { border-color: #2bb673; background: color-mix(in srgb, #2bb673 10%, transparent); display: flex; align-items: center; gap: 10px; color: #2bb673; }
.ff-pill-cart { position: fixed; z-index: 70; left: 20px; bottom: 20px; display: inline-flex; align-items: center; gap: 10px; padding: 14px 22px; border-radius: 999px; background: var(--ff-red); color: var(--ff-red-ink); font-weight: 700; font-size: .92rem; box-shadow: 0 16px 40px -10px var(--ff-red), 0 0 0 1px rgba(255,255,255,.12) inset; }
.ff-pill-n { display: grid; place-items: center; min-width: 24px; height: 24px; border-radius: 12px; background: var(--ff-yellow); color: #1a1100; font-size: .78rem; padding: 0 6px; }
@media (max-width: 640px) { .ff-pill-cart { left: 12px; right: 12px; justify-content: center; bottom: 14px; } .ff-pill-cart ~ * {} }

/* ===== Showreel / vidéo d'ambiance ===== */
.ff-reel { position: relative; overflow: hidden; background: var(--ff-bg2); }
.ff-reel-bg { position: absolute; inset: 0; opacity: .5; }
.ff-reel-bgv { width: 100%; height: 100%; object-fit: cover; filter: blur(34px) saturate(1.4); transform: scale(1.3); }
.ff-reel::after { content: ""; position: absolute; inset: 0; background: linear-gradient(180deg, var(--ff-bg) 0%, rgba(var(--ff-shade), .55) 30%, rgba(var(--ff-shade), .55) 70%, var(--ff-bg) 100%); pointer-events: none; }
.ff-reel-in { position: relative; z-index: 2; max-width: 1320px; margin: 0 auto; padding: clamp(64px, 10vw, 120px) clamp(16px, 5vw, 64px); display: grid; gap: 48px; align-items: center; justify-items: center; }
@media (min-width: 900px) { .ff-reel-in { grid-template-columns: 1.1fr 1fr; justify-items: stretch; } .ff-reel-phone { justify-self: center; } }
.ff-reel-copy { display: grid; gap: 4px; justify-items: start; }
.ff-reel-copy .ff-p { max-width: 46ch; margin-bottom: 24px; }
.ff-reel-phone { width: min(300px, 74vw); aspect-ratio: 9 / 16; border-radius: 34px; overflow: hidden; border: 6px solid #0b0b0b; box-shadow: 0 0 0 2px var(--ff-border), 16px 16px 0 -2px var(--ff-red), 0 50px 90px -30px rgba(0,0,0,.75); background: #000; }
.ff-reel-v { width: 100%; height: 100%; object-fit: cover; display: block; }
.ff-band { position: relative; overflow: hidden; }
.ff-band > *:not(.ff-band-v) { position: relative; z-index: 2; }
.ff-band-v { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: .22; mix-blend-mode: luminosity; z-index: 1; }

.ff-phero-fx { position: absolute; inset: 0; background: radial-gradient(70% 90% at 85% 100%, color-mix(in srgb, var(--ff-red) 55%, transparent), transparent 70%), radial-gradient(50% 60% at 10% 0%, color-mix(in srgb, var(--ff-yellow) 20%, transparent), transparent 70%), var(--ff-bg2); }
`;
