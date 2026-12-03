import { useEffect, useMemo, useRef, useState } from "react";
import { m as mu, isOverridden, ps } from "@/lib/template-media";
import type { CSSProperties, ReactNode } from "react";
import { AnimatePresence, motion, useInView, useMotionValueEvent, useScroll, useTransform } from "motion/react";
import { ArrowRight, CakeSlice, CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, Clock, Coffee, Heart, MapPin, Phone, Play, Plus, Star, Users } from "lucide-react";
import { AdvancedReservationForm, groupByCategory } from "../shared";
import type { PublicMenuItem, TemplateProps, Theme } from "../shared";
import { Appear, CountUp, SmoothScroll, useReducedMotion } from "../motion/kit";
import { FastfoodShell, FoodPic, Line, PageHero, fcfa, lum, viewHref } from "./fastfood";
import type { FFSkin, HomeCtx, Palette, Pt } from "./fastfood";

/* ============================================================
   Premium « Délice Café » : café et pâtisserie, clair et chaleureux
   Crème, bordeaux et caramel. Formes organiques, ardoise à onglets,
   stories vidéo, vitrine interactive, journée pilotée par le soleil.
   ============================================================ */

const FONTS =
  "https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=Kaushan+Script&family=Nunito:wght@400;500;600;700;800&display=swap";

const M = "/premium-motion/cafe";
const P = {
  convive: `${M}/convive.webp`,
  salle: `${M}/salle.webp`,
  chef: `${M}/chef.webp`,
  tartes: `${M}/tartes.webp`,
  glace: `${M}/glace.webp`,
  salon: `${M}/salon.webp`,
  latte: `${M}/latte.webp`,
  croissants: `${M}/croissants.webp`,
  gateau: `${M}/gateau.webp`,
  macarons: `${M}/macarons.webp`,
  vitrine: `${M}/vitrine.webp`,
  visage: `${M}/visage.webp`,
  fenetre: `${M}/fenetre.webp`,
};
const DISH_FALLBACK = [P.latte, P.croissants, P.gateau, P.macarons, P.glace, P.tartes];
const PAGE_PHOTO: Record<string, string> = {
  "plat.webp": P.gateau,
  "table.webp": P.fenetre,
  "gros-plan.webp": P.latte,
  "mangeur.webp": P.visage,
  "salle.webp": P.salle,
};
const CLIPS = [
  { id: "verse", t: "Le café versé", s: "Chaud, parfumé, moulu à la minute" },
  { id: "grain", t: "Le grain", s: "Arabica sélectionné, torréfié avec soin" },
  { id: "chocolat", t: "Le chocolat", s: "Nos gâteaux, nappés à la main" },
  { id: "parts", t: "La part", s: "Un instant pour soi, une fourchette à la fois" },
];

function palette(light: boolean): Palette {
  const base: Palette = light
    ? {
        "--ff-bg": "#fff5e6",
        "--ff-bg2": "#fbe8cc",
        "--ff-surface": "#ffffff",
        "--ff-text": "#3b1510",
        "--ff-muted": "#7d5b4d",
        "--ff-border": "rgba(124,22,24,0.16)",
        "--ff-shade": "255, 245, 230",
      }
    : {
        "--ff-bg": "#1d0e0a",
        "--ff-bg2": "#27120c",
        "--ff-surface": "#331810",
        "--ff-text": "#f9ead6",
        "--ff-muted": "#cdb29e",
        "--ff-border": "rgba(230,137,28,0.25)",
        "--ff-shade": "29, 14, 10",
      };
  const red = light ? "#7c1618" : "#a3202a";
  return {
    ...base,
    "--ff-red": red,
    "--ff-red-ink": lum(red) > 160 ? "#141414" : "#ffffff",
    "--ff-yellow": light ? "#e6891c" : "#f0a03a",
  };
}

/* ---------- briques ---------- */

function Bean({ size = 26, className, style }: { size?: number; className?: string; style?: CSSProperties }) {
  return (
    <svg className={className} style={style} width={size} height={size} viewBox="0 0 40 40" aria-hidden>
      <ellipse cx="20" cy="20" rx="12" ry="17" transform="rotate(35 20 20)" fill="currentColor" />
      <path d="M12 8 C22 16 16 24 28 32" stroke="rgba(255,245,230,.7)" strokeWidth="2.4" fill="none" strokeLinecap="round" />
    </svg>
  );
}

function Title({ script, children, className }: { script?: string; children: ReactNode; className?: string }) {
  return (
    <h2 className={`cf-h2 ${className ?? ""}`}>
      {script && <span className="cf-script">{script}</span>}
      <span className="cf-serif">{children}</span>
    </h2>
  );
}

function Clip({ id, className }: { id: string; className?: string }) {
  const ref = useRef<HTMLVideoElement | null>(null);
  const inView = useInView(ref, { amount: 0.3 });
  const reduced = useReducedMotion();
  useEffect(() => {
    const v = ref.current;
    if (!v || reduced) return;
    if (inView) void v.play().catch(() => undefined);
    else v.pause();
  }, [inView, reduced]);
  return <video ref={ref} className={className} src={mu(`${M}/${id}.mp4`)} poster={isOverridden(`${M}/${id}.mp4`) ? undefined : mu(`${M}/${id}.webp`)} muted loop playsInline preload="metadata" aria-hidden />;
}

function VBg({ id, wash = 84 }: { id: string; wash?: number }) {
  return (
    <div className="cf-vbg" aria-hidden style={{ ["--w" as string]: `${wash}%` }}>
      <Clip id={id} className="cf-fill" />
      <span className="cf-vbg-wash" />
    </div>
  );
}

/* ---------- intro : la tasse se remplit ---------- */

function CfIntro({ name }: { name: string }) {
  const reduced = useReducedMotion();
  const [out, setOut] = useState(false);
  const [gone, setGone] = useState(false);
  useEffect(() => {
    if (reduced) return;
    const a = setTimeout(() => setOut(true), 2500);
    const b = setTimeout(() => setGone(true), 3800);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [reduced]);
  if (reduced || gone) return null;
  return (
    <motion.div className="cf-intro" aria-hidden initial={{ clipPath: "circle(150% at 50% 50%)" }} animate={{ clipPath: out ? "circle(0% at 50% 50%)" : "circle(150% at 50% 50%)" }} transition={{ duration: 1.2, ease: [0.76, 0, 0.24, 1] }} style={{ pointerEvents: out ? "none" : "auto" }}>
      <div className="cf-intro-c">
        <svg viewBox="0 0 160 150" className="cf-cup">
          <defs>
            <clipPath id="cf-cupclip">
              <path d="M32 52 H112 V82 C112 106 96 120 72 120 C48 120 32 106 32 82 Z" />
            </clipPath>
          </defs>
          <g clipPath="url(#cf-cupclip)">
            <motion.rect x="28" width="90" height="80" fill="#e6891c" initial={{ y: 122 }} animate={{ y: 60 }} transition={{ duration: 1.6, delay: 0.3, ease: "easeInOut" }} />
          </g>
          <motion.path d="M32 52 H112 V82 C112 106 96 120 72 120 C48 120 32 106 32 82 Z" fill="none" stroke="#fff5e6" strokeWidth="3" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.1 }} />
          <motion.path d="M112 60 H124 C138 60 138 90 116 90" fill="none" stroke="#fff5e6" strokeWidth="3" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.8, delay: 0.5 }} />
          <motion.path d="M16 130 H128" stroke="#fff5e6" strokeWidth="3" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.7, delay: 0.2 }} />
          {[52, 72, 92].map((x, i) => (
            <motion.path key={x} d={`M${x} 40 C${x - 8} 30 ${x + 8} 22 ${x} 10`} fill="none" stroke="#fff5e6" strokeWidth="2.4" strokeLinecap="round" initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: [0, 1, 1], opacity: [0, 0.9, 0], y: [6, -6, -14] }} transition={{ duration: 1.6, delay: 1.5 + i * 0.18, repeat: 1 }} />
          ))}
        </svg>
        <motion.b initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.3, duration: 0.8 }}>
          {name}
        </motion.b>
        <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.7, duration: 0.8 }}>
          Un goût de bonheur
        </motion.span>
      </div>
    </motion.div>
  );
}

/* ---------- hero ---------- */

function CfHero({ c }: { c: HomeCtx }) {
  const { restaurant, rating, reviews, sub, reduced } = c;
  const ref = useRef<HTMLElement | null>(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const yBlob = useTransform(p, [0, 1], ["0%", reduced ? "0%" : "12%"]);
  const yBean1 = useTransform(p, [0, 1], [0, reduced ? 0 : -140]);
  const yBean2 = useTransform(p, [0, 1], [0, reduced ? 0 : -60]);
  const rot = useTransform(p, [0, 1], [0, reduced ? 0 : 90]);
  const words = restaurant.name.trim().split(/\s+/);
  const last = words.length > 1 ? words[words.length - 1] : "";
  const head = words.length > 1 ? words.slice(0, -1).join(" ") : words[0];
  const raw = restaurant.hero_title?.trim();
  const tag = raw && raw.length <= 40 ? raw : "Café, pâtisserie & bonne humeur";
  const d = 2.6;
  return (
    <section id="accueil" ref={ref} className="cf-hero">
      <VBg id="verse" wash={42} />
      <span className="cf-bg-blob cf-bg-blob-a" aria-hidden />
      <span className="cf-bg-blob cf-bg-blob-b" aria-hidden />
      <motion.span className="cf-bean cf-bean-1" style={{ y: yBean1, rotate: rot }} aria-hidden>
        <Bean size={34} />
      </motion.span>
      <motion.span className="cf-bean cf-bean-2" style={{ y: yBean2, rotate: rot }} aria-hidden>
        <Bean size={22} />
      </motion.span>
      <motion.span className="cf-bean cf-bean-3" style={{ y: yBean1 }} aria-hidden>
        <Bean size={28} />
      </motion.span>
      <div className="cf-hero-in">
        <div className="cf-hero-copy">
          <motion.p className="cf-script cf-hello" initial={{ opacity: 0, x: -30, rotate: -3 }} animate={{ opacity: 1, x: 0, rotate: -3 }} transition={{ delay: d, duration: 0.9, ease: [0.16, 1, 0.3, 1] }}>
            Bienvenue chez
          </motion.p>
          <h1 className="cf-name">
            <Line delay={d + 0.15}>
              {head}
              {last && <em> {last}</em>}
            </Line>
          </h1>
          <motion.p className="cf-script cf-tag" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: d + 0.5, duration: 0.9 }}>
            {tag}
          </motion.p>
          <motion.svg className="cf-squig" viewBox="0 0 240 14" aria-hidden initial={{ pathLength: 0 }} animate={{ pathLength: 1 }}>
            <motion.path d="M2 9 C40 2 80 14 120 7 S200 4 238 8" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: d + 0.8, duration: 1 }} />
          </motion.svg>
          <Appear delay={d + 0.9} y={14}>
            <p className="cf-lead">{sub}</p>
          </Appear>
          <Appear delay={d + 1} y={14}>
            <div className="cf-cta">
              <a className="ff-btn ff-btn-red ff-btn-lg" href={viewHref("menu")}>
                <Coffee size={17} /> Découvrir notre menu <ArrowRight size={16} />
              </a>
              <a className="cf-play" href={viewHref("experience")}>
                <span>
                  <Play size={16} fill="currentColor" />
                </span>
                Notre univers
              </a>
            </div>
          </Appear>
          {reviews.length > 0 && (
            <Appear delay={d + 1.15} y={12}>
              <p className="cf-proof">
                <span className="ff-stars" aria-hidden>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} size={14} fill="currentColor" style={{ opacity: i < Math.round(rating ?? 0) ? 1 : 0.25 }} />
                  ))}
                </span>
                <b>{(rating ?? 0).toFixed(1)}</b> · {reviews.length} avis gourmands
              </p>
            </Appear>
          )}
        </div>
        <div className="cf-hero-art">
          <motion.div className="cf-blob" style={{ y: yBlob }} initial={{ scale: 0.6, opacity: 0, rotate: -8 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} transition={{ delay: d, duration: 1.3, ease: [0.16, 1, 0.3, 1] }}>
            <img src={mu(P.convive)} alt="Un client savoure son café et sa part de gâteau" style={{ objectPosition: ps(P.convive, "35% 40%") }} />
          </motion.div>
          <motion.div className="cf-porthole" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: d + 0.7, duration: 0.9, type: "spring", bounce: 0.4 }}>
            <Clip id="chocolat" className="cf-fill" />
            <span className="cf-ring" aria-hidden />
          </motion.div>
          <motion.span className="cf-note cf-script" initial={{ opacity: 0, y: 10, rotate: -6 }} animate={{ opacity: 1, y: 0, rotate: -6 }} transition={{ delay: d + 1.1, duration: 0.8 }}>
            Un goût de bonheur...
          </motion.span>
        </div>
      </div>
      <svg className="cf-wave" viewBox="0 0 1440 90" preserveAspectRatio="none" aria-hidden>
        <path d="M0 40 C240 90 480 0 720 36 S1200 86 1440 30 V90 H0 Z" fill="var(--ff-bg2)" />
      </svg>
    </section>
  );
}

/* ---------- bandeau défilant au scroll ---------- */

function Strip() {
  const { scrollY } = useScroll();
  const x = useTransform(scrollY, [0, 6000], [0, -1500]);
  const items = ["Café", "Pâtisserie", "Viennoiseries", "Boissons fraîches", "Faits maison"];
  return (
    <div className="cf-strip" aria-hidden>
      <motion.div className="cf-strip-t" style={{ x }}>
        {Array.from({ length: 6 }).flatMap((_, k) =>
          items.map((t) => (
            <span key={`${k}-${t}`}>
              {t} <Bean size={18} />
            </span>
          )),
        )}
      </motion.div>
    </div>
  );
}

/* ---------- spécialités : ardoise à onglets ---------- */

function Board({ menu, onOpen, onAdd, canAdd }: { menu: PublicMenuItem[]; onOpen: (d: PublicMenuItem, pt: Pt) => void; onAdd: (d: PublicMenuItem) => void; canAdd: boolean }) {
  const groups = useMemo(() => groupByCategory(menu).slice(0, 5), [menu]);
  const [tab, setTab] = useState(0);
  if (groups.length === 0) return null;
  const [, items] = groups[Math.min(tab, groups.length - 1)];
  return (
    <section id="carte" className="cf-board">
      <div className="cf-board-in">
        <div className="cf-board-head">
          <Title script="Nos">Spécialités</Title>
          <p className="cf-sub">Une explosion de saveurs à chaque bouchée.</p>
          <a className="ff-btn ff-btn-line" href={viewHref("menu")}>
            Voir tout le menu <ArrowRight size={15} />
          </a>
        </div>
        <div className="cf-board-main">
          <div className="cf-tabs" role="tablist">
            {groups.map(([cat], k) => (
              <button key={cat} role="tab" aria-selected={k === tab} className={k === tab ? "on" : ""} onClick={() => setTab(k)}>
                {k === tab && <motion.span layoutId="cf-tab" className="cf-tab-bg" transition={{ type: "spring", bounce: 0.25, duration: 0.5 }} />}
                <span>{cat}</span>
              </button>
            ))}
          </div>
          <AnimatePresence mode="wait">
            <motion.ul key={tab} className="cf-cards" initial="h" animate="s" exit="x" variants={{ h: {}, s: { transition: { staggerChildren: 0.08 } }, x: { transition: { staggerChildren: 0.03 } } }}>
              {items.slice(0, 4).map((d, i) => (
                <motion.li key={d.id} variants={{ h: { opacity: 0, y: 40, scale: 0.92 }, s: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] } }, x: { opacity: 0, y: -16, transition: { duration: 0.2 } } }}>
                  <button className="cf-card" onClick={(e) => onOpen(d, { x: e.clientX, y: e.clientY })} aria-label={`Voir ${d.name}`}>
                    <FoodPic path={d.image_url} alt={d.name} fallback={DISH_FALLBACK[(tab + i) % DISH_FALLBACK.length]} />
                    <span className="cf-card-cap">
                      <b>{d.name}</b>
                      <em>{fcfa(d.price)}</em>
                    </span>
                  </button>
                  {canAdd && (
                    <button className="cf-card-add" onClick={() => onAdd(d)} aria-label={`Ajouter ${d.name}`}>
                      <Plus size={16} />
                    </button>
                  )}
                </motion.li>
              ))}
            </motion.ul>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}

/* ---------- stories vidéo ---------- */

function Stories({ reduced }: { reduced: boolean }) {
  const ref = useRef<HTMLElement | null>(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const k = reduced ? 0 : 1;
  const ya = useTransform(p, [0, 1], [50 * k, -50 * k]);
  const yb = useTransform(p, [0, 1], [-30 * k, 60 * k]);
  const ys = [ya, yb, ya, yb];
  return (
    <section ref={ref} className="cf-stories">
      <div className="cf-stories-in">
        <div className="cf-stories-head">
          <Title script="Pour les yeux," className="cf-on-dark">
            d'abord
          </Title>
          <p className="cf-sub cf-sub-l">Quelques secondes de gourmandise, directement de notre comptoir.</p>
        </div>
        <ul className="cf-clips">
          {CLIPS.map((c, i) => (
            <motion.li key={c.id} style={{ y: ys[i], rotate: i % 2 ? 2 : -2 }} initial={reduced ? false : { opacity: 0, scale: 0.9 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true, amount: 0.2 }} transition={{ delay: i * 0.1, duration: 0.8, ease: [0.16, 1, 0.3, 1] }} whileHover={{ rotate: 0, scale: 1.03 }}>
              <Clip id={c.id} className="cf-fill" />
              <span className="cf-clip-shade" />
              <div className="cf-clip-t">
                <span className="cf-bars" aria-hidden>
                  <i />
                  <i />
                  <i />
                </span>
                <b>{c.t}</b>
                <small>{c.s}</small>
              </div>
            </motion.li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ---------- notre univers ---------- */

function clip(s: string, max: number) {
  if (s.length <= max) return s;
  const cut = s.slice(0, max);
  return cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:.\s]+$/, "") + ".";
}

function Univers({ about, stats, name }: { about: string; stats: HomeCtx["stats"]; name: string }) {
  const perks = [
    { i: <Coffee size={22} />, t: "Café de qualité", s: "100% Arabica" },
    { i: <CakeSlice size={22} />, t: "Pâtisseries artisanales", s: "Faites maison" },
    { i: <Heart size={22} />, t: "Ambiance chaleureuse", s: "et conviviale" },
  ];
  return (
    <div className="cf-univ-wrap">
    <VBg id="parts" wash={48} />
    <section className="cf-univ">
      <motion.div className="cf-univ-ph" initial={{ opacity: 0, x: -60 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, amount: 0.3 }} transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}>
        <img src={mu(P.chef)} alt="Le pâtissier dresse un gâteau" loading="lazy" style={{ objectPosition: ps(P.chef) }} />
      </motion.div>
      <div className="cf-univ-t">
        <Title script="Notre">Univers</Title>
        <Appear delay={0.15} y={16}>
          <p className="cf-p">{clip(about || `Plus qu'un café, ${name} est un lieu de partage, où la gourmandise rime avec convivialité.`, 260)}</p>
        </Appear>
        <ul className="cf-perks">
          {perks.map((p, k) => (
            <motion.li key={p.t} initial={{ opacity: 0, x: 30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, amount: 0.6 }} transition={{ delay: k * 0.12, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}>
              <span>{p.i}</span>
              <div>
                <b>{p.t}</b>
                <small>{p.s}</small>
              </div>
            </motion.li>
          ))}
        </ul>
        <ul className="cf-stats">
          {stats.slice(0, 4).map((s) => (
            <li key={s.label}>
              <b>
                <CountUp to={s.n} decimals={s.dec ?? 0} />
                {s.suffix}
              </b>
              <span>{s.label}</span>
            </li>
          ))}
        </ul>
        <a className="ff-btn ff-btn-red" href={viewHref("experience")}>
          En savoir plus <ArrowRight size={15} />
        </a>
      </div>
    </section>
    </div>
  );
}

/* ---------- la vitrine : points interactifs ---------- */

const SPOTS = [
  { x: 13, y: 52, t: "Viennoiseries", s: "Croissants dorés, chaque matin" },
  { x: 49, y: 41, t: "Gâteaux entiers", s: "À partager, sur commande" },
  { x: 56, y: 60, t: "Tartes et entremets", s: "Fruits frais, crème légère" },
  { x: 76, y: 58, t: "Petites douceurs", s: "Pour accompagner votre café" },
];

function Vitrine({ reduced }: { reduced: boolean }) {
  const ref = useRef<HTMLElement | null>(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(p, [0, 1], ["-8%", reduced ? "-8%" : "8%"]);
  const [on, setOn] = useState(0);
  const [hold, setHold] = useState(false);
  useEffect(() => {
    if (reduced || hold) return;
    const t = setInterval(() => setOn((v) => (v + 1) % SPOTS.length), 3200);
    return () => clearInterval(t);
  }, [reduced, hold]);
  return (
    <section ref={ref} className="cf-vit">
      <motion.img className="cf-vit-img" src={mu(P.vitrine)} alt="La vitrine de pâtisseries" style={{ y, scale: 1.14, objectPosition: ps(P.vitrine) }} loading="lazy" />
      <span className="cf-vit-shade" />
      <div className="cf-vit-t">
        <Title script="La" className="cf-on-dark">
          vitrine
        </Title>
        <p className="cf-sub cf-sub-l">Touchez un point pour découvrir ce qui vous attend au comptoir.</p>
      </div>
      <div className="cf-spots" onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)}>
        {SPOTS.map((s, i) => (
          <button key={s.t} className={`cf-spot ${i === on ? "on" : ""}`} style={{ left: `${s.x}%`, top: `${s.y}%` }} onClick={() => setOn(i)} onMouseEnter={() => setOn(i)} aria-label={s.t}>
            <i />
            <AnimatePresence>
              {i === on && (
                <motion.span className="cf-spot-card" initial={{ opacity: 0, y: 10, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ duration: 0.35 }}>
                  <b>{s.t}</b>
                  <small>{s.s}</small>
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        ))}
      </div>
    </section>
  );
}

/* ---------- une journée : le soleil traverse l'écran ---------- */

const MOMENTS = [
  { h: "7h", t: "Petit-déjeuner", s: "Café fraîchement moulu, croissants dorés et viennoiseries tièdes pour bien démarrer.", img: P.fenetre },
  { h: "12h", t: "Pause déjeuner", s: "Une assiette légère, une boisson fraîche, et le temps de souffler dans une salle lumineuse.", img: P.salle },
  { h: "16h", t: "Goûter", s: "L'heure des gâteaux : chocolat, fruits rouges, macarons. Le moment préféré de la maison.", img: P.gateau },
];

function Journee({ hours, reduced }: { hours?: string | null; reduced: boolean }) {
  const ref = useRef<HTMLElement | null>(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const [idx, setIdx] = useState(0);
  useMotionValueEvent(p, "change", (v) => setIdx(v < 0.34 ? 0 : v < 0.67 ? 1 : 2));
  const bg = useTransform(p, [0, 0.5, 1], ["#fff3df", "#ffe0b0", "#f6b26b"]);
  const sunL = useTransform(p, (v) => `${8 + 84 * v}%`);
  const sunT = useTransform(p, (v) => `${88 - 78 * Math.sin(Math.PI * v)}%`);
  const sunC = useTransform(p, [0, 0.5, 1], ["#ffd36b", "#ffb12e", "#e8561e"]);
  const m = MOMENTS[idx];
  if (reduced) {
    return (
      <section className="cf-day cf-day-static">
        <Title script="Une journée">chez nous</Title>
        <ul className="cf-day-list">
          {MOMENTS.map((x) => (
            <li key={x.t}>
              <b>
                {x.h} · {x.t}
              </b>
              <p>{x.s}</p>
            </li>
          ))}
        </ul>
      </section>
    );
  }
  return (
    <section ref={ref} className="cf-day" style={{ height: "280vh" }}>
      <motion.div className="cf-day-stick" style={{ background: bg }}>
        <div className="cf-day-sky" aria-hidden>
          <svg viewBox="0 0 1000 300" preserveAspectRatio="none">
            <path d="M80 190 Q500 -60 920 190" fill="none" stroke="rgba(124,22,24,.25)" strokeWidth="2" strokeDasharray="4 9" />
          </svg>
          <motion.span className="cf-sun" style={{ left: sunL, top: sunT, background: sunC }} />
        </div>
        <div className="cf-day-in">
          <div className="cf-day-copy">
            <Title script="Une journée">chez nous</Title>
            <AnimatePresence mode="wait">
              <motion.div key={idx} className="cf-moment" initial={{ opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -18 }} transition={{ duration: 0.5 }}>
                <span className="cf-hour">{m.h}</span>
                <h3>{m.t}</h3>
                <p>{m.s}</p>
              </motion.div>
            </AnimatePresence>
            <ol className="cf-hours">
              {MOMENTS.map((x, i) => (
                <li key={x.h} className={i === idx ? "on" : ""}>
                  {x.h}
                </li>
              ))}
            </ol>
            {hours && (
              <span className="cf-chip">
                <Clock size={15} /> {hours}
              </span>
            )}
          </div>
          <div className="cf-day-ph">
            <AnimatePresence mode="popLayout">
              <motion.img key={idx} src={mu(m.img)} alt={m.t} initial={{ opacity: 0, scale: 1.12, rotate: 2 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }} />
            </AnimatePresence>
          </div>
        </div>
      </motion.div>
    </section>
  );
}

/* ---------- ambiance : polaroïds déplaçables ---------- */

function Ambiance({ wall, reduced }: { wall: HomeCtx["wall"]; reduced: boolean }) {
  const box = useRef<HTMLDivElement | null>(null);
  const fall = [P.salle, P.latte, P.vitrine, P.salon, P.macarons];
  const rots = [-6, 4, -3, 6, -5];
  const items = Array.from({ length: 5 }).map((_, i) => ({ w: wall[i], f: fall[i], r: rots[i] }));
  return (
    <section id="ambiance" className="cf-amb">
      <VBg id="grain" wash={48} />
      <div className="cf-amb-in">
        <div className="cf-amb-t">
          <Title script="Notre">Ambiance</Title>
          <p className="cf-p">Un cadre moderne et chaleureux pour vos petits déjeuners, pauses café et moments gourmands. Attrapez les photos, déplacez-les.</p>
          <a className="ff-btn ff-btn-red" href={viewHref("galerie")}>
            Découvrir notre espace <ArrowRight size={15} />
          </a>
        </div>
        <div className="cf-polas" ref={box}>
          {items.map((it, i) => (
            <motion.figure key={i} className="cf-pola" style={{ rotate: it.r }} drag={!reduced} dragConstraints={box} dragElastic={0.25} whileDrag={{ scale: 1.08, rotate: 0, zIndex: 20, cursor: "grabbing" }} whileHover={{ rotate: 0, y: -8, scale: 1.04 }} initial={reduced ? false : { opacity: 0, y: 60, rotate: it.r * 3 }} whileInView={{ opacity: 1, y: 0, rotate: it.r }} viewport={{ once: true, amount: 0.3 }} transition={{ delay: i * 0.1, duration: 0.9, ease: [0.16, 1, 0.3, 1] }}>
              <span className="cf-tape" aria-hidden />
              <FoodPic path={it.w?.src ?? null} alt={it.w?.alt ?? "Ambiance"} fallback={it.w?.fallback ?? it.f} />
            </motion.figure>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- réservation + avis + localisation ---------- */

function FlipDay() {
  const d = new Date();
  const mois = d.toLocaleDateString("fr-FR", { month: "short" }).replace(".", "");
  return (
    <motion.div className="cf-cal" initial={{ rotateX: -90, opacity: 0 }} whileInView={{ rotateX: 0, opacity: 1 }} viewport={{ once: true }} transition={{ duration: 1, ease: [0.16, 1, 0.3, 1], delay: 0.3 }}>
      <span>{mois}</span>
      <b>{d.getDate()}</b>
    </motion.div>
  );
}

function Avis({ reviews }: { reviews: HomeCtx["reviews"] }) {
  const list = reviews.filter((r) => r.comment).slice(0, 6);
  const [i, setI] = useState(0);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced || list.length < 2) return;
    const t = setInterval(() => setI((v) => (v + 1) % list.length), 6000);
    return () => clearInterval(t);
  }, [list.length, reduced]);
  const r = list[i];
  const go = (n: number) => setI((v) => (v + n + list.length) % list.length);
  return (
    <div className="cf-box cf-avis" id="avis">
      <h3>Témoignages</h3>
      <small>Ils ont adoré leur expérience !</small>
      {!r ? (
        <a className="ff-btn ff-btn-red ff-btn-sm" href={viewHref("avis")}>
          Laisser un avis
        </a>
      ) : (
        <div className="cf-avis-row">
          <button className="cf-arrow" onClick={() => go(-1)} aria-label="Avis précédent">
            <ChevronLeft size={18} />
          </button>
          <AnimatePresence mode="wait">
            <motion.div key={r.id} className="cf-bubble" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.45 }}>
              <span className="cf-av">{r.author_name.charAt(0).toUpperCase()}</span>
              <q>{r.comment}</q>
              <b>{r.author_name}</b>
              <span className="ff-stars">
                {Array.from({ length: 5 }).map((_, s) => (
                  <Star key={s} size={13} fill="currentColor" style={{ opacity: s < r.rating ? 1 : 0.25 }} />
                ))}
              </span>
            </motion.div>
          </AnimatePresence>
          <button className="cf-arrow" onClick={() => go(1)} aria-label="Avis suivant">
            <ChevronRight size={18} />
          </button>
        </div>
      )}
      <div className="cf-dots">
        {list.map((x, s) => (
          <i key={x.id} className={s === i ? "on" : ""} />
        ))}
      </div>
    </div>
  );
}

function Final({ restaurant, reviews, waHref }: { restaurant: TemplateProps["restaurant"]; reviews: HomeCtx["reviews"]; waHref: string | null }) {
  const hasCity = !!restaurant.address && !!restaurant.city && restaurant.address.toLowerCase().includes(restaurant.city.toLowerCase());
  const address = [restaurant.address, hasCity ? "" : restaurant.city, "Burkina Faso"].filter(Boolean).join(", ");
  const q = encodeURIComponent(address);
  return (
    <section id="localisation" className="cf-final">
      <div className="cf-final-in">
        <motion.div className="cf-box cf-resa" initial={{ opacity: 0, y: 50 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.3 }} transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}>
          <FlipDay />
          <h3>Réservez votre table</h3>
          <p>Profitez d'un moment gourmand dans les meilleures conditions.</p>
          <div className="cf-cta">
            <a className="ff-btn cf-btn-white ff-btn-lg" href={viewHref("reservation")}>
              Réserver maintenant <ArrowRight size={16} />
            </a>
            {waHref && (
              <a className="cf-wa" href={waHref} target="_blank" rel="noopener noreferrer">
                WhatsApp
              </a>
            )}
          </div>
        </motion.div>
        <Avis reviews={reviews} />
        <motion.div className="cf-box cf-loc" initial={{ opacity: 0, y: 50 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.3 }} transition={{ delay: 0.15, duration: 0.9, ease: [0.16, 1, 0.3, 1] }}>
          <h3>
            <MapPin size={20} /> Notre localisation
          </h3>
          <ul>
            {address && (
              <li>
                <MapPin size={15} /> {address}
              </li>
            )}
            {restaurant.hours && (
              <li>
                <Clock size={15} /> {restaurant.hours}
              </li>
            )}
            {restaurant.phone && (
              <li>
                <Phone size={15} /> {restaurant.phone}
              </li>
            )}
          </ul>
          {address && <iframe title="Carte" loading="lazy" src={`https://www.google.com/maps?q=${q}&output=embed`} />}
          {address && (
            <a className="ff-btn ff-btn-line ff-btn-sm" href={`https://www.google.com/maps/search/?api=1&query=${q}`} target="_blank" rel="noopener noreferrer">
              Voir sur Google Maps <ArrowRight size={14} />
            </a>
          )}
        </motion.div>
      </div>
    </section>
  );
}

/* ---------- pages ---------- */

function CfHome(c: HomeCtx) {
  const { restaurant, menu, reviews, waHref, reduced, about, onOpen, onAdd, canAdd, wall, stats } = c;
  return (
    <>
      <CfHero c={c} />
      <Strip />
      <Board menu={menu} onOpen={onOpen} onAdd={onAdd} canAdd={canAdd} />
      <Stories reduced={reduced} />
      <Univers about={about} stats={stats} name={restaurant.name} />
      <Vitrine reduced={reduced} />
      <Journee hours={restaurant.hours} reduced={reduced} />
      <Ambiance wall={wall} reduced={reduced} />
      <Final restaurant={restaurant} reviews={reviews} waHref={waHref} />
    </>
  );
}

function CfStory({ restaurant, about, stats, reduced }: Parameters<FFSkin["story"]>[0]) {
  return (
    <>
      <PageHero crumb="Notre univers" eyebrow="Notre univers" icon={<Coffee size={14} />} title="Plus qu'un café," em="un lieu de partage" sub={`${restaurant.name} · ${restaurant.city}`} photo="" />
      <Univers about={about} stats={stats} name={restaurant.name} />
      <Journee hours={restaurant.hours} reduced={reduced} />
      <Vitrine reduced={reduced} />
      <Stories reduced={reduced} />
    </>
  );
}

function CfResa({ restaurant, theme, waHref, reduced }: { restaurant: TemplateProps["restaurant"]; theme: Theme; waHref: string | null; reduced: boolean }) {
  const steps = [
    { i: <CalendarDays size={20} />, a: "Choisissez", b: "le jour et l'heure" },
    { i: <Users size={20} />, a: "Précisez", b: "le nombre de convives" },
    { i: <CheckCircle2 size={20} />, a: "Installez-vous", b: "le café vous attend" },
  ];
  return (
    <>
      <section id="reservation" className="cf-rs">
        <span className="cf-bg-blob cf-bg-blob-a" aria-hidden />
        <span className="cf-bg-blob cf-bg-blob-b" aria-hidden />
        <div className="cf-rs-in">
          <div className="cf-rs-copy">
            <motion.p className="cf-script cf-hello" initial={reduced ? false : { opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2, duration: 0.8 }}>
              Une table pour vous
            </motion.p>
            <h1 className="cf-name cf-name-m">
              <Line>Réservez</Line>
              <Line delay={0.12}>
                <em>votre table</em>
              </Line>
            </h1>
            <Appear delay={0.3} y={16}>
              <p className="cf-lead">Un café, un goûter, un anniversaire : dites-nous quand vous venez, on s'occupe du reste.</p>
            </Appear>
            <ol className="cf-rs-steps">
              {steps.map((s, k) => (
                <motion.li key={s.a} initial={reduced ? false : { opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 + k * 0.12, duration: 0.7 }}>
                  <span>{s.i}</span>
                  <div>
                    <b>{s.a}</b>
                    <small>{s.b}</small>
                  </div>
                </motion.li>
              ))}
            </ol>
            <ul className="cf-rs-chips">
              {restaurant.hours && (
                <li>
                  <Clock size={15} /> {restaurant.hours}
                </li>
              )}
              {restaurant.phone && (
                <li>
                  <Phone size={15} /> {restaurant.phone}
                </li>
              )}
            </ul>
            <motion.div className="cf-rs-pola" initial={reduced ? false : { opacity: 0, rotate: -12, y: 40 }} animate={{ opacity: 1, rotate: -5, y: 0 }} transition={{ delay: 0.8, duration: 1, ease: [0.16, 1, 0.3, 1] }}>
              <span className="cf-tape" aria-hidden />
              <img src={mu(P.fenetre)} alt="Café et croissants près de la fenêtre" style={{ objectPosition: ps(P.fenetre) }} />
            </motion.div>
          </div>
          <motion.div className="cf-rs-card" initial={reduced ? false : { opacity: 0, y: 50, rotate: 1.5 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ delay: 0.3, duration: 1, ease: [0.16, 1, 0.3, 1] }}>
            <AdvancedReservationForm restaurantId={restaurant.id} restaurantName={restaurant.name} theme={theme} waLink={waHref} />
          </motion.div>
        </div>
      </section>
      <Stories reduced={reduced} />
    </>
  );
}

/* ---------- habillage ---------- */

const CF_CSS = `
.cf { font-family: 'Nunito', system-ui, sans-serif; }
.cf .ff-btn { font-family: 'Nunito', sans-serif; font-weight: 700; letter-spacing: .01em; }
.cf .ff-btn-line { border-color: var(--ff-red); color: var(--ff-red); }
.cf .ff-btn-line:hover { background: var(--ff-red); color: #fff; }
.cf .ff-h1, .cf .ff-h2, .cf .ff-cat-title, .cf .ff-order-h, .cf .ff-dish-title, .cf .ff-mobnav a, .cf .ff-score-n, .cf .ff-stats b, .cf .ff-ticket-brand, .cf .ff-ticket-total strong, .cf .ff-steps .ff-step-n, .cf .ff-phero-h { font-family: 'DM Serif Display', Georgia, serif; font-style: normal; text-transform: none; letter-spacing: 0; font-weight: 400; }
.cf .ff-phero-h { font-size: clamp(2.6rem, 6.2vw, 4.8rem); line-height: 1.04; color: #fff; }
.cf .ff-phero-h em { font-family: 'Kaushan Script', cursive; font-style: normal; color: var(--ff-yellow); }
.cf .ff-h2 { font-size: clamp(1.9rem, 4.4vw, 3rem); }
.cf .ff-phero .ff-lead { color: rgba(255,255,255,.9); }
.cf .ff-phero-shade { background: linear-gradient(90deg, rgba(40,14,8,.9) 0%, rgba(40,14,8,.6) 55%, rgba(40,14,8,.3) 100%), linear-gradient(0deg, var(--ff-bg) 0%, transparent 28%); }
.cf .ff-phero-fx { background: radial-gradient(70% 100% at 80% 110%, color-mix(in srgb, var(--ff-red) 70%, transparent), transparent 70%), var(--ff-bg2); }
.cf .ff-nav { background: color-mix(in srgb, var(--ff-bg) 88%, transparent); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); border-bottom-color: var(--ff-border); }
.cf-script { font-family: 'Kaushan Script', cursive; font-weight: 400; }
.cf-serif { font-family: 'DM Serif Display', Georgia, serif; font-weight: 400; }
.cf-h2 { margin: 0; line-height: 1.02; display: grid; gap: 0; color: var(--ff-text); }
.cf-h2 .cf-script { font-size: clamp(1.8rem, 3.6vw, 2.8rem); color: var(--ff-red); transform: rotate(-3deg); transform-origin: left; display: inline-block; }
.cf-h2 .cf-serif { font-size: clamp(2.6rem, 6vw, 4.6rem); letter-spacing: -.01em; margin-top: -.18em; }
.cf-on-dark { color: #fff4e3; }
.cf-on-dark .cf-script { color: var(--ff-yellow); }
.cf-sub { color: var(--ff-muted); margin: 10px 0 0; font-weight: 500; }
.cf-sub-l { color: rgba(255,244,227,.82); }
.cf-p { color: var(--ff-muted); line-height: 1.75; font-size: 1.02rem; max-width: 48ch; margin: 16px 0 0; font-weight: 500; }
.cf-cta { display: flex; gap: 14px; flex-wrap: wrap; align-items: center; margin-top: 26px; }
.cf-chip { display: inline-flex; align-items: center; gap: 8px; padding: 9px 16px; border-radius: 999px; background: rgba(255,255,255,.7); border: 1px solid var(--ff-border); font-size: .88rem; font-weight: 600; color: var(--ff-text); margin-top: 18px; }
.cf-fill { width: 100%; height: 100%; object-fit: cover; display: block; }

/* blobs */
.cf-bg-blob { position: absolute; border-radius: 58% 42% 55% 45% / 50% 55% 45% 50%; filter: blur(2px); pointer-events: none; animation: cf-morph 14s ease-in-out infinite; }
.cf-bg-blob-a { width: 46vw; height: 46vw; max-width: 620px; max-height: 620px; right: -8%; top: -6%; background: radial-gradient(circle at 30% 30%, #ffd9a0, #f6b26b 60%, transparent 72%); opacity: .55; }
.cf-bg-blob-b { width: 30vw; height: 30vw; max-width: 420px; max-height: 420px; left: -8%; bottom: 6%; background: radial-gradient(circle at 60% 40%, rgba(124,22,24,.25), transparent 70%); animation-delay: -6s; }
@keyframes cf-morph { 0%,100% { border-radius: 58% 42% 55% 45% / 50% 55% 45% 50%; transform: rotate(0deg); } 50% { border-radius: 42% 58% 45% 55% / 55% 45% 55% 45%; transform: rotate(14deg); } }

/* intro */
.cf-intro { position: fixed; inset: 0; z-index: 200; background: #3a120d; display: grid; place-items: center; }
.cf-intro-c { display: grid; justify-items: center; gap: 12px; text-align: center; }
.cf-cup { width: 190px; height: auto; overflow: visible; }
.cf-intro-c b { font-family: 'DM Serif Display', serif; font-weight: 400; font-size: clamp(2rem, 6vw, 3.4rem); color: #fff5e6; }
.cf-intro-c span { font-family: 'Kaushan Script', cursive; color: #f0a03a; font-size: 1.5rem; }

/* hero */
.cf-vbg { position: absolute; inset: 0; overflow: hidden; z-index: 0; pointer-events: none; }
.cf-vbg .cf-fill { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.cf-vbg-wash { position: absolute; inset: 0; background: linear-gradient(180deg, color-mix(in srgb, var(--ff-bg) var(--w), transparent), color-mix(in srgb, var(--ff-bg) calc(var(--w) + 10%), transparent)); }
.cf-hero-in, .cf-univ, .cf-amb-in { position: relative; z-index: 1; }
.cf-hero-copy, .cf-univ-t, .cf-amb-t { text-shadow: 0 0 18px var(--ff-bg), 0 0 8px var(--ff-bg), 0 0 3px var(--ff-bg); }
.cf-hero-copy .ff-btn, .cf-univ-t .ff-btn, .cf-amb-t .ff-btn { text-shadow: none; }
.cf-univ-wrap { position: relative; overflow: hidden; }
.cf-hero {  position: relative; min-height: 100svh; padding: 120px clamp(18px, 5vw, 84px) 130px; background: linear-gradient(180deg, var(--ff-bg), var(--ff-bg)); overflow: hidden; display: grid; align-items: center; }
.cf-bean { position: absolute; color: #7c1618; opacity: .22; pointer-events: none; z-index: 1; }
.cf-bean-1 { left: 44%; top: 16%; } .cf-bean-2 { left: 6%; top: 62%; } .cf-bean-3 { right: 5%; bottom: 20%; }
.cf-hero-in { position: relative; z-index: 2; max-width: 1360px; margin: 0 auto; width: 100%; display: grid; gap: 40px; align-items: center; }
@media (min-width: 980px) { .cf-hero-in { grid-template-columns: 1fr 1fr; } }
.cf-hello { font-size: clamp(1.8rem, 3.6vw, 2.8rem); margin: 0; color: var(--ff-text); transform: rotate(-3deg); transform-origin: left; }
.cf-name { margin: 2px 0 0; font-family: 'DM Serif Display', serif; font-weight: 400; font-size: clamp(3.2rem, 9vw, 7rem); line-height: .98; letter-spacing: -.02em; color: var(--ff-text); }
.cf-name em { font-style: normal; color: var(--ff-red); }
.cf-name .ff-line { padding-bottom: .1em; }
.cf-name-m { font-size: clamp(2.8rem, 7vw, 5.4rem); }
.cf-tag { margin: 8px 0 0; font-size: clamp(1.5rem, 3vw, 2.2rem); color: var(--ff-text); }
.cf-squig { width: 220px; height: 14px; color: var(--ff-red); margin-top: 4px; }
.cf-lead { color: var(--ff-muted); max-width: 44ch; line-height: 1.7; margin: 18px 0 0; font-weight: 500; }
.cf-play { display: inline-flex; align-items: center; gap: 12px; font-weight: 700; color: var(--ff-text); }
.cf-play span { width: 48px; height: 48px; border-radius: 50%; border: 2px solid var(--ff-red); color: var(--ff-red); display: grid; place-items: center; transition: background .3s, color .3s, transform .3s; }
.cf-play:hover span { background: var(--ff-red); color: #fff; transform: scale(1.08); }
.cf-proof { margin: 24px 0 0; display: inline-flex; align-items: center; gap: 10px; color: var(--ff-muted); font-weight: 600; font-size: .92rem; }
.cf-proof b { color: var(--ff-text); }
.cf-hero-art { position: relative; min-height: 440px; display: grid; place-items: center; }
.cf-blob { width: min(100%, 560px); aspect-ratio: 1 / 1; overflow: hidden; border-radius: 58% 42% 55% 45% / 50% 55% 45% 50%; animation: cf-morph 12s ease-in-out infinite; box-shadow: 0 40px 80px rgba(124,22,24,.28); border: 6px solid #fff; }
.cf-blob img { width: 100%; height: 100%; object-fit: cover; display: block; }
.cf-porthole { position: absolute; left: 0; bottom: 2%; width: clamp(110px, 24%, 160px); aspect-ratio: 1 / 1; border-radius: 50%; overflow: hidden; border: 5px solid #fff; box-shadow: 0 18px 40px rgba(0,0,0,.3); }
.cf-ring { position: absolute; inset: 0; border-radius: 50%; box-shadow: inset 0 0 0 2px rgba(230,137,28,.9); }
.cf-note { position: absolute; right: 0; top: 4%; font-size: clamp(1.2rem, 2.4vw, 1.8rem); color: var(--ff-red); background: rgba(255,255,255,.75); padding: 6px 16px; border-radius: 999px; backdrop-filter: blur(6px); }
.cf-wave { position: absolute; left: 0; right: 0; bottom: -1px; width: 100%; height: 90px; display: block; z-index: 3; }

/* bandeau */
.cf-strip { background: var(--ff-red); color: #fff5e6; transform: rotate(-1.2deg); margin: -6px -2% 0; overflow: hidden; padding: 14px 0; position: relative; z-index: 4; box-shadow: 0 10px 30px rgba(124,22,24,.35); }
.cf-strip-t { display: flex; gap: 34px; white-space: nowrap; width: max-content; font-family: 'DM Serif Display', serif; font-size: clamp(1.2rem, 2.6vw, 1.9rem); }
.cf-strip-t span { display: inline-flex; align-items: center; gap: 34px; }
.cf-strip-t svg { color: var(--ff-yellow); }

/* ardoise */
.cf-board { background: var(--ff-bg2); padding: clamp(70px, 9vw, 120px) clamp(16px, 4vw, 64px); margin-top: -30px; }
.cf-board-in { max-width: 1280px; margin: 0 auto; display: grid; gap: 40px; align-items: start; }
@media (min-width: 1000px) { .cf-board-in { grid-template-columns: 300px 1fr; gap: 56px; } }
.cf-board-head { display: grid; gap: 4px; justify-items: start; }
.cf-board-head .ff-btn { margin-top: 20px; }
.cf-tabs { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 24px; }
.cf .cf-tabs button { position: relative; min-height: 0; min-width: 0; border: 1px solid var(--ff-border); background: var(--ff-surface); border-radius: 999px; padding: 10px 20px; font: 700 .92rem 'Nunito', sans-serif; color: var(--ff-text); cursor: pointer; }
.cf .cf-tabs button.on { color: #fff; border-color: transparent; }
.cf-tab-bg { position: absolute; inset: 0; border-radius: 999px; background: var(--ff-red); }
.cf-tabs button span:not(.cf-tab-bg) { position: relative; }
.cf-cards { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 16px; }
.cf-cards li { position: relative; }
.cf .cf-card { position: relative; display: block; width: 100%; aspect-ratio: 3 / 4; padding: 0; border: 0; border-radius: 26px; overflow: hidden; cursor: pointer; background: var(--ff-surface); box-shadow: 0 16px 34px rgba(124,22,24,.18); transition: transform .5s cubic-bezier(.16,1,.3,1), box-shadow .5s; }
.cf .cf-card:hover { transform: translateY(-8px) rotate(-1.2deg); box-shadow: 0 28px 50px rgba(124,22,24,.3); }
.cf-card .ff-img, .cf-card img { width: 100%; height: 100%; object-fit: cover; transition: transform 1.2s cubic-bezier(.16,1,.3,1); }
.cf-card:hover .ff-img, .cf-card:hover img { transform: scale(1.1); }
.cf-card-cap { position: absolute; left: 0; right: 0; bottom: 0; padding: 40px 16px 14px; display: grid; gap: 2px; text-align: left; background: linear-gradient(0deg, rgba(72,18,16,.95) 30%, transparent); color: #fff; }
.cf-card-cap b { font-weight: 800; font-size: .98rem; }
.cf-card-cap em { font-style: normal; font-weight: 600; font-size: .9rem; color: #ffd18a; }
.cf .cf-card-add { position: absolute; top: 10px; right: 10px; width: 36px; height: 36px; min-width: 0; min-height: 0; border-radius: 50%; border: 0; background: #fff; color: var(--ff-red); display: grid; place-items: center; cursor: pointer; box-shadow: 0 6px 16px rgba(0,0,0,.25); }

/* stories */
.cf-stories { background: radial-gradient(70% 60% at 20% 0%, #5a1c14, #2b0f0a 70%); padding: clamp(70px, 9vw, 120px) clamp(16px, 4vw, 64px); overflow: hidden; }
.cf-stories-in { max-width: 1280px; margin: 0 auto; }
.cf-stories-head { display: grid; justify-items: start; margin-bottom: 44px; }
.cf-clips { list-style: none; margin: 0; padding: 20px 0 50px; display: flex; gap: 18px; overflow-x: auto; scroll-snap-type: x mandatory; -webkit-overflow-scrolling: touch; scrollbar-width: none; }
.cf-clips::-webkit-scrollbar { display: none; }
@media (min-width: 900px) { .cf-clips { overflow: visible; display: grid; grid-template-columns: repeat(4, 1fr); padding: 30px 0 60px; } }
.cf-clips li { position: relative; flex: 0 0 62%; scroll-snap-align: center; aspect-ratio: 9 / 15.5; border-radius: 28px; overflow: hidden; border: 4px solid #fff4e3; box-shadow: 0 30px 60px rgba(0,0,0,.45); }
@media (min-width: 900px) { .cf-clips li { flex: none; } }
.cf-clip-shade { position: absolute; inset: 0; background: linear-gradient(0deg, rgba(30,8,4,.92) 8%, transparent 50%); }
.cf-clip-t { position: absolute; left: 0; right: 0; bottom: 0; padding: 18px; display: grid; gap: 4px; color: #fff; }
.cf-clip-t b { font-family: 'DM Serif Display', serif; font-weight: 400; font-size: 1.35rem; }
.cf-clip-t small { color: rgba(255,244,227,.85); font-size: .82rem; line-height: 1.4; }
.cf-bars { display: flex; gap: 4px; margin-bottom: 6px; }
.cf-bars i { flex: 1; height: 3px; border-radius: 3px; background: rgba(255,255,255,.4); }
.cf-bars i:first-child { background: #ffd18a; }

/* univers */
.cf-univ { max-width: 1280px; margin: 0 auto; padding: clamp(70px, 9vw, 120px) clamp(16px, 4vw, 64px); display: grid; gap: 44px; align-items: center; }
@media (min-width: 900px) { .cf-univ { grid-template-columns: 1fr 1fr; gap: 70px; } }
.cf-univ-ph { aspect-ratio: 1.1 / 1; overflow: hidden; border-radius: 42% 58% 50% 50% / 55% 45% 55% 45%; border: 6px solid #fff; box-shadow: 0 30px 70px rgba(124,22,24,.25); animation: cf-morph 16s ease-in-out infinite; }
.cf-univ-ph img { width: 100%; height: 100%; object-fit: cover; }
.cf-perks { list-style: none; margin: 26px 0 0; padding: 0; display: grid; gap: 14px; }
.cf-perks li { display: flex; align-items: center; gap: 14px; }
.cf-perks li > span { width: 50px; height: 50px; border-radius: 50%; background: #ffe2b8; color: var(--ff-red); display: grid; place-items: center; flex: none; }
.cf-perks b { display: block; font-weight: 800; color: var(--ff-text); }
.cf-perks small { color: var(--ff-muted); font-weight: 500; }
.cf-stats { list-style: none; margin: 26px 0 28px; padding: 22px 0 0; border-top: 1px dashed var(--ff-border); display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
.cf-stats b { display: block; font-family: 'DM Serif Display', serif; font-weight: 400; font-size: 2rem; color: var(--ff-red); line-height: 1; }
.cf-stats b * { font: inherit; color: inherit; }
.cf-stats li > span { font-size: .72rem; font-weight: 700; color: var(--ff-muted); text-transform: uppercase; letter-spacing: .06em; }

/* vitrine */
.cf-vit { position: relative; min-height: 86svh; overflow: hidden; display: grid; align-content: start; padding: clamp(50px, 8vw, 100px) clamp(18px, 5vw, 84px); }
.cf-vit-img { position: absolute; inset: -4% 0; width: 100%; height: 108%; object-fit: cover; }
.cf-vit-shade { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(40,12,8,.85) 0%, rgba(40,12,8,.15) 45%, rgba(40,12,8,.1) 100%); }
.cf-vit-t { position: relative; z-index: 3; display: grid; justify-items: start; }
.cf-spots { position: absolute; inset: 0; z-index: 4; }
.cf .cf-spot { position: absolute; width: 44px; height: 44px; min-width: 0; min-height: 0; transform: translate(-50%, -50%); border: 0; background: transparent; padding: 0; cursor: pointer; }
.cf-spot i { position: absolute; inset: 12px; border-radius: 50%; background: #fff; box-shadow: 0 0 0 4px rgba(255,255,255,.35); }
.cf-spot::before { content: ""; position: absolute; inset: 0; border-radius: 50%; border: 2px solid #fff; animation: cf-ping 2s ease-out infinite; }
@keyframes cf-ping { 0% { transform: scale(.5); opacity: 1; } 100% { transform: scale(1.5); opacity: 0; } }
.cf-spot.on i { background: var(--ff-yellow); }
.cf .cf-spot.on { z-index: 6; }
.cf-spot-card { position: absolute; left: 50%; bottom: 56px; transform: translateX(-50%); width: max-content; max-width: 220px; display: grid; gap: 2px; padding: 12px 16px; border-radius: 18px; background: #fff; color: #3b1510; text-align: left; box-shadow: 0 16px 40px rgba(0,0,0,.35); }
.cf-spot-card b { font-weight: 800; }
.cf-spot-card small { color: #7d5b4d; font-weight: 500; font-size: .8rem; }

/* journée */
.cf-day { position: relative; }
.cf-day-stick { position: sticky; top: 0; height: 100svh; overflow: hidden; display: grid; align-items: center; padding: 80px clamp(18px, 5vw, 84px) 40px; }
.cf-day-sky { position: absolute; inset: 72px 0 64% 0; pointer-events: none; }
.cf-day-sky svg { position: absolute; inset: 0; width: 100%; height: 100%; }
.cf-sun { position: absolute; width: 64px; height: 64px; border-radius: 50%; transform: translate(-50%, -50%); box-shadow: 0 0 0 14px rgba(255,200,90,.25), 0 0 80px 20px rgba(255,170,40,.55); }
.cf-day-in { position: relative; z-index: 2; max-width: 1240px; margin: 0 auto; width: 100%; display: grid; gap: 30px; align-items: center; }
@media (min-width: 900px) { .cf-day-in { grid-template-columns: 1.05fr .95fr; gap: 60px; } }
.cf-day-copy { display: grid; justify-items: start; align-content: center; }
.cf-moment { margin-top: 22px; }
.cf-hour { font-family: 'Kaushan Script', cursive; font-size: 2.6rem; color: var(--ff-red); }
.cf-moment h3 { font-family: 'DM Serif Display', serif; font-weight: 400; font-size: clamp(2rem, 4vw, 3rem); margin: 0; color: var(--ff-text); }
.cf-moment p { color: #5e3a2c; max-width: 42ch; line-height: 1.7; font-weight: 500; margin: 10px 0 0; }
.cf-hours { list-style: none; display: flex; gap: 10px; margin: 24px 0 0; padding: 0; }
.cf-hours li { padding: 6px 18px; border-radius: 999px; border: 1px solid rgba(124,22,24,.35); font-weight: 800; color: var(--ff-red); transition: all .4s; }
.cf-hours li.on { background: var(--ff-red); color: #fff; }
.cf-day-ph { position: relative; aspect-ratio: 4 / 3.4; border-radius: 40px 40px 40px 160px; overflow: hidden; border: 6px solid #fff; box-shadow: 0 30px 70px rgba(124,22,24,.3); }
.cf-day-ph img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.cf-day-static { padding: 70px clamp(18px, 5vw, 84px); background: var(--ff-bg2); }
.cf-day-list { list-style: none; padding: 0; margin: 24px 0 0; display: grid; gap: 18px; }

/* ambiance */
.cf-amb { position: relative; background: var(--ff-bg2); padding: clamp(70px, 9vw, 120px) clamp(16px, 4vw, 64px); overflow: hidden; }
.cf-amb-in { max-width: 1280px; margin: 0 auto; display: grid; gap: 40px; align-items: center; }
@media (min-width: 960px) { .cf-amb-in { grid-template-columns: 340px 1fr; gap: 50px; } }
.cf-amb-t { display: grid; justify-items: start; gap: 4px; }
.cf-amb-t .ff-btn { margin-top: 22px; }
.cf-polas { position: relative; display: flex; flex-wrap: wrap; justify-content: center; gap: 0; min-height: 420px; padding: 20px 0; }
.cf-pola { position: relative; width: clamp(150px, 30%, 250px); margin: 0 -8px 10px; padding: 12px 12px 40px; background: #fff; box-shadow: 0 18px 40px rgba(60,20,10,.28); cursor: grab; border-radius: 4px; }
.cf-pola:nth-child(even) { margin-top: 36px; }
.cf-pola .ff-img, .cf-pola img { width: 100%; aspect-ratio: 1 / 1; height: auto; object-fit: cover; display: block; pointer-events: none; }
.cf-tape { position: absolute; top: -12px; left: 50%; width: 80px; height: 24px; transform: translateX(-50%) rotate(-3deg); background: rgba(230,137,28,.45); z-index: 3; }

/* final */
.cf-final { padding: clamp(60px, 8vw, 100px) clamp(14px, 4vw, 64px); background: var(--ff-bg); }
.cf-final-in { max-width: 1320px; margin: 0 auto; display: grid; gap: 20px; }
@media (min-width: 1000px) { .cf-final-in { grid-template-columns: 1fr 1.05fr 1fr; } }
.cf-box { border-radius: 30px; padding: clamp(22px, 3vw, 34px); position: relative; overflow: hidden; }
.cf-box h3 { font-family: 'DM Serif Display', serif; font-weight: 400; font-size: 1.7rem; margin: 0; display: flex; align-items: center; gap: 8px; }
.cf-resa { background: linear-gradient(140deg, #8d1a1d, #5a0f12); color: #fff5e6; display: grid; align-content: center; gap: 4px; min-height: 340px; }
.cf-resa p { margin: 6px 0 0; color: rgba(255,245,230,.9); font-weight: 500; max-width: 30ch; }
.cf-cal { position: absolute; right: 22px; top: 22px; width: 76px; border-radius: 14px; overflow: hidden; background: #fff; color: #3b1510; text-align: center; box-shadow: 0 12px 26px rgba(0,0,0,.35); transform-origin: top; }
.cf-cal span { display: block; background: #e6891c; color: #fff; font-weight: 800; font-size: .72rem; text-transform: uppercase; padding: 4px; letter-spacing: .1em; }
.cf-cal b { display: block; font-family: 'DM Serif Display', serif; font-weight: 400; font-size: 2.4rem; line-height: 1.2; }
.cf .cf-btn-white { background: #fff; color: #5a0f12; }
.cf-wa { color: #fff; font-weight: 700; border-bottom: 1px solid rgba(255,255,255,.5); padding-bottom: 2px; }
.cf-avis { background: var(--ff-surface); border: 1px solid var(--ff-border); display: grid; align-content: start; gap: 6px; box-shadow: 0 20px 50px rgba(124,22,24,.1); }
.cf-avis > small { color: var(--ff-muted); font-weight: 500; }
.cf-avis-row { display: grid; grid-template-columns: 38px 1fr 38px; gap: 8px; align-items: center; margin-top: 18px; min-height: 190px; }
.cf .cf-arrow { width: 38px; height: 38px; min-width: 0; min-height: 0; border-radius: 50%; border: 1.5px solid var(--ff-red); background: transparent; color: var(--ff-red); display: grid; place-items: center; cursor: pointer; padding: 0; }
.cf .cf-arrow:hover { background: var(--ff-red); color: #fff; }
.cf-bubble { position: relative; background: var(--ff-bg2); border-radius: 24px; padding: 20px 18px 18px; display: grid; gap: 6px; }
.cf-bubble q { font-style: italic; color: var(--ff-text); line-height: 1.55; font-weight: 500; font-size: .95rem; quotes: none; }
.cf-bubble b { font-weight: 800; }
.cf-av { width: 44px; height: 44px; border-radius: 50%; background: var(--ff-red); color: #fff; display: grid; place-items: center; font-weight: 800; margin-bottom: 4px; }
.cf-dots { display: flex; gap: 8px; justify-content: center; margin-top: 12px; }
.cf-dots i { width: 10px; height: 10px; border-radius: 50%; border: 1.5px solid var(--ff-red); }
.cf-dots i.on { background: var(--ff-red); }
.cf-loc { background: var(--ff-surface); border: 1px solid var(--ff-border); display: grid; gap: 12px; align-content: start; box-shadow: 0 20px 50px rgba(124,22,24,.1); }
.cf-loc h3 { color: var(--ff-text); }
.cf-loc h3 svg { color: var(--ff-red); }
.cf-loc ul { list-style: none; padding: 0; margin: 0; display: grid; gap: 8px; color: var(--ff-muted); font-weight: 600; font-size: .92rem; }
.cf-loc li { display: flex; gap: 8px; align-items: flex-start; }
.cf-loc li svg { color: var(--ff-yellow); flex: none; margin-top: 3px; }
.cf-loc iframe { width: 100%; height: 150px; border: 0; border-radius: 18px; }

/* réservation */
.cf-rs { position: relative; padding: 130px clamp(16px, 5vw, 84px) 80px; overflow: hidden; background: var(--ff-bg); }
.cf-rs-in { position: relative; z-index: 2; max-width: 1280px; margin: 0 auto; display: grid; gap: 40px; align-items: start; }
@media (min-width: 980px) { .cf-rs-in { grid-template-columns: 1fr 1.05fr; gap: 64px; } }
.cf-rs-copy { display: grid; justify-items: start; }
.cf-rs-steps { list-style: none; padding: 0; margin: 28px 0 0; display: grid; gap: 14px; }
.cf-rs-steps li { display: flex; gap: 14px; align-items: center; }
.cf-rs-steps li > span { width: 46px; height: 46px; border-radius: 50%; background: #ffe2b8; color: var(--ff-red); display: grid; place-items: center; }
.cf-rs-steps b { display: block; font-weight: 800; }
.cf-rs-steps small { color: var(--ff-muted); font-weight: 500; }
.cf-rs-chips { list-style: none; padding: 0; margin: 22px 0 0; display: flex; flex-wrap: wrap; gap: 10px; }
.cf-rs-chips li { display: inline-flex; gap: 8px; align-items: center; padding: 9px 16px; border-radius: 999px; background: #fff; border: 1px solid var(--ff-border); font-weight: 700; font-size: .86rem; }
.cf-rs-chips svg { color: var(--ff-red); }
.cf-rs-pola { position: relative; margin-top: 34px; width: min(260px, 70%); padding: 12px 12px 36px; background: #fff; box-shadow: 0 20px 44px rgba(60,20,10,.3); }
.cf-rs-pola img { width: 100%; display: block; aspect-ratio: 1; object-fit: cover; }
.cf-rs-card { background: var(--ff-surface); border: 1px solid var(--ff-border); border-radius: 30px; padding: clamp(18px, 3.4vw, 34px); box-shadow: 0 34px 70px rgba(124,22,24,.18); }
@media (prefers-reduced-motion: reduce) { .cf-bg-blob, .cf-blob, .cf-univ-ph, .cf-spot::before { animation: none; } }
`;

const CF_SKIN: FFSkin = {
  fonts: FONTS,
  head: "'DM Serif Display'",
  cls: "cf",
  css: CF_CSS,
  palette,
  defaultLight: true,
  pagePhoto: (src) => PAGE_PHOTO[src.split("/").pop() ?? ""] ?? P.salle,
  logo: (n) => <Coffee size={n} strokeWidth={1.7} />,
  home: (c) => <CfHome {...c} />,
  story: (c) => <CfStory {...c} />,
  intro: (name) => <CfIntro name={name} />,
  resa: (c) => <CfResa {...c} />,
  wall: (gallery, restaurant) =>
    [
      ...gallery.slice(0, 9).map((g, k) => ({ src: g.image_url as string | null, alt: `Photo ${k + 1} de ${restaurant.name}`, fallback: undefined as string | undefined })),
      ...[P.salle, P.latte, P.vitrine, P.salon, P.macarons, P.croissants, P.gateau, P.fenetre, P.tartes].map((f, k) => ({ src: null as string | null, alt: `Ambiance ${k + 1}`, fallback: f as string | undefined })),
    ].slice(0, 9),
  searchHint: "Rechercher un café, un gâteau, une boisson…",
  menuSub: (n) => `${n} ${n > 1 ? "douceurs et boissons" : "douceur"}, faites avec amour.`,
};

export function TplMotionCafe(props: TemplateProps) {
  return (
    <SmoothScroll>
      <FastfoodShell {...props} skin={CF_SKIN} />
    </SmoothScroll>
  );
}
