import { useEffect, useMemo, useRef, useState } from "react";
import { m as mu, isOverridden, ps } from "@/lib/template-media";
import type { CSSProperties, ReactNode } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useTransform } from "motion/react";
import {
  ArrowRight,
  CalendarDays,
  ChefHat,
  Clock,
  CheckCircle2,
  Flame,
  Heart,
  MapPin,
  Navigation,
  Phone,
  Play,
  Plus,
  Star,
  Users,
} from "lucide-react";
import { groupByCategory } from "../shared";
import { AdvancedReservationForm } from "../shared";
import type { PublicMenuItem, TemplateProps, Theme } from "../shared";
import { Appear, CountUp, SmoothScroll, useReducedMotion } from "../motion/kit";
import { FastfoodShell, FoodPic, Line, PageHero, fcfa, lum, viewHref } from "./fastfood";
import type { FFSkin, HomeCtx, Palette, Pt } from "./fastfood";

/* ============================================================
   Premium « Maquis & Grill »
   Mise en page d'après la maquette : hero plein écran, bandeau
   crème aux courbes organiques, spécialités en cartes photo,
   ambiance en collage, réservation + localisation, témoignages.
   Les photos et la vidéo prennent tout le fond des sections.
   ============================================================ */

const FONTS =
  "https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,600;0,700;0,800;1,500;1,600;1,700&family=Great+Vibes&family=DM+Sans:ital,wght@0,400;0,500;0,700;1,400&display=swap";

const IMGM = "/premium-motion/maquis";
const PHOTOS = [
  { src: `${IMGM}/poulet.webp`, alt: "Poulet braisé sur le charbon", pos: "50% 72%" },
  { src: `${IMGM}/brochettes.webp`, alt: "Brochettes de bœuf et poivrons", pos: "50% 50%" },
  { src: `${IMGM}/plateau.webp`, alt: "Grand plateau de grillades", pos: "50% 42%" },
];
const VIDEO = `${IMGM}/braise.mp4`;
const POSTER = `${IMGM}/braise.webp`;
const PAGE_PHOTO: Record<string, string> = {
  "plat.webp": PHOTOS[0].src,
  "table.webp": PHOTOS[1].src,
  "gros-plan.webp": PHOTOS[2].src,
  "mangeur.webp": PHOTOS[0].src,
  "salle.webp": PHOTOS[2].src,
};

function palette(light: boolean): Palette {
  const base: Palette = light
    ? {
        "--ff-bg": "#f6ecd8",
        "--ff-bg2": "#efdfc0",
        "--ff-surface": "#fffaf0",
        "--ff-text": "#2a0d0b",
        "--ff-muted": "#7a5c4a",
        "--ff-border": "rgba(120,70,20,0.22)",
        "--ff-shade": "246, 236, 216",
      }
    : {
        "--ff-bg": "#0b0405",
        "--ff-bg2": "#150708",
        "--ff-surface": "#1f0c0d",
        "--ff-text": "#f6ead7",
        "--ff-muted": "#c9b6a0",
        "--ff-border": "rgba(226,178,76,0.22)",
        "--ff-shade": "11, 4, 5",
      };
  const red = light ? "#a50d10" : "#b80f13";
  return {
    ...base,
    "--ff-red": red,
    "--ff-red-ink": lum(red) > 160 ? "#141414" : "#ffffff",
    "--ff-yellow": light ? "#b5812a" : "#e2b24c",
  };
}

/* ---------- médias plein fond ---------- */

function BgVideo({ className }: { className?: string }) {
  const reduced = useReducedMotion();
  if (reduced) return <img className={className} src={mu(POSTER)} alt="" />;
  return <video className={className} src={mu(VIDEO)} poster={isOverridden(VIDEO) ? undefined : mu(POSTER)} autoPlay muted loop playsInline preload="auto" aria-hidden />;
}

function Embers({ n = 24 }: { n?: number }) {
  const reduced = useReducedMotion();
  if (reduced) return null;
  return (
    <div className="gr-embers" aria-hidden>
      {Array.from({ length: n }).map((_, i) => (
        <i
          key={i}
          style={
            {
              "--x": `${(i * 37) % 100}%`,
              "--s": `${3 + ((i * 7) % 5)}px`,
              "--d": `${7 + ((i * 13) % 9)}s`,
              "--dl": `${-((i * 17) % 11)}s`,
              "--dx": `${((i * 29) % 80) - 40}px`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

function Wave({ pos }: { pos: "top" | "bottom" }) {
  return (
    <svg className={`gr-wave gr-wave-${pos}`} viewBox="0 0 1440 90" preserveAspectRatio="none" aria-hidden>
      {pos === "top" ? (
        <path d="M0 90 V50 C180 10 330 8 520 36 C760 72 930 66 1130 34 C1260 14 1360 16 1440 38 V90 Z" fill="var(--gr-cream)" />
      ) : (
        <path d="M0 0 V40 C160 78 330 84 540 56 C760 26 960 20 1160 52 C1280 70 1370 68 1440 48 V0 Z" fill="var(--gr-cream)" />
      )}
    </svg>
  );
}

function Leaf({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 120 200" aria-hidden>
      <path d="M60 196 C60 130 62 70 60 6" stroke="var(--ff-yellow)" strokeWidth="2" fill="none" />
      {[24, 54, 84, 114, 144].map((y, i) => (
        <g key={y}>
          <path d={`M60 ${y + 20} C${20 - i * 2} ${y + 6} ${14} ${y - 20} 30 ${y - 28} C50 ${y - 18} 58 ${y} 60 ${y + 20} Z`} fill="var(--ff-yellow)" opacity={0.9 - i * 0.12} />
          <path d={`M60 ${y + 20} C${100 + i * 2} ${y + 6} ${106} ${y - 20} 90 ${y - 28} C70 ${y - 18} 62 ${y} 60 ${y + 20} Z`} fill="var(--ff-yellow)" opacity={0.8 - i * 0.12} />
        </g>
      ))}
    </svg>
  );
}

/* ---------- écran de chargement : la vidéo plein écran ---------- */

function GrillIntro({ name }: { name: string }) {
  const reduced = useReducedMotion();
  const [done, setDone] = useState(false);
  const [gone, setGone] = useState(false);
  useEffect(() => {
    if (reduced) return;
    const a = setTimeout(() => setDone(true), 2600);
    const b = setTimeout(() => setGone(true), 3900);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [reduced]);
  if (reduced || gone) return null;
  return (
    <motion.div
      aria-hidden
      className="gr-intro"
      initial={{ clipPath: "inset(0 0 0% 0)" }}
      animate={done ? { clipPath: "inset(0 0 100% 0)" } : { clipPath: "inset(0 0 0% 0)" }}
      transition={{ duration: 1.1, ease: [0.76, 0, 0.24, 1] }}
      style={{ pointerEvents: done ? "none" : "auto" }}
    >
      <BgVideo className="gr-intro-v" />
      <div className="gr-intro-shade" />
      <div className="gr-intro-c">
        <motion.span initial={{ opacity: 0, y: 14 }} animate={{ opacity: done ? 0 : 1, y: 0 }} transition={{ delay: 0.3, duration: 0.8 }} className="gr-script">
          Bienvenue chez
        </motion.span>
        <div className="gr-intro-name">
          <motion.b initial={{ y: "110%" }} animate={{ y: done ? "-110%" : "0%" }} transition={{ duration: 0.9, delay: done ? 0 : 0.5, ease: [0.16, 1, 0.3, 1] }}>
            {name}
          </motion.b>
        </div>
        <motion.i initial={{ scaleX: 0 }} animate={{ scaleX: done ? 0 : 1 }} transition={{ duration: 1.1, delay: done ? 0 : 1.0, ease: [0.16, 1, 0.3, 1] }} />
      </div>
    </motion.div>
  );
}

/* ---------- Hero ---------- */

function GrillHero({ c }: { c: HomeCtx }) {
  const { restaurant, rating, reviews, sub } = c;
  const ref = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const scale = useTransform(scrollYProgress, [0, 1], [1, 1.2]);
  const y = useTransform(scrollYProgress, [0, 1], ["0%", "14%"]);
  const raw = restaurant.hero_title?.trim();
  const tagline = raw && raw.length <= 34 ? raw : "Le goût du feu de bois";
  const cuisine = restaurant.cuisine?.trim();
  return (
    <section id="accueil" ref={ref} className="gr-hero">
      <motion.div className="gr-hero-media" style={{ scale, y }}>
        <BgVideo className="gr-hero-v" />
      </motion.div>
      <div className="gr-hero-shade" />
      <Embers n={30} />
      <div className="gr-hero-in">
        <motion.p className="gr-kicker" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 2.7, duration: 0.8 }}>
          <i /> Bien plus qu'un restaurant <i />
        </motion.p>
        <h1 className="gr-name">
          <Line delay={2.8} className="gr-gold">
            {restaurant.name}
          </Line>
        </h1>
        <motion.p className="gr-sub" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 3.05, duration: 0.9 }}>
          {cuisine && cuisine.length <= 30 ? cuisine : "Maquis & Grillades"}
        </motion.p>
        <motion.p className="gr-script gr-tagline" initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 3.25, duration: 1 }}>
          {tagline}
        </motion.p>
        <Appear delay={3.4} y={16}>
          <p className="gr-lead">{sub}</p>
        </Appear>
        <Appear delay={3.55} y={16}>
          <div className="ff-cta">
            <a className="ff-btn ff-btn-red ff-btn-lg" href={viewHref("reservation")}>
              <CalendarDays size={18} /> Réserver une table <ArrowRight size={18} />
            </a>
            <a className="ff-btn ff-btn-line ff-btn-lg gr-ghost" href={viewHref("experience")}>
              <Play size={16} /> Découvrir notre univers
            </a>
          </div>
        </Appear>
        {reviews.length > 0 && (
          <Appear delay={3.7} y={16}>
            <div className="gr-proof">
              <span className="ff-stars" aria-hidden>
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} size={15} fill="currentColor" style={{ opacity: i < Math.round(rating ?? 0) ? 1 : 0.25 }} />
                ))}
              </span>
              <b>{(rating ?? 0).toFixed(1)}/5</b> · {reviews.length} avis clients
            </div>
          </Appear>
        )}
      </div>
    </section>
  );
}

/* ---------- Notre histoire : bandeau crème aux courbes ---------- */

const PERKS = [
  { i: ChefHat, t: "Une cuisine généreuse" },
  { i: Flame, t: "Cuisson au feu de bois" },
  { i: Users, t: "Une ambiance conviviale" },
  { i: Heart, t: "Un lieu de partage" },
];

function StoryBand({ restaurant, about }: { restaurant: TemplateProps["restaurant"]; about: string }) {
  return (
    <section className="gr-cream gr-story">
      <Wave pos="top" />
      <Leaf className="gr-leaf gr-leaf-r" />
      <div className="gr-story-in">
        <motion.div
          className="gr-blob"
          initial={{ opacity: 0, scale: 0.88, x: -60 }}
          whileInView={{ opacity: 1, scale: 1, x: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
        >
          <img src={mu(PHOTOS[2].src)} alt={PHOTOS[2].alt} style={{ objectPosition: ps(PHOTOS[2].src, PHOTOS[2].pos) }} />
        </motion.div>
        <div className="gr-story-copy">
          <p className="gr-eyebrow">Notre histoire</p>
          <h2 className="gr-h2">
            <Line>Une passion née</Line>
            <Line delay={0.1}>du goût du partage</Line>
          </h2>
          <Appear delay={0.15} y={18}>
            <p className="gr-p">{about}</p>
          </Appear>
          <Appear delay={0.3} y={18}>
            <a className="ff-btn ff-btn-red" href={viewHref("experience")}>
              En savoir plus <ArrowRight size={16} />
            </a>
          </Appear>
        </div>
        <ul className="gr-perks" aria-label={`Ce qui fait ${restaurant.name}`}>
          {PERKS.map((p, k) => (
            <motion.li
              key={p.t}
              initial={{ opacity: 0, x: 40 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.15 + k * 0.1, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            >
              <span>
                <p.i size={22} strokeWidth={1.6} />
              </span>
              {p.t}
            </motion.li>
          ))}
        </ul>
      </div>
      <Wave pos="bottom" />
    </section>
  );
}

/* ---------- Nos spécialités : cartes photo plein cadre ---------- */

function pickFeatured(menu: PublicMenuItem[]): PublicMenuItem[] {
  const out: PublicMenuItem[] = [];
  const seen = new Set<string>();
  for (const m of menu) {
    if (!seen.has(m.category)) {
      seen.add(m.category);
      out.push(m);
    }
    if (out.length === 4) return out;
  }
  for (const m of menu) {
    if (out.length === 4) break;
    if (!out.includes(m)) out.push(m);
  }
  return out;
}

function Specialties({
  menu,
  onOpen,
  onAdd,
  canAdd,
}: {
  menu: PublicMenuItem[];
  onOpen: (d: PublicMenuItem, pt: Pt) => void;
  onAdd: (d: PublicMenuItem) => void;
  canAdd: boolean;
}) {
  const items = useMemo(() => pickFeatured(menu), [menu]);
  return (
    <section className="gr-spec">
      <div className="gr-spec-head">
        <span className="gr-rule" />
        <h2 className="gr-h2 gr-center">Nos Spécialités</h2>
        <span className="gr-rule" />
      </div>
      <p className="gr-spec-sub">Des plats savoureux, préparés avec passion</p>
      <div className="gr-spec-grid">
        {items.map((d, k) => (
          <motion.article
            key={d.id}
            className="gr-spec-card"
            initial={{ opacity: 0, y: 70, clipPath: "inset(20% 0 0 0)" }}
            whileInView={{ opacity: 1, y: 0, clipPath: "inset(0% 0 0 0)" }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ delay: k * 0.1, duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          >
            <button className="gr-spec-open" onClick={(e) => onOpen(d, { x: e.clientX, y: e.clientY })} aria-label={`Voir ${d.name}`}>
              <div className="gr-spec-pic">
                <FoodPic path={d.image_url} alt={d.name} fallback={PHOTOS[k % PHOTOS.length].src} />
              </div>
              <span className="gr-spec-shade" />
              <span className="gr-spec-txt">
                <b>{d.name}</b>
                {d.description && <small>{d.description}</small>}
                <em>{fcfa(d.price)}</em>
              </span>
            </button>
            {canAdd && (
              <button className="gr-spec-add" onClick={() => onAdd(d)} aria-label={`Ajouter ${d.name}`}>
                <Plus size={18} />
              </button>
            )}
          </motion.article>
        ))}
      </div>
      <div className="gr-center-row">
        <a className="ff-btn ff-btn-line" href={viewHref("menu")}>
          Voir toute la carte <ArrowRight size={16} />
        </a>
      </div>
    </section>
  );
}

/* ---------- La carte au scroll : fond plein écran qui change par catégorie ---------- */

const BG_CYCLE: ({ t: "photo"; i: number } | { t: "video" })[] = [
  { t: "photo", i: 0 },
  { t: "video" },
  { t: "photo", i: 1 },
  { t: "photo", i: 2 },
  { t: "video" },
];

function CarteScene({ menu, onOpen, reduced }: { menu: PublicMenuItem[]; onOpen: (d: PublicMenuItem, pt: Pt) => void; reduced: boolean }) {
  const groups = useMemo(() => groupByCategory(menu).slice(0, 5), [menu]);
  const n = Math.max(groups.length, 1);
  const ref = useRef<HTMLElement | null>(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const zoom = useTransform(p, [0, 1], [1, 1.16]);
  const bar = useTransform(p, [0, 1], ["0%", "100%"]);
  const [k, setK] = useState(0);
  useMotionValueEvent(p, "change", (v) => setK(Math.max(0, Math.min(n - 1, Math.floor(v * n * 0.999)))));
  if (groups.length === 0) return null;
  const [cat, items] = groups[k] ?? groups[0];
  const bg = BG_CYCLE[k % BG_CYCLE.length];
  return (
    <section id="carte" ref={ref} className="gr-carte" style={{ height: reduced ? "auto" : `${n * 80 + 40}vh` }}>
      <div className="gr-carte-stick">
        <div className="gr-carte-bg" aria-hidden>
          <AnimatePresence initial={false}>
            <motion.div
              key={k}
              className="gr-carte-layer"
              initial={{ clipPath: "inset(0 0 0 100%)" }}
              animate={{ clipPath: "inset(0 0 0 0%)" }}
              exit={{ opacity: 1, transition: { duration: 1.1 } }}
              transition={{ duration: 1.05, ease: [0.76, 0, 0.24, 1] }}
            >
              <motion.div className="gr-carte-media" style={{ scale: zoom }}>
                {bg.t === "video" ? (
                  <BgVideo className="gr-carte-img" />
                ) : (
                  <img className="gr-carte-img" src={mu(PHOTOS[bg.i].src)} alt="" style={{ objectPosition: ps(PHOTOS[bg.i].src, PHOTOS[bg.i].pos) }} />
                )}
              </motion.div>
            </motion.div>
          </AnimatePresence>
          <div className="gr-carte-shade" />
        </div>
        <Embers n={18} />
        <div className="gr-carte-in">
          <div className="gr-carte-copy">
            <p className="gr-eyebrow gr-eyebrow-gold">La carte</p>
            <AnimatePresence mode="wait">
              <motion.div
                key={k}
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -30 }}
                transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              >
                <span className="gr-bignum">{String(k + 1).padStart(2, "0")}</span>
                <h2 className="gr-h2 gr-carte-h">{cat}</h2>
                <ul className="gr-menu-list">
                  {items.slice(0, 5).map((d) => (
                    <li key={d.id}>
                      <button onClick={(e) => onOpen(d, { x: e.clientX, y: e.clientY })}>
                        <span className="gr-ml-name">{d.name}</span>
                        <i />
                        <span className="gr-ml-price">{fcfa(d.price)}</span>
                        {d.description && <small>{d.description}</small>}
                      </button>
                    </li>
                  ))}
                </ul>
                <a className="ff-btn ff-btn-red" href={viewHref("menu")}>
                  Toute la carte <ArrowRight size={16} />
                </a>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
        <div className="gr-carte-rail">
          {groups.map(([name], i) => (
            <span key={name} className={i === k ? "on" : i < k ? "done" : ""}>
              {name}
            </span>
          ))}
          <em>
            <motion.i style={{ width: bar }} />
          </em>
        </div>
      </div>
    </section>
  );
}

/* ---------- Ambiance : fond photo + collage ---------- */

function Ambiance() {
  const ref = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["-8%", "8%"]);
  return (
    <section ref={ref} className="gr-amb">
      <div className="gr-amb-bg" aria-hidden>
        <motion.img src={mu(PHOTOS[2].src)} alt="" style={{ y, objectPosition: ps(PHOTOS[2].src, PHOTOS[2].pos) }} />
      </div>
      <div className="gr-amb-shade" />
      <Embers n={14} />
      <div className="gr-amb-in">
        <div className="gr-amb-copy">
          <p className="gr-eyebrow gr-eyebrow-gold">Notre Ambiance</p>
          <h2 className="gr-h2">
            <Line>Un cadre chaleureux</Line>
            <Line delay={0.1}>pour vos moments de partage</Line>
          </h2>
          <Appear delay={0.15} y={18}>
            <p className="gr-lead">
              Un dîner entre amis, un repas en famille ou une grande tablée : ici, tout se partage autour du feu et de bons plats.
            </p>
          </Appear>
          <Appear delay={0.3} y={18}>
            <a className="ff-btn ff-btn-line" href={viewHref("galerie")}>
              Voir la galerie <ArrowRight size={16} />
            </a>
          </Appear>
        </div>
        <div className="gr-collage">
          {[
            { p: PHOTOS[0], cls: "a", r: -6, x: -80 },
            { p: PHOTOS[1], cls: "b", r: 3, x: 0 },
            { p: PHOTOS[2], cls: "c", r: 8, x: 80 },
          ].map(({ p, cls, r, x }, k) => (
            <motion.figure
              key={cls}
              className={`gr-col gr-col-${cls}`}
              initial={{ opacity: 0, x, rotate: r * 2.4 }}
              whileInView={{ opacity: 1, x: 0, rotate: r }}
              whileHover={{ rotate: 0, scale: 1.04, zIndex: 5 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ delay: k * 0.15, duration: 1, ease: [0.16, 1, 0.3, 1] }}
            >
              <img src={mu(p.src)} alt={p.alt} style={{ objectPosition: ps(p.src, p.pos) }} />
            </motion.figure>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- Réservation + localisation + carte ---------- */

function ContactBand({ restaurant, waHref }: { restaurant: TemplateProps["restaurant"]; waHref: string | null }) {
  const hasCity = !!restaurant.address && !!restaurant.city && restaurant.address.toLowerCase().includes(restaurant.city.toLowerCase());
  const address = [restaurant.address, hasCity ? "" : restaurant.city, "Burkina Faso"].filter(Boolean).join(", ");
  const q = encodeURIComponent(address);
  return (
    <section id="localisation" className="gr-contact">
      <motion.div
        className="gr-resa"
        initial={{ opacity: 0, y: 50 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
      >
        <div className="gr-resa-bg" aria-hidden>
          <BgVideo className="gr-resa-v" />
        </div>
        <div className="gr-resa-in">
          <span className="gr-medal">
            <Flame size={34} strokeWidth={1.5} />
          </span>
          <div>
            <p className="gr-script gr-resa-t">Réservez votre table</p>
            <p className="gr-resa-p">Vivez une expérience culinaire inoubliable chez {restaurant.name}.</p>
            <div className="gr-resa-cta">
              <a className="ff-btn ff-btn-yellow" href={viewHref("reservation")}>
                Réserver maintenant <ArrowRight size={16} />
              </a>
              {waHref && (
                <a className="ff-btn ff-btn-line gr-ghost" href={waHref} target="_blank" rel="noreferrer">
                  WhatsApp
                </a>
              )}
            </div>
          </div>
        </div>
      </motion.div>
      <motion.div
        className="gr-loc"
        initial={{ opacity: 0, y: 50 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.9, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
      >
        <span className="gr-pin">
          <MapPin size={26} />
        </span>
        <div>
          <h3 className="gr-script gr-loc-t">Notre Localisation</h3>
          <p>{address}</p>
          {restaurant.hours && (
            <p className="gr-loc-h">
              <Clock size={14} /> {restaurant.hours}
            </p>
          )}
          {restaurant.phone && (
            <p className="gr-loc-h">
              <Phone size={14} /> <a href={`tel:${restaurant.phone}`}>{restaurant.phone}</a>
            </p>
          )}
          <div className="gr-loc-cta">
            <a className="ff-btn ff-btn-line ff-btn-sm" href={`https://www.google.com/maps/search/?api=1&query=${q}`} target="_blank" rel="noreferrer">
              <MapPin size={14} /> Google Maps
            </a>
            <a className="ff-btn ff-btn-line ff-btn-sm" href={`https://www.google.com/maps/dir/?api=1&destination=${q}`} target="_blank" rel="noreferrer">
              <Navigation size={14} /> Itinéraire
            </a>
          </div>
        </div>
      </motion.div>
      <motion.div
        className="gr-map"
        initial={{ opacity: 0, y: 50 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.9, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
      >
        <iframe title={`Carte ${restaurant.name}`} src={`https://www.google.com/maps?q=${q}&z=16&output=embed`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
      </motion.div>
    </section>
  );
}

/* ---------- Témoignages ---------- */

function Testimonials({ reviews }: { reviews: HomeCtx["reviews"] }) {
  const list = reviews.filter((r) => r.comment).slice(0, 3);
  return (
    <section id="avis" className="gr-testi">
      <div className="gr-testi-title">
        <h2 className="gr-script gr-testi-h">Témoignages</h2>
        <p>Ils ont vécu l'expérience, et en parlent mieux que nous.</p>
        <a className="gr-link" href={viewHref("avis")}>
          Tous les avis <ArrowRight size={14} />
        </a>
      </div>
      <div className="gr-testi-grid">
        {list.length === 0 && (
          <div className="gr-tcard gr-tcard-empty">
            <p>Soyez le premier à partager votre expérience.</p>
            <a className="ff-btn ff-btn-red ff-btn-sm" href={viewHref("avis")}>
              Laisser un avis
            </a>
          </div>
        )}
        {list.map((r, k) => (
          <motion.figure
            key={r.id}
            className="gr-tcard"
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            whileHover={{ y: -6 }}
            viewport={{ once: true }}
            transition={{ delay: k * 0.12, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          >
            <header>
              <span className="gr-av">{r.author_name.trim().charAt(0).toUpperCase()}</span>
              <div>
                <b>{r.author_name}</b>
                <span className="ff-stars" aria-label={`${r.rating} sur 5`}>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} size={13} fill="currentColor" style={{ opacity: i < r.rating ? 1 : 0.25 }} />
                  ))}
                </span>
              </div>
            </header>
            <blockquote>« {r.comment} »</blockquote>
          </motion.figure>
        ))}
      </div>
    </section>
  );
}

/* ---------- Accueil ---------- */

function GrillHome(c: HomeCtx) {
  const { restaurant, menu, reviews, waHref, reduced, about, onOpen, onAdd, canAdd } = c;
  return (
    <>
      <GrillHero c={c} />
      <StoryBand restaurant={restaurant} about={about} />
      <Specialties menu={menu} onOpen={onOpen} onAdd={onAdd} canAdd={canAdd} />
      <CarteScene menu={menu} onOpen={onOpen} reduced={reduced} />
      <Ambiance />
      <ContactBand restaurant={restaurant} waHref={waHref} />
      <Testimonials reviews={reviews} />
    </>
  );
}

/* ---------- Page « Notre histoire » ---------- */

function GrillStory({ restaurant, about, stats, reduced }: Parameters<FFSkin["story"]>[0]) {
  return (
    <>
      <PageHero
        crumb="Notre histoire"
        eyebrow="Notre histoire"
        icon={<ChefHat size={14} />}
        title="Le feu,"
        em="notre métier"
        sub={`${restaurant.name} · ${restaurant.city}`}
        photo=""
      />
      <StoryBand restaurant={restaurant} about={about} />
      <section className="gr-stats-sec">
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
      </section>
      <section className="gr-vband">
        <BgVideo className="gr-vband-v" />
        <div className="gr-vband-shade" />
        <Embers n={20} />
        <div className="gr-vband-in">
          <p className="gr-script gr-resa-t">Une table vous attend</p>
          <h2 className="gr-h2 gr-center">Venez partager le feu</h2>
          <div className="ff-band-cta">
            <a className="ff-btn ff-btn-yellow ff-btn-lg" href={viewHref("menu")}>
              Découvrir la carte <ArrowRight size={18} />
            </a>
            <a className="ff-btn ff-btn-line ff-btn-lg gr-ghost" href={viewHref("reservation")}>
              Réserver une table
            </a>
          </div>
        </div>
      </section>
    </>
  );
}


/* ---------- Page réservation ---------- */

function GrillResa({
  restaurant,
  theme,
  waHref,
  reduced,
}: {
  restaurant: TemplateProps["restaurant"];
  theme: Theme;
  waHref: string | null;
  reduced: boolean;
}) {
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress: hp } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const vy = useTransform(hp, [0, 1], ["0%", reduced ? "0%" : "18%"]);
  const stepsRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress: sp } = useScroll({ target: stepsRef, offset: ["start 80%", "end 55%"] });
  const line = useTransform(sp, [0, 1], [0, 1]);
  const steps = [
    { i: <CalendarDays size={26} />, a: "Choisissez", b: "la date et l'heure qui vous conviennent." },
    { i: <Users size={26} />, a: "Précisez", b: "le nombre de convives et l'occasion." },
    { i: <CheckCircle2 size={26} />, a: "Installez-vous", b: "on allume le feu, votre table vous attend." },
  ];
  const formules = [
    { t: "Dîner en famille", p: "Grillades à partager autour d'une grande table.", img: PHOTOS[0] },
    { t: "Plateau entre amis", p: "Brochettes, poulet braisé et boissons fraîches.", img: PHOTOS[2] },
    { t: "Fêtes et événements", p: "Anniversaires, repas d'équipe, service traiteur.", img: PHOTOS[1] },
  ];
  const hasCity = !!restaurant.address && !!restaurant.city && restaurant.address.toLowerCase().includes(restaurant.city.toLowerCase());
  const address = [restaurant.address, hasCity ? "" : restaurant.city].filter(Boolean).join(", ");
  return (
    <>
      <section ref={heroRef} id="reservation" className="gr-rs-hero">
        <motion.div className="gr-rs-media" style={{ y: vy }} aria-hidden>
          <BgVideo className="gr-rs-v" />
        </motion.div>
        <div className="gr-rs-shade" />
        <Embers n={26} />
        <div className="gr-rs-in">
          <div className="gr-rs-copy">
            <motion.span
              className="gr-kicker"
              initial={reduced ? false : { opacity: 0, x: -24 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2, duration: 0.8 }}
            >
              <i /> Réservation <i />
            </motion.span>
            <h1 className="gr-rs-h">
              <Line>Réservez</Line>
              <Line delay={0.12}>votre table</Line>
            </h1>
            <motion.p
              className="gr-script gr-rs-script"
              initial={reduced ? false : { opacity: 0, y: 24, filter: "blur(8px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ delay: 0.55, duration: 1 }}
            >
              au feu de bois
            </motion.p>
            <motion.p
              className="gr-rs-p"
              initial={reduced ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.75, duration: 0.8 }}
            >
              Famille, amis ou collègues : dites-nous quand vous venez, nous préparons la braise.
            </motion.p>
            <motion.ul
              className="gr-rs-chips"
              initial={reduced ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.9, duration: 0.8 }}
            >
              {restaurant.hours && (
                <li>
                  <Clock size={16} /> {restaurant.hours}
                </li>
              )}
              {restaurant.phone && (
                <li>
                  <Phone size={16} /> {restaurant.phone}
                </li>
              )}
              {address && (
                <li>
                  <MapPin size={16} /> {address}
                </li>
              )}
            </motion.ul>
          </div>
          <motion.div
            className="gr-rs-card"
            initial={reduced ? false : { opacity: 0, y: 60, rotate: 1.5 }}
            animate={{ opacity: 1, y: 0, rotate: 0 }}
            transition={{ delay: 0.5, duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
          >
            <span className="gr-rs-glow" aria-hidden />
            <div className="gr-rs-card-in">
              <AdvancedReservationForm restaurantId={restaurant.id} restaurantName={restaurant.name} theme={theme} waLink={waHref} />
            </div>
          </motion.div>
        </div>
      </section>

      <section className="gr-rs-steps">
        <Wave pos="top" />
        <div className="gr-rs-steps-in">
          <p className="gr-script gr-rs-sc">Simple comme un coup de braise</p>
          <h2 className="gr-h2 gr-center">
            <Line>Comment ça marche</Line>
          </h2>
          <div className="gr-rs-track" ref={stepsRef}>
            <svg className="gr-rs-path" viewBox="0 0 1000 40" preserveAspectRatio="none" aria-hidden>
              <path d="M40 20 C200 -6 300 46 500 20 S800 -6 960 20" className="gr-rs-path-bg" />
              <motion.path d="M40 20 C200 -6 300 46 500 20 S800 -6 960 20" className="gr-rs-path-fg" style={{ pathLength: reduced ? 1 : line }} />
            </svg>
            <ol className="gr-rs-list">
              {steps.map((s, k) => (
                <motion.li
                  key={s.a}
                  initial={reduced ? false : { opacity: 0, y: 40, scale: 0.9 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true, amount: 0.5 }}
                  transition={{ delay: k * 0.15, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                >
                  <span className="gr-rs-ic">
                    {s.i}
                    <em>{k + 1}</em>
                  </span>
                  <b>{s.a}</b>
                  <small>{s.b}</small>
                </motion.li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="gr-rs-forms">
        <div className="gr-rs-forms-in">
          <h2 className="gr-h2 gr-center gr-on-dark">
            <Line>Pour chaque occasion</Line>
          </h2>
          <ul className="gr-rs-fgrid">
            {formules.map((f, k) => (
              <motion.li
                key={f.t}
                initial={reduced ? false : { opacity: 0, y: 60 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ delay: k * 0.14, duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
              >
                <img src={mu(f.img.src)} alt={f.img.alt} loading="lazy" style={{ objectPosition: ps(f.img.src, f.img.pos) }} />
                <span className="gr-rs-fshade" />
                <div>
                  <b>{f.t}</b>
                  <small>{f.p}</small>
                </div>
              </motion.li>
            ))}
          </ul>
        </div>
      </section>

      <section className="gr-vband gr-rs-end">
        <BgVideo className="gr-vband-v" />
        <div className="gr-vband-shade" />
        <Embers n={18} />
        <div className="gr-vband-in">
          <p className="gr-script gr-resa-t">Une question avant de venir ?</p>
          <h2 className="gr-h2 gr-center">Écrivez-nous, on répond vite</h2>
          <div className="ff-band-cta">
            {waHref && (
              <a className="ff-btn ff-btn-yellow ff-btn-lg" href={waHref} target="_blank" rel="noopener noreferrer">
                Réserver sur WhatsApp <ArrowRight size={18} />
              </a>
            )}
            <a className="ff-btn ff-btn-line ff-btn-lg gr-ghost" href={viewHref("localisation")}>
              Voir l'accès
            </a>
          </div>
        </div>
      </section>
    </>
  );
}

/* ---------- Habillage ---------- */

const GRILL_CSS = `
.gr { --gr-cream: #f6ecd8; font-family: 'DM Sans', system-ui, sans-serif; }
.gr .ff-h1, .gr .ff-h2, .gr .ff-cat-title, .gr .ff-order-h, .gr .ff-dish-title, .gr .ff-mobnav a, .gr .ff-score-n, .gr .ff-stats b, .gr .ff-ticket-brand, .gr .ff-ticket-total strong, .gr .ff-steps .ff-step-n, .gr .ff-phero-h { font-family: 'Playfair Display', Georgia, serif; font-style: italic; text-transform: none; letter-spacing: 0; font-weight: 700; }
.gr .ff-h2 { font-size: clamp(2rem, 5vw, 3.4rem); line-height: 1.08; }
.gr em { font-style: italic; }
.gr .ff-btn { border-radius: 999px; font-weight: 600; letter-spacing: .01em; }
.gr .ff-btn-line { border-color: var(--ff-yellow); color: var(--ff-text); }
.gr .ff-btn-line:hover { background: var(--ff-yellow); color: #1a1100; }
.gr .ff-tag { background: none; border: 0; padding: 0; color: var(--ff-yellow); text-transform: none; letter-spacing: .02em; font-size: 1rem; font-weight: 600; }
.gr .ff-tag svg { display: none; }
.gr .ff-tag::after { content: ""; display: inline-block; width: 36px; height: 1px; background: currentColor; margin-left: 12px; vertical-align: middle; }
.gr .ff-links a.on { background: var(--ff-red); color: #fff; padding: 8px 16px; border-radius: 999px; }
.gr .ff-links a { padding: 8px 14px; border-radius: 999px; }
.gr .ff-links .ff-ul { display: none; }
.gr .ff-links { gap: 4px; }
.gr .ff-pills button { border-radius: 999px; }
.gr .ff-card, .gr .ff-glass, .gr .ff-modecard, .gr .ff-oline, .gr .ff-stats li, .gr .ff-score, .gr .ff-steps li, .gr .ff-loc-cards li { border-radius: 18px; }
.gr .ff-stats b { color: var(--ff-yellow); }
.gr .ff-stats b, .gr .ff-stats b * { font: inherit; color: inherit; font-size: clamp(2rem, 5vw, 3rem); }
.gr .ff-logo-name { font-family: 'Playfair Display', serif; font-style: italic; font-weight: 700; }
.gr .ff-footer { border-top: 1px solid var(--ff-border); }

.gr-script { font-family: 'Great Vibes', cursive; font-weight: 400; font-style: normal; }
.gr-gold { background: linear-gradient(180deg, #fbe6a2 0%, #e2b24c 48%, #a8741f 100%); -webkit-background-clip: text; background-clip: text; color: transparent !important; }
.gr-center { text-align: center; }
.gr-center-row { display: flex; justify-content: center; margin-top: 44px; }
.gr-h2 { font-family: 'Playfair Display', Georgia, serif; font-style: italic; font-weight: 700; font-size: clamp(2rem, 5vw, 3.4rem); line-height: 1.08; margin: 0; }
.gr-eyebrow { color: var(--ff-red); font-weight: 600; font-size: 1.05rem; margin: 0 0 12px; display: flex; align-items: center; gap: 12px; }
.gr-eyebrow::after { content: ""; width: 38px; height: 1px; background: currentColor; }
.gr-eyebrow-gold { color: var(--ff-yellow); }
.gr-p { color: #4a3a30; line-height: 1.7; margin: 18px 0 26px; max-width: 52ch; }
.gr-lead { color: color-mix(in srgb, var(--ff-text) 86%, transparent); line-height: 1.65; margin: 16px 0 26px; max-width: 50ch; font-size: 1.02rem; }
.gr-link { display: inline-flex; align-items: center; gap: 6px; color: var(--ff-yellow); font-weight: 600; margin-top: 14px; }
.gr-link:hover { text-decoration: underline; }
.gr-ghost { border-color: rgba(255,255,255,.7) !important; color: #fff !important; background: rgba(0,0,0,.25); backdrop-filter: blur(6px); }
.gr-ghost:hover { background: #fff !important; color: #111 !important; }

/* embers */
.gr-embers { position: absolute; inset: 0; overflow: hidden; pointer-events: none; z-index: 2; }
.gr-embers i { position: absolute; bottom: -12px; left: var(--x); width: var(--s); height: var(--s); border-radius: 50%; background: var(--ff-yellow); box-shadow: 0 0 10px 3px #ff5a1f; opacity: 0; animation: gr-rise var(--d) linear infinite; animation-delay: var(--dl); }
@keyframes gr-rise { 0% { transform: translate(0, 0); opacity: 0; } 12% { opacity: .95; } 100% { transform: translate(var(--dx), -105vh); opacity: 0; } }

/* intro */
.gr-intro { position: fixed; inset: 0; z-index: 200; background: #000; display: grid; place-items: center; overflow: hidden; }
.gr-intro-v { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.gr-intro-shade { position: absolute; inset: 0; background: radial-gradient(70% 70% at 50% 50%, rgba(11,4,5,.55), rgba(11,4,5,.9)); }
.gr-intro-c { position: relative; z-index: 2; text-align: center; display: grid; gap: 6px; justify-items: center; padding: 0 20px; }
.gr-intro-c .gr-script { font-size: clamp(1.6rem, 5vw, 2.6rem); color: var(--ff-yellow); }
.gr-intro-name { overflow: hidden; padding: 4px 0 10px; }
.gr-intro-name b { display: block; font-family: 'Playfair Display', serif; font-weight: 800; text-transform: uppercase; letter-spacing: .06em; font-size: clamp(2rem, 8vw, 5rem); background: linear-gradient(180deg, #fbe6a2, #e2b24c 50%, #a8741f); -webkit-background-clip: text; background-clip: text; color: transparent; }
.gr-intro-c i { display: block; width: min(320px, 60vw); height: 2px; background: var(--ff-yellow); transform-origin: 0 50%; }

/* hero */
.gr-hero { position: relative; min-height: 100svh; display: grid; align-items: center; overflow: hidden; padding: 120px clamp(18px, 6vw, 90px) 140px; }
.gr-hero-media { position: absolute; inset: -4%; will-change: transform; }
.gr-hero-v { width: 100%; height: 100%; object-fit: cover; display: block; filter: saturate(1.2) contrast(1.1) brightness(1.05); }
.gr-hero-media::after { content: ""; position: absolute; inset: 0; background-image: radial-gradient(rgba(0,0,0,.35) 1px, transparent 1px); background-size: 3px 3px; opacity: .5; mix-blend-mode: multiply; pointer-events: none; }
.gr-hero-shade { position: absolute; inset: 0; background: linear-gradient(90deg, rgba(11,4,5,.88) 0%, rgba(11,4,5,.5) 40%, rgba(11,4,5,.08) 75%, transparent 100%), linear-gradient(0deg, rgba(11,4,5,.8) 0%, transparent 30%); }
@media (max-width: 800px) { .gr-hero-shade { background: linear-gradient(0deg, rgba(11,4,5,.94) 0%, rgba(11,4,5,.7) 55%, rgba(11,4,5,.4) 100%); } .gr-hero { align-items: end; } }
.gr-hero-in { position: relative; z-index: 3; max-width: 1320px; width: 100%; margin: 0 auto; display: grid; gap: 4px; justify-items: start; }
.gr-kicker { display: flex; align-items: center; gap: 12px; color: #fff; font-size: 1rem; margin: 0 0 14px; }
.gr-kicker i { width: 30px; height: 1px; background: var(--ff-yellow); }
.gr-name { font-family: 'Playfair Display', Georgia, serif; font-weight: 800; text-transform: uppercase; letter-spacing: .03em; line-height: .98; font-size: clamp(2.6rem, 8.6vw, 6.6rem); margin: 0; max-width: 14ch; }
.gr-sub { font-family: 'Playfair Display', serif; font-style: italic; font-weight: 600; color: #fff; font-size: clamp(1.8rem, 4.6vw, 3.4rem); margin: 6px 0 0; }
.gr-tagline { color: var(--ff-yellow); font-size: clamp(2rem, 5vw, 3.6rem); margin: 4px 0 8px; transform: rotate(-3deg); transform-origin: 0 50%; }
.gr-hero .gr-lead { color: rgba(255,255,255,.88); max-width: 44ch; margin: 6px 0 22px; }
.gr-proof { display: flex; align-items: center; gap: 10px; margin-top: 22px; color: rgba(255,255,255,.85); font-size: .9rem; }
.gr-proof b { color: #fff; }
.gr-proof .ff-stars { color: var(--ff-yellow); display: inline-flex; gap: 2px; }

/* vagues + bandeau crème */
.gr-cream { position: relative; background: var(--gr-cream); color: #2a0d0b; }
.gr-wave { position: absolute; left: 0; width: 100%; height: clamp(40px, 7vw, 90px); z-index: 3; display: block; }
.gr-wave-top { top: 1px; transform: translateY(-100%); }
.gr-wave-bottom { bottom: 1px; transform: translateY(100%); }
.gr-story { padding: clamp(40px, 6vw, 80px) clamp(18px, 5vw, 70px); margin-top: -1px; }
.gr-story-in { max-width: 1320px; margin: 0 auto; display: grid; gap: 36px; align-items: center; position: relative; z-index: 2; }
@media (min-width: 900px) { .gr-story-in { grid-template-columns: 1.05fr 1fr; } }
@media (min-width: 1200px) { .gr-story-in { grid-template-columns: 1.1fr 1fr .8fr; gap: 56px; } }
.gr-blob { position: relative; aspect-ratio: 1.25 / 1; overflow: hidden; border-radius: 58% 42% 52% 48% / 52% 58% 42% 48%; animation: gr-morph 14s ease-in-out infinite alternate; box-shadow: 0 30px 60px -28px rgba(80,20,10,.55); border: 6px solid #fff8e8; }
.gr-blob img { width: 100%; height: 100%; object-fit: cover; display: block; transform: scale(1.08); }
@keyframes gr-morph { 0% { border-radius: 58% 42% 52% 48% / 52% 58% 42% 48%; } 50% { border-radius: 44% 56% 40% 60% / 60% 42% 58% 40%; } 100% { border-radius: 52% 48% 60% 40% / 44% 56% 44% 56%; } }
.gr-story .gr-h2 { color: #3a0f0c; }
.gr-perks { list-style: none; margin: 0; padding: 0 0 0 28px; display: grid; gap: 18px; border-left: 1px solid rgba(120,70,20,.3); }
@media (max-width: 1199px) { .gr-perks { grid-column: 1 / -1; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); border-left: 0; padding: 0; } }
.gr-perks li { display: flex; align-items: center; gap: 14px; font-weight: 500; color: #3a2a20; }
.gr-perks li span { flex: none; width: 46px; height: 46px; border-radius: 50%; display: grid; place-items: center; background: #f1d9a4; color: #8a4a12; border: 1px solid #d9b46a; }
.gr-leaf { position: absolute; width: 90px; opacity: .6; pointer-events: none; z-index: 1; }
.gr-leaf-r { right: 1%; top: 6%; transform: rotate(28deg); }

/* spécialités */
.gr-spec { position: relative; padding: clamp(70px, 9vw, 120px) clamp(16px, 5vw, 64px); background: radial-gradient(60% 40% at 50% 0%, color-mix(in srgb, var(--ff-red) 30%, transparent), transparent 70%), var(--ff-bg); }
.gr-spec-head { display: flex; align-items: center; gap: 24px; max-width: 900px; margin: 0 auto; }
.gr-rule { flex: 1; height: 1px; background: linear-gradient(90deg, transparent, var(--ff-yellow)); }
.gr-spec-head .gr-rule:last-child { background: linear-gradient(270deg, transparent, var(--ff-yellow)); }
.gr-spec-sub { text-align: center; color: var(--ff-muted); margin: 10px 0 40px; }
.gr-spec-grid { max-width: 1320px; margin: 0 auto; display: grid; gap: 16px; grid-template-columns: repeat(4, 1fr); }
@media (max-width: 1000px) { .gr-spec-grid { grid-template-columns: repeat(2, 1fr); } }
@media (max-width: 520px) { .gr-spec-grid { gap: 10px; } }
.gr-spec-card { position: relative; border-radius: 16px; overflow: hidden; border: 1px solid var(--ff-border); aspect-ratio: 3 / 4; background: #120707; }
.gr-spec-open { position: absolute; inset: 0; width: 100%; text-align: left; color: #fff; }
.gr-spec-pic { position: absolute; inset: 0; transition: transform 1.2s cubic-bezier(.16,1,.3,1); }
.gr-spec-card:hover .gr-spec-pic { transform: scale(1.1); }
.gr-spec-shade { position: absolute; inset: 0; background: linear-gradient(0deg, rgba(11,4,5,.95) 0%, rgba(11,4,5,.25) 52%, transparent 100%); }
.gr-spec-txt { position: absolute; left: 0; right: 0; bottom: 0; padding: 18px; display: grid; gap: 4px; }
.gr-spec-txt b { font-family: 'Playfair Display', serif; font-size: 1.2rem; font-weight: 600; }
.gr-spec-txt small { color: rgba(255,255,255,.78); font-size: .82rem; line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.gr-spec-txt em { font-style: normal; color: var(--ff-yellow); font-weight: 700; margin-top: 4px; }
.gr-spec-card::after { content: ""; position: absolute; inset: 0; border-radius: 16px; box-shadow: inset 0 0 0 1px transparent; transition: box-shadow .4s; pointer-events: none; }
.gr-spec-card:hover::after { box-shadow: inset 0 0 0 2px var(--ff-yellow); }
.gr-spec-add { position: absolute; top: 12px; right: 12px; z-index: 3; width: 38px; height: 38px; border-radius: 50%; display: grid; place-items: center; background: var(--ff-red); color: #fff; box-shadow: 0 8px 20px rgba(0,0,0,.45); transition: transform .3s; }
.gr-spec-add:hover { transform: scale(1.12) rotate(90deg); }

/* la carte au scroll */
.gr-carte { position: relative; background: #000; }
.gr-carte-stick { position: sticky; top: 0; height: 100svh; overflow: hidden; }
.gr-carte-bg { position: absolute; inset: 0; }
.gr-carte-layer { position: absolute; inset: 0; overflow: hidden; }
.gr-carte-media { position: absolute; inset: -3%; }
.gr-carte-img { width: 100%; height: 100%; object-fit: cover; display: block; }
.gr-carte-shade { position: absolute; inset: 0; background: linear-gradient(90deg, rgba(11,4,5,.94) 0%, rgba(11,4,5,.7) 45%, rgba(11,4,5,.2) 100%); }
@media (max-width: 800px) { .gr-carte-shade { background: linear-gradient(0deg, rgba(11,4,5,.96) 0%, rgba(11,4,5,.78) 60%, rgba(11,4,5,.4) 100%); } }
.gr-carte-in { position: relative; z-index: 3; height: 100%; max-width: 1320px; margin: 0 auto; padding: 90px clamp(18px, 5vw, 64px) 90px; display: grid; align-items: center; }
.gr-carte-copy { max-width: 560px; color: #fff; }
.gr-bignum { display: block; font-family: 'Playfair Display', serif; font-weight: 800; font-size: clamp(3.4rem, 10vw, 7rem); line-height: .9; color: transparent; -webkit-text-stroke: 1.5px var(--ff-yellow); }
.gr-carte-h { color: #fff; margin: 4px 0 18px; }
.gr-menu-list { list-style: none; margin: 0 0 24px; padding: 0; display: grid; gap: 4px; }
.gr-menu-list button { width: 100%; display: grid; grid-template-columns: auto 1fr auto; align-items: baseline; gap: 10px; text-align: left; padding: 9px 0; color: #fff; border-bottom: 1px solid rgba(255,255,255,.1); }
.gr-menu-list button:hover .gr-ml-name { color: var(--ff-yellow); }
.gr-ml-name { font-weight: 600; font-size: 1.05rem; transition: color .25s; }
.gr-menu-list i { height: 0; border-bottom: 1.5px dotted rgba(226,178,76,.6); transform: translateY(-4px); }
.gr-ml-price { color: var(--ff-yellow); font-weight: 700; white-space: nowrap; }
.gr-menu-list small { grid-column: 1 / -1; color: rgba(255,255,255,.7); font-size: .82rem; margin-top: -2px; }
@media (max-width: 800px) { .gr-menu-list li:nth-child(n+4) { display: none; } .gr-carte-in { align-items: end; padding-bottom: 80px; } .gr-bignum { font-size: 3rem; } }
.gr-carte-rail { position: absolute; z-index: 4; left: clamp(18px, 5vw, 64px); right: clamp(18px, 5vw, 64px); bottom: 24px; display: flex; gap: clamp(10px, 3vw, 34px); align-items: center; flex-wrap: wrap; font-size: .78rem; text-transform: uppercase; letter-spacing: .14em; color: rgba(255,255,255,.5); }
.gr-carte-rail span { transition: color .4s; }
.gr-carte-rail span.on { color: var(--ff-yellow); }
.gr-carte-rail span.done { color: rgba(255,255,255,.85); }
.gr-carte-rail em { position: absolute; left: 0; right: 0; bottom: -10px; height: 2px; background: rgba(255,255,255,.15); }
.gr-carte-rail em i { display: block; height: 100%; background: var(--ff-yellow); }

/* ambiance */
.gr-amb { position: relative; overflow: hidden; padding: clamp(70px, 10vw, 130px) clamp(16px, 5vw, 64px); }
.gr-amb-bg { position: absolute; inset: -10% 0; }
.gr-amb-bg img { width: 100%; height: 100%; object-fit: cover; filter: blur(2px) saturate(1.1); }
.gr-amb-shade { position: absolute; inset: 0; background: linear-gradient(90deg, rgba(11,4,5,.94) 0%, rgba(11,4,5,.78) 50%, rgba(11,4,5,.5) 100%); }
.gr-amb-in { position: relative; z-index: 3; max-width: 1320px; margin: 0 auto; display: grid; gap: 50px; align-items: center; color: #fff; }
@media (min-width: 960px) { .gr-amb-in { grid-template-columns: 1fr 1.25fr; } }
.gr-collage { position: relative; height: clamp(300px, 46vw, 460px); }
.gr-col { position: absolute; margin: 0; overflow: hidden; border: 5px solid #fff8e8; border-radius: 6px; box-shadow: 0 30px 60px -20px rgba(0,0,0,.8); }
.gr-col img { width: 100%; height: 100%; object-fit: cover; display: block; }
.gr-col-a { left: 0; top: 14%; width: 34%; height: 66%; }
.gr-col-b { left: 30%; top: 0; width: 38%; height: 82%; z-index: 2; }
.gr-col-c { right: 0; top: 12%; width: 36%; height: 72%; z-index: 1; }

/* contact */
.gr-contact { display: grid; gap: 16px; padding: 24px clamp(16px, 5vw, 64px) 40px; background: var(--ff-bg); max-width: none; }
@media (min-width: 1000px) { .gr-contact { grid-template-columns: 1.1fr 1fr 1.1fr; align-items: stretch; } }
.gr-resa { position: relative; overflow: hidden; border-radius: 22px; min-height: 240px; display: grid; align-items: center; border: 1px solid var(--ff-border); }
.gr-resa-bg { position: absolute; inset: 0; }
.gr-resa-v { width: 100%; height: 100%; object-fit: cover; }
.gr-resa-bg::after { content: ""; position: absolute; inset: 0; background: linear-gradient(100deg, rgba(120,8,10,.93), rgba(150,12,14,.72)); }
.gr-resa-in { position: relative; z-index: 2; display: flex; gap: 20px; align-items: center; padding: 28px; color: #fff; }
.gr-medal { flex: none; width: 76px; height: 76px; border-radius: 50%; display: grid; place-items: center; color: #3a1600; background: linear-gradient(160deg, #fbe6a2, #c8922f); box-shadow: 0 0 0 6px rgba(226,178,76,.25); }
.gr-resa-t { font-size: clamp(2rem, 4vw, 2.8rem); color: #fff; margin: 0; line-height: 1.1; }
.gr-resa-p { margin: 6px 0 16px; color: rgba(255,255,255,.88); max-width: 34ch; }
.gr-resa-cta { display: flex; gap: 10px; flex-wrap: wrap; }
.gr-loc { display: flex; gap: 18px; align-items: center; padding: 26px; border-radius: 22px; background: var(--ff-surface); border: 1px solid var(--ff-border); }
.gr-pin { flex: none; width: 56px; height: 56px; border-radius: 50%; display: grid; place-items: center; color: var(--ff-yellow); background: color-mix(in srgb, var(--ff-yellow) 14%, transparent); border: 1px solid var(--ff-border); }
.gr-loc-t { font-size: 2rem; margin: 0 0 6px; color: var(--ff-yellow); }
.gr-loc p { margin: 3px 0; color: var(--ff-muted); line-height: 1.5; }
.gr-loc-h { display: flex; align-items: center; gap: 8px; }
.gr-loc-h a:hover { color: var(--ff-yellow); }
.gr-loc-cta { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 12px; }
.gr-map { position: relative; border-radius: 22px; overflow: hidden; min-height: 240px; border: 1px solid var(--ff-border); background: var(--ff-surface); }
.gr-map iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; }
.gr[data-theme="dark"] .gr-map iframe { filter: invert(.92) hue-rotate(180deg) saturate(.8) contrast(.92); }

/* témoignages */
.gr-testi { display: grid; gap: 28px; padding: clamp(40px, 6vw, 70px) clamp(16px, 5vw, 64px) clamp(60px, 8vw, 100px); background: var(--ff-bg); align-items: center; }
@media (min-width: 1000px) { .gr-testi { grid-template-columns: .7fr 2fr; } }
.gr-testi-h { font-size: clamp(2.6rem, 5vw, 3.8rem); margin: 0; color: var(--ff-text); line-height: 1.1; }
.gr-testi-title p { color: var(--ff-muted); font-style: italic; max-width: 28ch; margin: 8px 0 0; }
.gr-testi-grid { display: grid; gap: 14px; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); }
.gr-tcard { margin: 0; padding: 20px; border-radius: 18px; background: var(--ff-surface); border: 1px solid var(--ff-border); display: grid; gap: 12px; }
.gr-tcard header { display: flex; gap: 12px; align-items: center; }
.gr-tcard header b { display: block; }
.gr-tcard .ff-stars { color: var(--ff-yellow); display: inline-flex; gap: 2px; }
.gr-av { flex: none; width: 46px; height: 46px; border-radius: 50%; display: grid; place-items: center; font-weight: 700; color: #2a1200; background: linear-gradient(160deg, #fbe6a2, #c8922f); }
.gr-tcard blockquote { margin: 0; color: var(--ff-muted); line-height: 1.6; font-style: italic; }
.gr-tcard-empty { align-content: center; justify-items: start; }

/* pages */
.gr .ff-phero-bg img { filter: saturate(1.15) contrast(1.05); object-position: 50% 55%; }
.gr .ff-phero-shade { background: linear-gradient(90deg, rgba(11,4,5,.94) 0%, rgba(11,4,5,.7) 55%, rgba(11,4,5,.4) 100%), linear-gradient(0deg, var(--ff-bg) 0%, transparent 30%); }
.gr .ff-phero-h, .gr .ff-phero .ff-lead { color: #fff; }
.gr .ff-crumb { color: rgba(255,255,255,.75); }
.gr .ff-phero-fx { background: radial-gradient(70% 100% at 80% 110%, color-mix(in srgb, var(--ff-red) 70%, transparent), transparent 70%), var(--ff-bg2); }
.gr-stats-sec { padding: clamp(50px, 7vw, 90px) clamp(16px, 5vw, 64px); background: var(--ff-bg); }
.gr-stats-sec .ff-stats { margin: 0 auto; max-width: 1100px; }
.gr-vband { position: relative; overflow: hidden; display: grid; place-items: center; min-height: 70svh; padding: 80px clamp(16px, 5vw, 64px); }
.gr-vband-v { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.gr-vband-shade { position: absolute; inset: 0; background: radial-gradient(70% 70% at 50% 50%, rgba(11,4,5,.55), rgba(11,4,5,.92)); }
.gr-vband-in { position: relative; z-index: 3; text-align: center; color: #fff; display: grid; gap: 8px; justify-items: center; }
.gr-vband .gr-h2 { color: #fff; }
.gr-rs-hero { position: relative; min-height: 100svh; overflow: hidden; display: grid; align-items: center; padding: 120px clamp(16px, 5vw, 80px) 140px; }
.gr-rs-media { position: absolute; inset: -4% 0; }
.gr-rs-v { width: 100%; height: 100%; object-fit: cover; filter: saturate(1.2) contrast(1.1) brightness(1.02); }
.gr-rs-shade { position: absolute; inset: 0; background: linear-gradient(90deg, rgba(11,4,5,.9) 0%, rgba(11,4,5,.6) 50%, rgba(11,4,5,.35) 100%); }
.gr-rs-in { position: relative; z-index: 3; width: 100%; max-width: 1300px; margin: 0 auto; display: grid; gap: 40px; align-items: center; }
@media (min-width: 960px) { .gr-rs-in { grid-template-columns: 1fr 480px; gap: 70px; } }
.gr-rs-h { margin: 14px 0 0; font-family: 'Playfair Display', serif; font-weight: 800; font-size: clamp(2.8rem, 7vw, 5.6rem); line-height: 1.02; background: linear-gradient(180deg, #f6d98a, #c98f2c); -webkit-background-clip: text; background-clip: text; color: transparent; }
.gr-rs-script { margin: 6px 0 0; font-size: clamp(2rem, 4.4vw, 3.2rem); color: var(--ff-yellow); font-family: 'Great Vibes', cursive; }
.gr-rs-p { margin: 14px 0 0; max-width: 46ch; color: rgba(255,255,255,.88); font-size: 1.05rem; line-height: 1.6; }
.gr-rs-chips { list-style: none; margin: 22px 0 0; padding: 0; display: flex; flex-wrap: wrap; gap: 10px; }
.gr-rs-chips li { display: inline-flex; align-items: center; gap: 8px; padding: 9px 16px; border-radius: 999px; border: 1px solid rgba(226,178,76,.45); background: rgba(11,4,5,.55); color: #f6ead7; font-size: .9rem; backdrop-filter: blur(8px); }
.gr-rs-chips svg { color: var(--ff-yellow); flex: none; }
.gr-rs-card { position: relative; border-radius: 24px; padding: 2px; background: rgba(226,178,76,.25); overflow: hidden; }
.gr-rs-glow { position: absolute; inset: -60%; background: conic-gradient(from 0deg, transparent 0 70%, #e2b24c 85%, #ff5a1f 95%, transparent 100%); animation: gr-spin 7s linear infinite; }
.gr-rs-card-in { position: relative; border-radius: 22px; background: rgba(15,6,7,.9); backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px); padding: clamp(18px, 3.4vw, 30px); }
@keyframes gr-spin { to { transform: rotate(360deg); } }
.gr-rs-steps { background: var(--gr-cream); color: #2a0d0b; padding: clamp(50px, 8vw, 100px) clamp(16px, 5vw, 64px); position: relative; }
.gr-rs-steps-in { max-width: 1100px; margin: 0 auto; }
.gr-rs-sc { text-align: center; margin: 0; font-size: clamp(1.8rem, 3.6vw, 2.6rem); color: #a50d10; }
.gr-rs-steps .gr-h2 { color: #2a0d0b; }
.gr-rs-track { position: relative; margin-top: 44px; }
.gr-rs-path { position: absolute; left: 0; right: 0; top: 34px; width: 100%; height: 40px; display: none; }
@media (min-width: 800px) { .gr-rs-path { display: block; } }
.gr-rs-path-bg { fill: none; stroke: rgba(165,13,16,.2); stroke-width: 2; stroke-dasharray: 6 8; vector-effect: non-scaling-stroke; }
.gr-rs-path-fg { fill: none; stroke: #b5812a; stroke-width: 3; stroke-linecap: round; vector-effect: non-scaling-stroke; }
.gr-rs-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 34px; position: relative; }
@media (min-width: 800px) { .gr-rs-list { grid-template-columns: repeat(3, 1fr); gap: 30px; } }
.gr-rs-list li { display: grid; justify-items: center; text-align: center; gap: 8px; }
.gr-rs-ic { position: relative; width: 72px; height: 72px; border-radius: 50%; display: grid; place-items: center; background: #a50d10; color: #f6d98a; box-shadow: 0 0 0 6px var(--gr-cream), 0 0 0 7px rgba(181,129,42,.6), 0 14px 30px rgba(165,13,16,.35); }
.gr-rs-ic em { position: absolute; top: -4px; right: -4px; width: 26px; height: 26px; border-radius: 50%; background: #e2b24c; color: #2a0d0b; font: 700 .8rem 'DM Sans', sans-serif; display: grid; place-items: center; font-style: normal; }
.gr-rs-list b { font-family: 'Playfair Display', serif; font-size: 1.3rem; }
.gr-rs-list small { color: #7a5c4a; font-size: .95rem; max-width: 26ch; }
.gr-rs-forms { background: #0b0405; padding: clamp(50px, 8vw, 100px) clamp(16px, 5vw, 64px); }
.gr-rs-forms-in { max-width: 1200px; margin: 0 auto; }
.gr-on-dark { color: #f6ead7; }
.gr-rs-fgrid { list-style: none; margin: 36px 0 0; padding: 0; display: grid; gap: 18px; }
@media (min-width: 800px) { .gr-rs-fgrid { grid-template-columns: repeat(3, 1fr); } }
.gr-rs-fgrid li { position: relative; overflow: hidden; border-radius: 22px; min-height: 380px; display: flex; align-items: flex-end; border: 1px solid rgba(226,178,76,.3); }
.gr-rs-fgrid img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; transition: transform 1.4s cubic-bezier(.16,1,.3,1); }
.gr-rs-fgrid li:hover img { transform: scale(1.08); }
.gr-rs-fshade { position: absolute; inset: 0; background: linear-gradient(0deg, rgba(11,4,5,.95) 5%, rgba(11,4,5,.25) 60%, transparent); }
.gr-rs-fgrid li > div { position: relative; padding: 24px; display: grid; gap: 6px; color: #fff; }
.gr-rs-fgrid b { font-family: 'Playfair Display', serif; font-size: 1.5rem; color: #f6d98a; }
.gr-rs-fgrid small { font-size: .95rem; color: rgba(255,255,255,.85); }
.gr-rs-end { min-height: 420px; }
@media (prefers-reduced-motion: reduce) { .gr-rs-glow { animation: none; } }

.gr .ff-resa-shade { background: linear-gradient(90deg, rgba(11,4,5,.92), rgba(11,4,5,.6)); }
`;

const GRILL_SKIN: FFSkin = {
  fonts: FONTS,
  head: "'Playfair Display'",
  cls: "gr",
  css: GRILL_CSS,
  palette,
  pagePhoto: (src) => PAGE_PHOTO[src.split("/").pop() ?? ""] ?? PHOTOS[0].src,
  logo: (n) => <Flame size={n} />,
  home: (c) => <GrillHome {...c} />,
  story: (c) => <GrillStory {...c} />,
  intro: (name) => <GrillIntro name={name} />,
  resa: (c) => <GrillResa {...c} />,
  wall: (gallery, restaurant) =>
    [
      ...gallery.slice(0, 9).map((g, k) => ({ src: g.image_url as string | null, alt: `Photo ${k + 1} de ${restaurant.name}`, fallback: undefined as string | undefined })),
      ...PHOTOS.map((p) => ({ src: null as string | null, alt: p.alt, fallback: p.src as string | undefined })),
    ].slice(0, 9),
  searchHint: "Rechercher une brochette, un poulet braisé…",
  menuSub: (n) => `${n} ${n > 1 ? "plats et boissons" : "plat"}, grillés au feu de bois.`,
};

export function TplMotionGrill(props: TemplateProps) {
  return (
    <SmoothScroll>
      <FastfoodShell {...props} skin={GRILL_SKIN} />
    </SmoothScroll>
  );
}

