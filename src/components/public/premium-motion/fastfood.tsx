import { useEffect, useMemo, useRef, useState } from "react";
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
  groupByCategory,
} from "../shared";
import type { PublicMenuItem, TemplateProps, Theme } from "../shared";
import { useCart } from "../CartContext";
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

const IMG = "/premium-motion/fastfood";
const FONTS =
  "https://fonts.googleapis.com/css2?family=Poppins:ital,wght@0,400;0,500;0,600;0,700;0,800;1,700;1,800;1,900&family=Kaushan+Script&display=swap";

const lum = (hex: string) => {
  let h = hex.replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h, 16);
  return 0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
};

const fcfa = (n: number) => `${new Intl.NumberFormat("fr-FR").format(n)} FCFA`;

/* ---------- petites briques ---------- */

function Line({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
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
function Swoosh({ delay = 0, color }: { delay?: number; color: string }) {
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

function Tag({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <Appear y={16}>
      <span className="ff-tag">
        {icon}
        {children}
      </span>
    </Appear>
  );
}

function Slashes({ className }: { className?: string }) {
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

function FoodPic({ path, alt, fallback }: { path: string | null | undefined; alt: string; fallback?: string }) {
  if (path && path.trim()) return <StorageImage path={path} alt={alt} className="ff-img" />;
  if (fallback) return <img src={fallback} alt={alt} className="ff-img" loading="lazy" decoding="async" />;
  return (
    <div className="ff-img ff-noimg" role="img" aria-label={alt}>
      <Sandwich size={46} strokeWidth={1.6} />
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

type Pt = { x: number; y: number };
type WallPhoto = { src?: string | null; fallback?: string; alt: string };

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
          src={HERO_SLIDES[prev].src}
          style={{ objectPosition: HERO_SLIDES[prev].pos, transform: "scale(1.07)" }}
          alt=""
        />
      )}
      <motion.img
        key={`c${i}`}
        className="ff-slide"
        src={cur.src}
        alt=""
        decoding="async"
        style={{ objectPosition: cur.pos }}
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

function PhotoWall({
  photos,
  videos,
  reduced,
}: {
  photos: WallPhoto[];
  videos: { id: string; image_url: string }[];
  reduced: boolean;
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
      <Tag icon={<Heart size={14} />}>Galerie</Tag>
      <h2 className="ff-h2">
        <Line>Ça donne faim,&nbsp;</Line>
        <Line delay={0.1}>
          <em className="ff-yellow">rien qu'à les voir</em>
        </Line>
      </h2>
      <div className="ff-wall-grid">
        {[0, 1, 2].map((c) => (
          <motion.div key={c} className="ff-wall-col" style={{ y: ys[c] }}>
            {photos
              .filter((_, n) => n % 3 === c)
              .map((ph, n) => (
                <motion.div
                  key={`${c}-${n}`}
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

function DishCard({
  d,
  i,
  onOpen,
  onAdd,
  popped,
}: {
  d: PublicMenuItem;
  i: number;
  onOpen: (d: PublicMenuItem, pt: Pt) => void;
  onAdd: (d: PublicMenuItem) => void;
  popped: boolean;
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
          </div>
        </div>
      </TiltCard>
    </motion.article>
  );
}

function MenuSection({
  menu,
  onOpen,
  onAdd,
  poppedId,
}: {
  menu: PublicMenuItem[];
  onOpen: (d: PublicMenuItem, pt: Pt) => void;
  onAdd: (d: PublicMenuItem) => void;
  poppedId: string | null;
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
          <button className="ff-btn ff-btn-line" onClick={() => setAll((s) => !s)}>
            {all ? "Voir en carrousel" : "Voir tout le menu"} <ArrowRight size={16} />
          </button>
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
              <DishCard key={d.id} d={d} i={i} onOpen={onOpen} onAdd={onAdd} popped={poppedId === d.id} />
            ))}
          </AnimatePresence>
        </div>
      </div>
      {!rows.length && <p className="ff-empty">Le menu arrive très bientôt.</p>}
    </section>
  );
}

/* ---------- Template ---------- */

type Palette = Record<string, string>;

function palette(light: boolean): Palette {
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

export function TplMotionFastfood(props: TemplateProps) {
  return (
    <SmoothScroll>
      <FastfoodInner {...props} />
    </SmoothScroll>
  );
}

const SECTION_BY_VIEW: Record<string, string> = {
  menu: "#menu",
  experience: "#apropos",
  avis: "#avis",
  reservation: "#reservation",
};

function FastfoodInner({ restaurant, menu, reviews, gallery, videos, view }: TemplateProps) {
  const reduced = useReducedMotion();
  const scroller = useSmoothScrollApi();
  const cart = useCart();
  const [light, setLight] = useState(false);
  const [solid, setSolid] = useState(false);
  const [mob, setMob] = useState(false);
  const [active, setActive] = useState("accueil");
  const [openDish, setOpenDish] = useState<{ dish: PublicMenuItem; pt: Pt } | null>(null);
  const [poppedId, setPoppedId] = useState<string | null>(null);
  const [video, setVideo] = useState(false);

  const pal = useMemo(() => palette(light), [light]);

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
      if (localStorage.getItem("ff-theme") === "light") setLight(true);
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
    const ids = ["accueil", "apropos", "menu", "avis", "reservation"];
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-45% 0px -50% 0px" },
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const target = view ? SECTION_BY_VIEW[view] : null;
    if (!target) return;
    const t = setTimeout(() => scroller.scrollTo(target, -70), 1500);
    return () => clearTimeout(t);
  }, [view, scroller]);

  const go = (id: string) => {
    setMob(false);
    scroller.scrollTo(id, id === "#accueil" ? 0 : -70);
  };

  const onAdd = (d: PublicMenuItem) => {
    if (!cart) {
      setOpenDish({ dish: d, pt: { x: window.innerWidth / 2, y: window.innerHeight / 2 } });
      return;
    }
    cart.addItem(d.id);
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

  const slides = useHeroSlides(reduced);
  const wall: WallPhoto[] = [
    ...gallery.slice(0, 9).map((g, k) => ({ src: g.image_url, alt: `Photo ${k + 1} de ${restaurant.name}` })),
    ...["plat", "mangeur", "gros-plan", "boisson", "salle", "chef"].map((n) => ({ src: null, fallback: `${IMG}/${n}.webp`, alt: "Ambiance et plats" })),
  ].slice(0, 9);
  const mixes = Array.from(new Set(available.map((m) => m.category.toUpperCase()))).slice(0, 5);
  const ticker = mixes.length ? mixes : ["BURGERS", "GRILLADES", "FRITES", "BOISSONS"];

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

  const cssVars = { ...pal, "--ff-head": "'Poppins'" } as CSSProperties;

  const navItems: [string, string, string][] = [
    ["accueil", "#accueil", "Accueil"],
    ["apropos", "#apropos", "À propos"],
    ["menu", "#menu", "Menu"],
    ["reservation", "#reservation", "Réservation"],
  ];

  return (
    <div className="ff" style={cssVars} data-theme={light ? "light" : "dark"}>
      <link rel="stylesheet" href={FONTS} />
      <style>{CSS}</style>

      <IntroCurtain name={restaurant.name} bg={pal["--ff-red"]} ink={pal["--ff-red-ink"]} accent={pal["--ff-yellow"]} />
      <ScrollProgress color={pal["--ff-yellow"]} />

      {/* Navigation */}
      <header className={`ff-nav${solid ? " solid" : ""}`}>
        <button className="ff-logo" onClick={() => go("#accueil")} aria-label={restaurant.name}>
          {restaurant.logo_url ? (
            <StorageImage path={restaurant.logo_url} alt={restaurant.name} className="ff-logo-img" />
          ) : (
            <span className="ff-logo-mark">
              <Sandwich size={22} />
            </span>
          )}
          <span className="ff-logo-name">{restaurant.name}</span>
        </button>
        <nav className="ff-links" aria-label="Navigation principale">
          {navItems.map(([id, href, label]) => (
            <button key={id} className={active === id ? "on" : ""} onClick={() => go(href)}>
              {label}
              {active === id && <motion.i layoutId="ff-nav-ul" className="ff-ul" />}
            </button>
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
          <Magnetic strength={0.2}>
            <button className="ff-btn ff-btn-red ff-btn-sm" onClick={() => go("#reservation")}>
              <CalendarDays size={16} /> <span className="ff-hide-s">Réserver une table</span>
              <span className="ff-show-s">Réserver</span>
            </button>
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
            {navItems.map(([id, href, label], i) => (
              <motion.button
                key={id}
                onClick={() => go(href)}
                initial={{ y: 40, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.2 + i * 0.07 }}
              >
                {label}
              </motion.button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      <main>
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
                  <button className="ff-btn ff-btn-red ff-btn-lg" onClick={() => go("#reservation")}>
                    <UtensilsCrossed size={18} /> Réserver maintenant <ArrowRight size={18} />
                  </button>
                </Magnetic>
                {videos && videos.length > 0 ? (
                  <button className="ff-play" onClick={() => setVideo(true)}>
                    <span className="ff-play-dot">
                      <Play size={18} fill="currentColor" />
                    </span>
                    Voir la vidéo
                  </button>
                ) : (
                  <button className="ff-play" onClick={() => go("#menu")}>
                    <span className="ff-play-dot">
                      <ArrowRight size={18} />
                    </span>
                    Voir la carte
                  </button>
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
                  <button className="ff-btn ff-btn-red" onClick={() => go("#plateau")}>
                    Découvrir notre histoire <ArrowRight size={16} />
                  </button>
                </Magnetic>
              </Appear>
            </div>
          </div>
          <motion.div className="ff-bigburger" style={{ y: bigBurgerY, rotate: bigBurgerR }} aria-hidden>
            <img src={`${IMG}/burger-gros.webp`} alt="" loading="lazy" decoding="async" />
          </motion.div>
        </section>

        <Marquee items={ticker} className="ff-ticker" speed={26} />

        {/* ===== Burger au scroll ===== */}
        <TrayBuilder reduced={reduced} onMenu={() => go("#menu")} />

        {/* ===== Carte ===== */}
        <MenuSection
          menu={menu}
          onOpen={(d, pt) => setOpenDish({ dish: d, pt })}
          onAdd={onAdd}
          poppedId={poppedId}
        />

        {/* ===== Galerie ===== */}
        <PhotoWall photos={wall} videos={videos ?? []} reduced={reduced} />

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
        </section>

        {/* ===== Réservation ===== */}
        <section id="reservation" className="ff-resa">
          <div className="ff-resa-bg" aria-hidden>
            <FoodPic path={null} alt="" fallback={`${IMG}/salle.webp`} />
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
                <AdvancedReservationForm
                  restaurantId={restaurant.id}
                  restaurantName={restaurant.name}
                  theme={theme}
                  waLink={waHref}
                />
              </div>
            </Appear>
          </div>
        </section>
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
            {navItems.map(([id, href, label]) => (
              <button key={id} onClick={() => go(href)}>
                {label}
              </button>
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
              setTimeout(() => go("#reservation"), 450);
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
`;
