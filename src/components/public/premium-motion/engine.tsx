import { useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { AnimatePresence, motion, useScroll, useTransform } from "motion/react";
import { Menu as MenuIcon, X, MapPin, Clock, Phone, Star, ArrowUpRight, Plus } from "lucide-react";
import { StorageImage } from "@/components/StorageImage";
import { StorageVideo } from "@/components/StorageVideo";
import {
  AdvancedReservationForm,
  DishModal,
  FloatingWhatsApp,
  ReviewForm,
  ReviewList,
  avgRating,
  fmtPrice,
  groupByCategory,
} from "../shared";
import type { PublicGalleryImage, PublicMenuItem, TemplateProps, Theme } from "../shared";
import {
  Appear,
  CountUp,
  CursorSpotlight,
  IntroCurtain,
  Magnetic,
  Marquee,
  Parallax,
  ScrollProgress,
  ScrollWords,
  SmoothScroll,
  SplitReveal,
  TiltCard,
  useMouseDepth,
  useReducedMotion,
  useSmoothScrollApi,
} from "../motion/kit";

/* ============================================================
   Moteur des templates Premium « motion design »
   Un seul moteur, quatre directions artistiques (voir variants.ts).
   Contenu 100 % piloté par les données du restaurant ; la couleur
   et la police choisies par le client remplacent celles du thème.
   ============================================================ */

export type PmColors = {
  bg: string;
  bg2: string;
  surface: string;
  text: string;
  muted: string;
  accent: string;
  accent2: string;
  ink: string;
  border: string;
};

export type PmVariant = {
  id: "aurum" | "braise" | "neon" | "terroir";
  capsule: string;
  tagline: string;
  fontsUrl: string;
  display: string;
  body: string;
  colors: PmColors;
  hero: "centered" | "split" | "stack" | "collage";
  marquee: string[];
  spotlight: boolean;
  grain: boolean;
  radius: string;
  uppercaseDisplay: boolean;
};

const HEX_RE = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
const FONT_RE = /^[A-Za-z0-9 ]{1,40}$/;

function hexToRgb(hex: string): [number, number, number] {
  let h = hex.replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const luminance = (hex: string) => {
  const [r, g, b] = hexToRgb(hex);
  return 0.299 * r + 0.587 * g + 0.114 * b;
};
const mix = (hex: string, to: string, t: number) => {
  const a = hexToRgb(hex);
  const b = hexToRgb(to);
  const c = a.map((v, i) => Math.round(v + (b[i] - v) * t));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
};

function brand(v: PmVariant, color?: string | null, font?: string | null) {
  const c = color?.trim();
  const f = font?.trim();
  const colors = { ...v.colors };
  if (c && HEX_RE.test(c)) {
    colors.accent = c;
    colors.accent2 = mix(c, "#000000", 0.35);
    colors.ink = luminance(c) > 150 ? "#141414" : "#ffffff";
  }
  const customFont = f && FONT_RE.test(f) ? f : null;
  return { colors, customFont };
}

/* ---------- Image ou repli typographique ---------- */

function Pic({
  path,
  alt,
  letter,
  className,
  colors,
}: {
  path: string | null | undefined;
  alt: string;
  letter: string;
  className?: string;
  colors: PmColors;
}) {
  if (path && path.trim()) {
    return <StorageImage path={path} alt={alt} className={className ?? "pm-img"} />;
  }
  return (
    <div
      className={`${className ?? "pm-img"} pm-fallback`}
      role="img"
      aria-label={alt}
      style={{
        background: `radial-gradient(120% 120% at 20% 10%, ${colors.accent2}, ${colors.surface} 70%)`,
      }}
    >
      <span>{letter}</span>
    </div>
  );
}

/* ---------- Section : signatures en défilement horizontal épinglé ---------- */

function Signatures({
  dishes,
  colors,
  onOpen,
  reduced,
}: {
  dishes: PublicMenuItem[];
  colors: PmColors;
  onOpen: (d: PublicMenuItem) => void;
  reduced: boolean;
}) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [dims, setDims] = useState({ travel: 0, height: 0 });
  const pinned = !reduced && dishes.length >= 3;

  useEffect(() => {
    if (!pinned) return;
    const measure = () => {
      const track = trackRef.current;
      if (!track) return;
      const travel = Math.max(0, track.scrollWidth - window.innerWidth + 48);
      setDims({ travel, height: travel + window.innerHeight });
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (trackRef.current) ro.observe(trackRef.current);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [pinned, dishes.length]);

  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end end"] });
  const x = useTransform(scrollYProgress, [0, 1], [0, -dims.travel]);
  const bar = useTransform(scrollYProgress, [0, 1], ["0%", "100%"]);

  const cards = dishes.map((d, i) => (
    <TiltCard key={d.id} className="pm-sig" onClick={() => onOpen(d)} max={6}>
      <div className="pm-sig-media">
        <Pic path={d.image_url} alt={d.name} letter={d.name.charAt(0)} colors={colors} />
        <span className="pm-sig-num">{String(i + 1).padStart(2, "0")}</span>
      </div>
      <div className="pm-sig-body">
        <small>{d.category}</small>
        <strong>{d.name}</strong>
        <span>{fmtPrice(d.price)}</span>
      </div>
    </TiltCard>
  ));

  if (!pinned) {
    return (
      <section id="signatures" className="pm-section">
        <header className="pm-head">
          <p>Nos signatures</p>
          <SplitReveal text="Les plats qu'on ne rate pas" />
        </header>
        <div className="pm-sig-scroll">{cards}</div>
      </section>
    );
  }

  return (
    <section
      id="signatures"
      ref={sectionRef}
      style={{ height: dims.height || "200vh", position: "relative" }}
    >
      <div className="pm-pin">
        <header className="pm-head pm-head-pin">
          <p>Nos signatures</p>
          <SplitReveal text="Les plats qu'on ne rate pas" />
        </header>
        <motion.div ref={trackRef} className="pm-track" style={{ x }}>
          {cards}
        </motion.div>
        <div className="pm-pin-bar" aria-hidden>
          <motion.i style={{ width: bar, background: colors.accent }} />
        </div>
      </div>
    </section>
  );
}

/* ---------- Section : la carte complète ---------- */

function FullMenu({
  menu,
  colors,
  onOpen,
}: {
  menu: PublicMenuItem[];
  colors: PmColors;
  onOpen: (d: PublicMenuItem) => void;
}) {
  const groups = useMemo(() => groupByCategory(menu), [menu]);
  const [active, setActive] = useState<string>("Tout");
  const names = useMemo(() => ["Tout", ...groups.map(([n]) => n)], [groups]);
  const rows = useMemo(
    () => (active === "Tout" ? menu.filter((m) => m.available) : menu.filter((m) => m.available && m.category === active)),
    [menu, active],
  );

  return (
    <section id="carte" className="pm-section">
      <header className="pm-head">
        <p>La carte</p>
        <SplitReveal text="Tout ce que nous servons" />
      </header>

      {names.length > 2 && (
        <div className="pm-tabs" role="tablist">
          {names.map((n) => (
            <button
              key={n}
              role="tab"
              aria-selected={active === n}
              onClick={() => setActive(n)}
              className={active === n ? "on" : ""}
            >
              {active === n && (
                <motion.span
                  layoutId="pm-tab"
                  className="pm-tab-pill"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                />
              )}
              <span>{n}</span>
            </button>
          ))}
        </div>
      )}

      <ul className="pm-list">
        <AnimatePresence mode="popLayout" initial={false}>
          {rows.map((d, i) => (
            <motion.li
              layout
              key={d.id}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1], delay: Math.min(i, 8) * 0.03 }}
            >
              <button className="pm-row" onClick={() => onOpen(d)}>
                <span className="pm-row-n">{String(i + 1).padStart(2, "0")}</span>
                <span className="pm-row-main">
                  <strong>{d.name}</strong>
                  {d.description && <em>{d.description}</em>}
                </span>
                <span className="pm-row-dots" aria-hidden />
                <span className="pm-row-price">{fmtPrice(d.price)}</span>
                <span className="pm-row-thumb" aria-hidden>
                  <Pic path={d.image_url} alt="" letter={d.name.charAt(0)} colors={colors} />
                </span>
                <span className="pm-row-add" aria-hidden>
                  <Plus size={16} />
                </span>
              </button>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      {!rows.length && <p className="pm-empty">Le menu arrive très bientôt.</p>}
    </section>
  );
}

/* ---------- Section : galerie en colonnes parallaxe ---------- */

function Gallery({
  gallery,
  colors,
  name,
}: {
  gallery: PublicGalleryImage[];
  colors: PmColors;
  name: string;
}) {
  const [open, setOpen] = useState<number | null>(null);
  const cols = useMemo(() => {
    const c: PublicGalleryImage[][] = [[], [], []];
    gallery.forEach((g, i) => c[i % 3].push(g));
    return c;
  }, [gallery]);

  useEffect(() => {
    if (open === null) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") setOpen((i) => (i === null ? i : (i + 1) % gallery.length));
      if (e.key === "ArrowLeft") setOpen((i) => (i === null ? i : (i - 1 + gallery.length) % gallery.length));
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open, gallery.length]);

  if (!gallery.length) return null;
  const speeds = [0.1, -0.08, 0.14];
  return (
    <section id="galerie" className="pm-section">
      <header className="pm-head">
        <p>Galerie</p>
        <SplitReveal text="L'ambiance en images" />
      </header>
      <div className="pm-gal">
        {cols.map((col, ci) => (
          <Parallax key={ci} speed={speeds[ci]} className="pm-gal-col">
            <div className="pm-gal-stack">
              {col.map((g) => {
                const idx = gallery.indexOf(g);
                return (
                  <Appear key={g.id} y={50} scale={0.96}>
                    <button className="pm-gal-item" onClick={() => setOpen(idx)} aria-label={g.caption ?? `Photo ${idx + 1}`}>
                      <StorageImage path={g.image_url} alt={g.caption ?? name} className="pm-img" />
                      {g.caption && <span>{g.caption}</span>}
                    </button>
                  </Appear>
                );
              })}
            </div>
          </Parallax>
        ))}
      </div>

      <AnimatePresence>
        {open !== null && gallery[open] && (
          <motion.div
            className="pm-lightbox"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(null)}
          >
            <button className="pm-lb-close" aria-label="Fermer" onClick={() => setOpen(null)}>
              <X size={22} />
            </button>
            <motion.div
              key={open}
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="pm-lb-frame"
            >
              <StorageImage path={gallery[open].image_url} alt={gallery[open].caption ?? name} className="pm-lb-img" />
              {gallery[open].caption && <p style={{ color: colors.muted }}>{gallery[open].caption}</p>}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

/* ---------- Décor du hero : photo, lumière, motif, particules ---------- */

const ATMOSPHERE: Partial<Record<PmVariant["id"], string>> = {
  braise: "/premium-bgs/premium-feu-bg.webp",
};

function Backdrop({
  v,
  photo,
  reduced,
}: {
  v: PmVariant;
  photo: string | null;
  reduced: boolean;
}) {
  const depth = useMouseDepth(1);
  const px = useTransform(depth.x, (n) => n * -14);
  const py = useTransform(depth.y, (n) => n * -10);
  const fx = useTransform(depth.x, (n) => n * 30);
  const fy = useTransform(depth.y, (n) => n * 22);
  const atmo = ATMOSPHERE[v.id];
  const showPhoto = v.id !== "terroir" && (photo || atmo);

  return (
    <div className={`pm-bd pm-bd-${v.id}`} aria-hidden>
      <div className="pm-bd-base" />
      {showPhoto && (
        <motion.div
          className="pm-bd-photo"
          style={{ x: px, y: py }}
          initial={reduced ? false : { scale: 1.2, opacity: 0 }}
          animate={reduced ? { opacity: 1 } : { scale: [1.08, 1.2], opacity: 1 }}
          transition={{
            opacity: { duration: 1.6, delay: 1.1 },
            scale: { duration: 26, repeat: Infinity, repeatType: "reverse", ease: "easeInOut" },
          }}
        >
          {photo ? (
            <StorageImage path={photo} alt="" className="pm-img" />
          ) : (
            <img src={atmo} alt="" className="pm-img" decoding="async" />
          )}
        </motion.div>
      )}
      <div className="pm-bd-light" />
      <div className="pm-bd-shade" />
      <div className="pm-bd-pattern" />
      {!reduced && (
        <motion.div className="pm-bd-motes" style={{ x: fx, y: fy }}>
          {v.id === "braise" ? (
            <Embers />
          ) : (
            Array.from({ length: 18 }).map((_, i) => (
              <i
                key={i}
                style={{
                  left: `${(i * 53 + 7) % 100}%`,
                  top: `${(i * 37 + 11) % 100}%`,
                  width: 2 + (i % 4),
                  height: 2 + (i % 4),
                  animationDuration: `${6 + (i % 6) * 1.7}s`,
                  animationDelay: `${-(i % 9) * 0.9}s`,
                }}
              />
            ))
          )}
        </motion.div>
      )}
    </div>
  );
}

/* ---------- Hero (4 compositions) ---------- */

function Hero({
  v,
  colors,
  props,
  hero,
  extras,
  reduced,
  onReserve,
  onMenu,
  onOpen,
  waHref,
}: {
  v: PmVariant;
  colors: PmColors;
  props: TemplateProps;
  hero: PublicMenuItem[];
  extras: PublicGalleryImage[];
  reduced: boolean;
  onReserve: () => void;
  onMenu: () => void;
  onOpen: (d: PublicMenuItem) => void;
  waHref: string | null;
}) {
  const { restaurant, reviews, menu } = props;
  const ref = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["0%", reduced ? "0%" : "7%"]);
  const fade = useTransform(scrollYProgress, [0, 0.9], [1, reduced ? 1 : 0.2]);
  const rating = avgRating(reviews);
  const title = restaurant.hero_title?.trim() || restaurant.name;
  const sub = restaurant.hero_subtitle?.trim() || restaurant.description || v.tagline;
  const lead = hero[0];
  const count = menu.filter((m) => m.available).length;
  const imgs: { path: string | null; alt: string; letter: string }[] = [
    ...hero.map((d) => ({ path: d.image_url, alt: d.name, letter: d.name.charAt(0) })),
    ...extras.map((g) => ({ path: g.image_url, alt: g.caption ?? restaurant.name, letter: restaurant.name.charAt(0) })),
  ];
  while (imgs.length < 3) imgs.push({ path: null, alt: restaurant.name, letter: restaurant.name.charAt(0) });
  // Décor : une photo du restaurant en priorité (galerie, puis plat), sinon l'ambiance du thème.
  const photo = extras[0]?.image_url || hero.find((d) => d.image_url)?.image_url || null;

  const actions = (
    <div className="pm-actions">
      <Magnetic>
        <button className="pm-btn pm-btn-main" onClick={onReserve}>
          Réserver une table <ArrowUpRight size={18} />
        </button>
      </Magnetic>
      <Magnetic strength={0.2}>
        <button className="pm-btn pm-btn-ghost" onClick={onMenu}>
          Voir la carte
        </button>
      </Magnetic>
      {waHref && (
        <a className="pm-link" href={waHref} target="_blank" rel="noopener noreferrer">
          Commander sur WhatsApp
        </a>
      )}
    </div>
  );

  const glass = (
    <ul className="pm-glass">
      <li>
        <b>
          <CountUp to={count} />
        </b>
        <span>plats signatures</span>
      </li>
      {rating ? (
        <li>
          <b>
            <CountUp to={rating} decimals={1} /> <Star size={16} fill="currentColor" />
          </b>
          <span>{reviews.length} avis clients</span>
        </li>
      ) : (
        <li>
          <b>{restaurant.cuisine ?? "Cuisine"}</b>
          <span>notre signature</span>
        </li>
      )}
      <li>
        <b>{restaurant.city}</b>
        <span>{restaurant.hours ? "ouvert sur réservation" : "à votre table"}</span>
      </li>
    </ul>
  );

  const featured = lead && (
    <button className="pm-feat" onClick={() => onOpen(lead)} aria-label={`Découvrir ${lead.name}`}>
      <span className="pm-feat-pic">
        <Pic path={lead.image_url} alt={lead.name} letter={lead.name.charAt(0)} colors={colors} />
      </span>
      <motion.svg
        className="pm-feat-ring"
        viewBox="0 0 200 200"
        animate={reduced ? undefined : { rotate: 360 }}
        transition={{ duration: 24, ease: "linear", repeat: Infinity }}
      >
        <defs>
          <path id="pm-ring" d="M100,100 m-86,0 a86,86 0 1,1 172,0 a86,86 0 1,1 -172,0" />
        </defs>
        <text fontSize="13" letterSpacing="4" fill="currentColor">
          <textPath href="#pm-ring">{`PLAT SIGNATURE · ${lead.name.toUpperCase()} · ${fmtPrice(lead.price)} · `}</textPath>
        </text>
      </motion.svg>
    </button>
  );

  return (
    <section id="accueil" ref={ref} className={`pm-hero pm-hero-${v.hero}`}>
      <Backdrop v={v} photo={photo} reduced={reduced} />
      <motion.div className="pm-hero-inner" style={{ y, opacity: fade }}>
        {v.hero === "centered" && (
          <>
            <p className="pm-eyebrow">
              <i /> {restaurant.cuisine ?? v.capsule} · {restaurant.city} <i />
            </p>
            <SplitReveal as="h1" text={title} immediate delay={1.2} stagger={0.1} className="pm-title" />
            <Appear delay={1.7} y={20}>
              <p className="pm-lead">{sub}</p>
            </Appear>
            <Appear delay={1.9} y={20}>{actions}</Appear>
            <div className="pm-arch-wrap">
              <motion.div
                className="pm-arch"
                initial={reduced ? false : { clipPath: "inset(40% 30% 0% 30% round 400px 400px 0 0)", opacity: 0 }}
                animate={{ clipPath: "inset(0% 0% 0% 0% round 400px 400px 0 0)", opacity: 1 }}
                transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1], delay: 1.5 }}
              >
                <Parallax speed={0.12} style={{ height: "100%" }} fill>
                  <Pic path={lead?.image_url ?? imgs[0].path} alt={imgs[0].alt} letter={imgs[0].letter} colors={colors} />
                </Parallax>
              </motion.div>
              <Appear delay={2.2} y={30} className="pm-feat-slot">{featured}</Appear>
            </div>
            <Appear delay={2.3} y={30}>{glass}</Appear>
          </>
        )}

        {v.hero === "split" && (
          <div className="pm-split">
            <div className="pm-split-copy">
              <p className="pm-eyebrow">
                <i /> {restaurant.cuisine ?? v.capsule}
              </p>
              <SplitReveal as="h1" text={title} immediate delay={1.1} stagger={0.09} className="pm-title" />
              <Appear delay={1.6} y={20}>
                <p className="pm-lead">{sub}</p>
              </Appear>
              <Appear delay={1.8} y={20}>{actions}</Appear>
              <Appear delay={2.0} y={20}>{glass}</Appear>
            </div>
            <motion.div
              className="pm-split-media"
              initial={reduced ? false : { clipPath: "inset(100% 0 0 0)" }}
              animate={{ clipPath: "inset(0% 0 0 0)" }}
              transition={{ duration: 1.3, ease: [0.76, 0, 0.24, 1], delay: 1.2 }}
            >
              <Parallax speed={0.1} style={{ height: "100%" }} fill>
                <Pic path={imgs[0].path} alt={imgs[0].alt} letter={imgs[0].letter} colors={colors} />
              </Parallax>
              <motion.div
                className="pm-badge"
                aria-hidden
                animate={reduced ? undefined : { rotate: 360 }}
                transition={{ duration: 18, ease: "linear", repeat: Infinity }}
              >
                <svg viewBox="0 0 120 120">
                  <defs>
                    <path id="pm-circ" d="M60,60 m-44,0 a44,44 0 1,1 88,0 a44,44 0 1,1 -88,0" />
                  </defs>
                  <text fontSize="11" letterSpacing="3.2" fill="currentColor">
                    <textPath href="#pm-circ">{`${restaurant.name.toUpperCase()} · ${restaurant.city.toUpperCase()} · `}</textPath>
                  </text>
                </svg>
              </motion.div>
            </motion.div>
          </div>
        )}

        {v.hero === "stack" && (
          <div className="pm-stack">
            <p className="pm-eyebrow">
              <i /> {restaurant.cuisine ?? v.capsule} · {restaurant.city}
            </p>
            <SplitReveal as="h1" text={title} immediate delay={1.1} stagger={0.12} className="pm-title pm-title-outline" />
            <Appear delay={1.7} y={20}>
              <p className="pm-lead">{sub}</p>
            </Appear>
            <Appear delay={1.9} y={20}>{actions}</Appear>
            <div className="pm-floaters">
              {imgs.slice(0, 3).map((im, i) => (
                <Appear key={i} delay={2 + i * 0.15} y={80}>
                  <TiltCard className="pm-floater" max={12} style={{ translate: `0 ${i === 1 ? "-28px" : "0"}` }}>
                    <Pic path={im.path} alt={im.alt} letter={im.letter} colors={colors} />
                  </TiltCard>
                </Appear>
              ))}
            </div>
            <Appear delay={2.4} y={30}>{glass}</Appear>
          </div>
        )}

        {v.hero === "collage" && (
          <div className="pm-collage">
            <div className="pm-collage-copy">
              <p className="pm-eyebrow">
                <i /> {restaurant.cuisine ?? v.capsule} · {restaurant.city}
              </p>
              <SplitReveal as="h1" text={title} immediate delay={1.1} stagger={0.1} className="pm-title" />
              <Appear delay={1.7} y={20}>
                <p className="pm-lead">{sub}</p>
              </Appear>
              <Appear delay={1.9} y={20}>{actions}</Appear>
              <Appear delay={2.1} y={20}>{glass}</Appear>
            </div>
            {[
              { cls: "a", speed: 0.25, i: 0 },
              { cls: "b", speed: 0.4, i: 1 },
              { cls: "c", speed: 0.18, i: 2 },
            ].map((p) => (
              <Appear key={p.cls} delay={1.4 + p.i * 0.2} y={60} className={`pm-collage-img ${p.cls}`}>
                <Parallax speed={p.speed} style={{ height: "100%" }} fill>
                  <Pic path={imgs[p.i].path} alt={imgs[p.i].alt} letter={imgs[p.i].letter} colors={colors} />
                </Parallax>
              </Appear>
            ))}
          </div>
        )}
      </motion.div>
      <div className="pm-scroll-cue" aria-hidden>
        <span>Défiler</span>
        <i />
      </div>
    </section>
  );
}

/** Braises CSS : 14 points animés, aucun canvas, coût quasi nul. */
function Embers() {
  const reduced = useReducedMotion();
  if (reduced) return null;
  return (
    <div className="pm-embers" aria-hidden>
      {Array.from({ length: 14 }).map((_, i) => (
        <i
          key={i}
          style={{
            left: `${(i * 73) % 100}%`,
            animationDuration: `${7 + (i % 5) * 2}s`,
            animationDelay: `${-(i % 7) * 1.3}s`,
            width: 3 + (i % 3) * 2,
            height: 3 + (i % 3) * 2,
          }}
        />
      ))}
    </div>
  );
}

/* ---------- Template complet ---------- */

const SECTION_IDS: Record<string, string> = {
  menu: "#carte",
  experience: "#signatures",
  galerie: "#galerie",
  avis: "#avis",
  reservation: "#reservation",
};

export function MotionSite(props: TemplateProps & { variant: PmVariant }) {
  return (
    <SmoothScroll>
      <MotionSiteInner {...props} />
    </SmoothScroll>
  );
}

function MotionSiteInner({ variant: v, ...props }: TemplateProps & { variant: PmVariant }) {
  const { restaurant, menu, reviews, gallery, videos, view } = props;
  const reduced = useReducedMotion();
  const scroller = useSmoothScrollApi();
  const { colors, customFont } = useMemo(
    () => brand(v, restaurant.primary_color, restaurant.font_family),
    [v, restaurant.primary_color, restaurant.font_family],
  );
  const [openDish, setOpenDish] = useState<PublicMenuItem | null>(null);
  const [mob, setMob] = useState(false);
  const [solid, setSolid] = useState(false);

  const available = useMemo(() => menu.filter((m) => m.available), [menu]);
  const signatures = useMemo(() => {
    const withImg = available.filter((m) => m.image_url);
    const without = available.filter((m) => !m.image_url);
    return [...withImg, ...without].slice(0, 6);
  }, [available]);

  const whatsapp = restaurant.whatsapp?.replace(/\D/g, "") ?? "";
  const waHref = whatsapp
    ? `https://wa.me/${whatsapp}?text=${encodeURIComponent(`Bonjour ${restaurant.name}, je souhaite commander ou réserver.`)}`
    : null;

  const theme: Theme = {
    bg: colors.bg,
    surface: colors.surface,
    surfaceAlt: colors.bg2,
    text: colors.text,
    textMuted: colors.muted,
    accent: colors.accent,
    accentInk: colors.ink,
    border: colors.border,
    radius: v.radius,
  };

  const display = customFont ? `'${customFont}', ${v.display}` : v.display;
  const fontsHref = customFont
    ? `https://fonts.googleapis.com/css2?family=${customFont.replace(/ /g, "+")}:wght@400;600;700&display=swap`
    : null;

  useEffect(() => {
    const on = () => setSolid(window.scrollY > 40);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  useEffect(() => {
    const target = view ? SECTION_IDS[view] : null;
    if (!target) return;
    const t = setTimeout(() => scroller.scrollTo(target, -70), 1700);
    return () => clearTimeout(t);
  }, [view, scroller]);

  const go = (id: string) => {
    setMob(false);
    scroller.scrollTo(id, -70);
  };

  const about = restaurant.about_text?.trim();
  const manifesto =
    about ||
    `${restaurant.name}, ${restaurant.cuisine ? restaurant.cuisine.toLowerCase() : "une cuisine"} à ${restaurant.city}. ${
      restaurant.description ?? "Des produits choisis, une cuisine généreuse et un accueil qui donne envie de rester."
    }`;
  const social = restaurant.social_links;
  const cssVars = {
    "--pm-bg": colors.bg,
    "--pm-bg2": colors.bg2,
    "--pm-surface": colors.surface,
    "--pm-text": colors.text,
    "--pm-muted": colors.muted,
    "--pm-accent": colors.accent,
    "--pm-accent2": colors.accent2,
    "--pm-ink": colors.ink,
    "--pm-border": colors.border,
    "--pm-display": display,
    "--pm-body": v.body,
    "--pm-radius": v.radius,
    "--pm-case": v.uppercaseDisplay ? "uppercase" : "none",
  } as CSSProperties;

  const marqueeItems = v.marquee.length ? v.marquee : [restaurant.name];

  return (
    <div className={`pm pm-${v.id}${v.grain ? " pm-grain" : ""}`} style={cssVars}>
      <link rel="stylesheet" href={v.fontsUrl} />
      {fontsHref && <link rel="stylesheet" href={fontsHref} />}
      <style>{CSS}</style>

      <IntroCurtain name={restaurant.name} bg={colors.bg} ink={colors.text} accent={colors.accent} />
      <ScrollProgress color={colors.accent} />
      {v.spotlight && <CursorSpotlight color={`${colors.accent}33`} />}

      {/* Navigation */}
      <header className={`pm-nav${solid ? " solid" : ""}`}>
        <button className="pm-logo" onClick={() => go("#accueil")} aria-label="Retour en haut">
          {restaurant.logo_url ? (
            <StorageImage path={restaurant.logo_url} alt={restaurant.name} className="pm-logo-img" />
          ) : null}
          <span>{restaurant.name}</span>
        </button>
        <nav className="pm-links" aria-label="Navigation principale">
          <button onClick={() => go("#carte")}>Carte</button>
          {gallery.length > 0 && <button onClick={() => go("#galerie")}>Galerie</button>}
          <button onClick={() => go("#avis")}>Avis</button>
          <button onClick={() => go("#infos")}>Infos</button>
        </nav>
        <div className="pm-nav-cta">
          <Magnetic strength={0.25}>
            <button className="pm-btn pm-btn-main pm-btn-sm" onClick={() => go("#reservation")}>
              Réserver
            </button>
          </Magnetic>
          <button className="pm-burger" aria-label="Menu" onClick={() => setMob((s) => !s)}>
            {mob ? <X size={22} /> : <MenuIcon size={22} />}
          </button>
        </div>
      </header>

      <AnimatePresence>
        {mob && (
          <motion.div
            className="pm-mobnav"
            initial={{ clipPath: "circle(0% at 92% 4%)" }}
            animate={{ clipPath: "circle(150% at 92% 4%)" }}
            exit={{ clipPath: "circle(0% at 92% 4%)" }}
            transition={{ duration: 0.6, ease: [0.76, 0, 0.24, 1] }}
          >
            {[
              ["Carte", "#carte"],
              ["Galerie", "#galerie"],
              ["Avis", "#avis"],
              ["Infos", "#infos"],
              ["Réserver", "#reservation"],
            ].map(([label, id], i) => (
              <motion.button
                key={id}
                onClick={() => go(id)}
                initial={{ y: 40, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.25 + i * 0.07, duration: 0.5 }}
              >
                {label}
              </motion.button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      <main className="pm-main">
        <Hero
          v={v}
          colors={colors}
          props={props}
          hero={signatures.slice(0, 3)}
          extras={gallery.slice(0, 3)}
          reduced={reduced}
          onReserve={() => go("#reservation")}
          onMenu={() => go("#carte")}
          onOpen={setOpenDish}
          waHref={waHref}
        />

        <Marquee items={marqueeItems} className="pm-marquee" speed={34} />

        {/* Manifeste */}
        <section className="pm-section pm-manifesto" id="histoire">
          <p className="pm-eyebrow">
            <i /> Notre maison
          </p>
          <ScrollWords text={manifesto} className="pm-manifesto-text" />
        </section>

        <div className="pm-band" aria-hidden />

        {signatures.length > 0 && (
          <Signatures dishes={signatures} colors={colors} onOpen={setOpenDish} reduced={reduced} />
        )}

        <FullMenu menu={menu} colors={colors} onOpen={setOpenDish} />

        <Gallery gallery={gallery} colors={colors} name={restaurant.name} />

        {videos && videos.length > 0 && (
          <section className="pm-section" id="videos">
            <header className="pm-head">
              <p>En mouvement</p>
              <SplitReveal text="Nos vidéos" />
            </header>
            <div className="pm-videos">
              {videos.map((vd) => (
                <Appear key={vd.id}>
                  <StorageVideo path={vd.image_url} className="pm-video" />
                </Appear>
              ))}
            </div>
          </section>
        )}

        {/* Avis */}
        <section id="avis" className="pm-section">
          <header className="pm-head">
            <p>Avis</p>
            <SplitReveal text="Ils en parlent mieux que nous" />
          </header>
          <Appear>
            <ReviewList reviews={reviews} theme={theme} />
          </Appear>
          <Appear delay={0.1}>
            <div className="pm-form-card">
              <ReviewForm restaurantId={restaurant.id} theme={theme} />
            </div>
          </Appear>
        </section>

        <div className="pm-band" aria-hidden />

        {/* Réservation */}
        <section id="reservation" className="pm-section pm-reserve">
          <header className="pm-head">
            <p>Réservation</p>
            <SplitReveal text="Votre table vous attend" />
          </header>
          <Appear>
            <div className="pm-form-card">
              <AdvancedReservationForm
                restaurantId={restaurant.id}
                restaurantName={restaurant.name}
                theme={theme}
                waLink={waHref}
              />
            </div>
          </Appear>
        </section>

        {/* Infos pratiques */}
        <section id="infos" className="pm-section pm-infos">
          <Appear>
            <ul>
              {restaurant.address && (
                <li>
                  <MapPin size={20} />
                  <div>
                    <small>Adresse</small>
                    <b>
                      {restaurant.address}, {restaurant.city}
                    </b>
                  </div>
                </li>
              )}
              {restaurant.hours && (
                <li>
                  <Clock size={20} />
                  <div>
                    <small>Horaires</small>
                    <b>{restaurant.hours}</b>
                  </div>
                </li>
              )}
              <li>
                <Phone size={20} />
                <div>
                  <small>Téléphone</small>
                  <b>
                    <a href={`tel:${restaurant.phone}`}>{restaurant.phone}</a>
                  </b>
                </div>
              </li>
            </ul>
          </Appear>
        </section>
      </main>

      <footer className="pm-footer">
        <Parallax speed={0.15}>
          <div className="pm-footer-name" aria-hidden>
            {restaurant.name}
          </div>
        </Parallax>
        <div className="pm-footer-row">
          <span>
            {restaurant.name} · {restaurant.city}
          </span>
          <span className="pm-social">
            {social?.instagram && (
              <a href={social.instagram} target="_blank" rel="noopener noreferrer">
                Instagram
              </a>
            )}
            {social?.facebook && (
              <a href={social.facebook} target="_blank" rel="noopener noreferrer">
                Facebook
              </a>
            )}
            {social?.tiktok && (
              <a href={social.tiktok} target="_blank" rel="noopener noreferrer">
                TikTok
              </a>
            )}
          </span>
        </div>
      </footer>

      <FloatingWhatsApp href={waHref} accent={colors.accent} ink={colors.ink} />

      {openDish && <DishModal dish={openDish} theme={theme} onClose={() => setOpenDish(null)} />}
    </div>
  );
}

/* ============================================================
   Styles (scopés sous .pm)
   ============================================================ */

const CSS = `
@keyframes pm-marquee { from { transform: translateX(0) } to { transform: translateX(-50%) } }
@keyframes pm-rise { 0% { transform: translateY(0) scale(1); opacity: 0 } 15% { opacity: .9 } 100% { transform: translateY(-105vh) scale(.4); opacity: 0 } }
@keyframes pm-cue { 0% { transform: scaleY(0); transform-origin: top } 50% { transform: scaleY(1); transform-origin: top } 51% { transform-origin: bottom } 100% { transform: scaleY(0); transform-origin: bottom } }

.pm { background: var(--pm-bg); color: var(--pm-text); font-family: var(--pm-body), system-ui, sans-serif; min-height: 100vh; overflow-x: clip; position: relative; -webkit-font-smoothing: antialiased; }
.pm *, .pm *::before, .pm *::after { box-sizing: border-box; }
.pm :where(button) { font: inherit; color: inherit; background: none; border: 0; cursor: pointer; }
.pm :where(a) { color: inherit; text-decoration: none; }
.pm .pm-img { width: 100%; height: 100%; object-fit: cover; display: block; }
.pm-grain::after { content: ""; position: fixed; inset: 0; pointer-events: none; z-index: 150; opacity: .06; mix-blend-mode: overlay;
  background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>"); }

/* Nav */
.pm-nav { position: fixed; top: 0; left: 0; right: 0; z-index: 110; display: flex; align-items: center; justify-content: space-between; padding: 18px clamp(16px, 4vw, 48px); transition: background .4s, backdrop-filter .4s, padding .4s, border-color .4s; border-bottom: 1px solid transparent; }
.pm-nav.solid { background: color-mix(in srgb, var(--pm-bg) 78%, transparent); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); padding-top: 12px; padding-bottom: 12px; border-color: var(--pm-border); }
.pm-logo { display: inline-flex; align-items: center; gap: 10px; font-family: var(--pm-display); font-size: 1.35rem; font-weight: 700; letter-spacing: .02em; text-transform: var(--pm-case); }
.pm-logo { max-width: 52vw; white-space: nowrap; } .pm-logo span { overflow: hidden; text-overflow: ellipsis; }
.pm-logo-img { width: 34px; height: 34px; border-radius: 50%; object-fit: cover; }
.pm-links { display: none; gap: 30px; }
.pm-links button { font-size: .9rem; letter-spacing: .08em; text-transform: uppercase; opacity: .78; position: relative; padding: 4px 0; transition: opacity .25s; }
.pm-links button::after { content: ""; position: absolute; left: 0; right: 0; bottom: -2px; height: 1px; background: var(--pm-accent); transform: scaleX(0); transform-origin: left; transition: transform .35s; }
.pm-links button:hover { opacity: 1; }
.pm-links button:hover::after { transform: scaleX(1); }
.pm-nav-cta { display: flex; align-items: center; gap: 12px; }
.pm-burger { width: 42px; height: 42px; display: grid; place-items: center; border-radius: 50%; border: 1px solid var(--pm-border) !important; }
.pm-mobnav { position: fixed; inset: 0; z-index: 105; background: var(--pm-bg); display: flex; flex-direction: column; justify-content: center; gap: 6px; padding: 0 8vw; }
.pm-mobnav button { text-align: left; font-family: var(--pm-display); font-size: clamp(2.2rem, 11vw, 4rem); font-weight: 700; text-transform: var(--pm-case); line-height: 1.15; }
@media (min-width: 900px) { .pm-links { display: flex; } .pm-burger { display: none; } }

/* Boutons */
.pm-btn { display: inline-flex; align-items: center; gap: 8px; padding: 15px 28px; border-radius: 999px; font-weight: 600; letter-spacing: .02em; transition: transform .25s, background .3s, color .3s, box-shadow .3s; }
.pm-btn-sm { padding: 10px 20px; font-size: .9rem; }
.pm-btn-main { background: var(--pm-accent); color: var(--pm-ink); box-shadow: 0 10px 34px -10px var(--pm-accent); }
.pm-btn-main:hover { box-shadow: 0 16px 44px -8px var(--pm-accent); }
.pm-btn-ghost { border: 1px solid var(--pm-border) !important; }
.pm-btn-ghost:hover { background: color-mix(in srgb, var(--pm-text) 8%, transparent); }
.pm-link { font-size: .95rem; text-decoration: underline; text-underline-offset: 5px; text-decoration-color: var(--pm-accent); opacity: .9; }
.pm-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 14px; margin-top: 30px; }

/* Typo */
.pm-title { font-family: var(--pm-display); font-weight: 700; text-transform: var(--pm-case); line-height: .95; letter-spacing: -.01em; font-size: clamp(3rem, 11vw, 8.5rem); margin: 0; }
.pm-title-outline { -webkit-text-stroke: 2px var(--pm-accent); color: transparent; }
.pm-eyebrow { display: inline-flex; align-items: center; gap: 12px; font-size: .78rem; letter-spacing: .28em; text-transform: uppercase; color: var(--pm-accent); margin: 0 0 18px; }
.pm-eyebrow i { width: 34px; height: 1px; background: var(--pm-accent); display: inline-block; }
.pm-lead { max-width: 54ch; color: var(--pm-muted); font-size: clamp(1rem, 2vw, 1.2rem); line-height: 1.65; margin: 22px 0 0; }

/* Hero */
.pm-hero { position: relative; min-height: 100svh; padding: 120px clamp(16px, 5vw, 64px) 70px; display: flex; align-items: center; overflow: hidden; }
.pm-hero-inner { width: 100%; max-width: 1280px; margin: 0 auto; position: relative; z-index: 2; }
.pm-hero-centered .pm-hero-inner { text-align: center; display: flex; flex-direction: column; align-items: center; }
.pm-hero-centered .pm-lead { margin-left: auto; margin-right: auto; }
.pm-hero-centered .pm-actions { justify-content: center; }
.pm-hero-centered .pm-title { font-size: clamp(2.8rem, 10vw, 7.5rem); }
.pm-arch { width: min(420px, 78vw); aspect-ratio: 3/4; margin-top: 56px; overflow: hidden; border-radius: 400px 400px 0 0; border: 1px solid var(--pm-border); }
.pm-split { display: grid; gap: 40px; align-items: center; }
.pm-split-media { position: relative; aspect-ratio: 4/5; max-height: 78vh; width: 100%; border-radius: var(--pm-radius); overflow: hidden; border: 1px solid var(--pm-border); }
.pm-badge { position: absolute; right: -18px; bottom: -18px; width: 124px; height: 124px; color: var(--pm-ink); background: var(--pm-accent); border-radius: 50%; display: grid; place-items: center; padding: 6px; }
.pm-badge svg { width: 100%; height: 100%; }
.pm-stats { list-style: none; display: flex; gap: 34px; padding: 0; margin: 38px 0 0; flex-wrap: wrap; }
.pm-stats b { display: inline-flex; align-items: center; gap: 5px; font-family: var(--pm-display); font-size: 1.7rem; color: var(--pm-accent); }
.pm-stats span { display: block; font-size: .78rem; color: var(--pm-muted); letter-spacing: .1em; text-transform: uppercase; margin-top: 2px; }
.pm-stack { text-align: center; display: flex; flex-direction: column; align-items: center; }
.pm-stack .pm-lead { margin-left: auto; margin-right: auto; }
.pm-stack .pm-actions { justify-content: center; }
.pm-stack .pm-title { font-size: clamp(3rem, 13vw, 10rem); }
.pm-floaters { display: grid; grid-template-columns: repeat(3, 1fr); gap: clamp(10px, 2vw, 26px); margin-top: 54px; width: min(900px, 100%); }
.pm-floater { aspect-ratio: 3/4; border-radius: var(--pm-radius); overflow: hidden; border: 1px solid var(--pm-border); box-shadow: 0 30px 70px -30px var(--pm-accent); }
.pm-collage { position: relative; min-height: 78vh; display: grid; align-items: center; }
.pm-collage-copy { position: relative; z-index: 3; max-width: 640px; }
.pm-collage-img { position: absolute; overflow: hidden; border-radius: var(--pm-radius); border: 1px solid var(--pm-border); box-shadow: 0 30px 60px -30px rgba(0,0,0,.45); z-index: 1; }
.pm-collage-img.a { width: min(30vw, 330px); aspect-ratio: 3/4; right: 2%; top: 4%; }
.pm-collage-img.b { width: min(24vw, 260px); aspect-ratio: 1; right: 26%; bottom: -2%; z-index: 2; }
.pm-collage-img.c { width: min(18vw, 200px); aspect-ratio: 3/4; right: 0; bottom: 4%; }
@media (max-width: 720px) { .pm-collage { min-height: 0; grid-template-columns: repeat(3, 1fr); gap: 10px; align-items: stretch; } .pm-collage-copy { grid-column: 1 / -1; margin-bottom: 18px; } .pm-collage-img { position: relative !important; width: auto !important; right: auto !important; top: auto !important; bottom: auto !important; aspect-ratio: 3/4 !important; } }
@media (min-width: 900px) { .pm-split { grid-template-columns: 1.1fr .9fr; gap: 64px; } }
.pm-scroll-cue { position: absolute; left: 50%; bottom: 22px; transform: translateX(-50%); display: none; flex-direction: column; align-items: center; gap: 8px; font-size: .68rem; letter-spacing: .3em; text-transform: uppercase; color: var(--pm-muted); z-index: 2; }
.pm-scroll-cue i { width: 1px; height: 38px; background: var(--pm-accent); animation: pm-cue 2.2s ease-in-out infinite; }
@media (min-width: 900px) and (min-height: 700px) { .pm-scroll-cue { display: none; } }
.pm-embers { position: absolute; inset: 0; pointer-events: none; z-index: 1; overflow: hidden; }
.pm-embers i { position: absolute; bottom: -10px; border-radius: 50%; background: var(--pm-accent); box-shadow: 0 0 12px 2px var(--pm-accent); animation: pm-rise linear infinite; will-change: transform, opacity; }

/* Marquee */
.pm-marquee { border-block: 1px solid var(--pm-border); padding: 18px 0; background: var(--pm-bg2); }
.pm-marquee-item { display: inline-flex; align-items: center; font-family: var(--pm-display); font-size: clamp(1.6rem, 4vw, 3rem); text-transform: var(--pm-case); padding: 0 26px; }
.pm-marquee-dot { width: 10px; height: 10px; border-radius: 50%; background: var(--pm-accent); margin-left: 52px; display: inline-block; }

/* Sections */
.pm-section { padding: clamp(72px, 12vw, 160px) clamp(16px, 5vw, 64px); max-width: 1280px; margin: 0 auto; position: relative; z-index: 2; }
.pm-head { margin-bottom: clamp(32px, 6vw, 70px); }
.pm-head p { font-size: .78rem; letter-spacing: .28em; text-transform: uppercase; color: var(--pm-accent); margin: 0 0 14px; }
.pm-head h2 { font-family: var(--pm-display); text-transform: var(--pm-case); font-size: clamp(2.2rem, 6.5vw, 5rem); line-height: 1; margin: 0; font-weight: 700; }
.pm-manifesto { max-width: 1100px; }
.pm-manifesto-text { font-family: var(--pm-display); font-size: clamp(1.7rem, 4.6vw, 3.4rem); line-height: 1.22; margin: 0; }

/* Signatures */
.pm-pin { position: sticky; top: 0; height: 100svh; overflow: hidden; display: flex; flex-direction: column; justify-content: center; gap: 28px; }
.pm-head-pin { padding: 0 clamp(16px, 5vw, 64px); margin: 0; max-width: 1280px; width: 100%; align-self: center; }
.pm-track { display: flex; gap: clamp(16px, 2.5vw, 32px); padding: 0 clamp(16px, 5vw, 64px); width: max-content; will-change: transform; }
.pm-sig { width: clamp(240px, 70vw, 380px); flex: none; background: var(--pm-surface); border: 1px solid var(--pm-border); border-radius: var(--pm-radius); overflow: hidden; cursor: pointer; }
.pm-sig-media { position: relative; aspect-ratio: 4/5; overflow: hidden; }
.pm-sig-media .pm-img { transition: transform .8s cubic-bezier(.16,1,.3,1); }
.pm-sig:hover .pm-img { transform: scale(1.07); }
.pm-sig-num { position: absolute; top: 14px; left: 16px; font-family: var(--pm-display); font-size: 1.1rem; color: #fff; mix-blend-mode: difference; }
.pm-sig-body { padding: 18px 20px 22px; display: grid; gap: 4px; }
.pm-sig-body small { color: var(--pm-accent); letter-spacing: .18em; text-transform: uppercase; font-size: .7rem; }
.pm-sig-body strong { font-family: var(--pm-display); font-size: 1.4rem; font-weight: 700; }
.pm-sig-body span { color: var(--pm-muted); font-weight: 600; }
.pm-pin-bar { position: absolute; left: clamp(16px, 5vw, 64px); right: clamp(16px, 5vw, 64px); bottom: 5vh; height: 2px; background: var(--pm-border); }
.pm-pin-bar i { display: block; height: 100%; }
.pm-sig-scroll { display: flex; gap: 16px; overflow-x: auto; scroll-snap-type: x mandatory; padding-bottom: 14px; }
.pm-sig-scroll .pm-sig { scroll-snap-align: start; }

/* Carte */
.pm-tabs { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 36px; }
.pm-tabs button { position: relative; padding: 10px 20px; border-radius: 999px; border: 1px solid var(--pm-border) !important; font-size: .9rem; color: var(--pm-muted); transition: color .3s; }
.pm-tabs button.on { color: var(--pm-ink); border-color: transparent !important; }
.pm-tab-pill { position: absolute; inset: 0; background: var(--pm-accent); border-radius: 999px; }
.pm-tabs button > span:not(.pm-tab-pill) { position: relative; }
.pm-list { list-style: none; margin: 0; padding: 0; }
.pm-row { width: 100%; display: grid; grid-template-columns: auto 1fr auto; gap: 6px 18px; align-items: baseline; text-align: left; padding: 22px 8px; border-bottom: 1px solid var(--pm-border) !important; position: relative; transition: padding .4s cubic-bezier(.16,1,.3,1), background .3s; }
.pm-row:hover { padding-left: 22px; background: color-mix(in srgb, var(--pm-accent) 7%, transparent); }
.pm-row-n { font-family: var(--pm-display); color: var(--pm-accent); font-size: .95rem; min-width: 2ch; }
.pm-row-main { display: grid; gap: 4px; min-width: 0; }
.pm-row-main strong { font-family: var(--pm-display); font-size: clamp(1.25rem, 3vw, 1.9rem); font-weight: 700; text-transform: var(--pm-case); }
.pm-row-main em { font-style: normal; color: var(--pm-muted); font-size: .92rem; line-height: 1.5; }
.pm-row-dots { display: none; }
.pm-row-price { font-weight: 700; font-size: 1.05rem; white-space: nowrap; }
.pm-row-thumb { display: none; position: absolute; right: 120px; top: 50%; width: 120px; height: 84px; margin-top: -42px; border-radius: 10px; overflow: hidden; opacity: 0; transform: translateX(14px) rotate(3deg) scale(.92); transition: opacity .35s, transform .45s cubic-bezier(.16,1,.3,1); pointer-events: none; }
.pm-row:hover .pm-row-thumb { opacity: 1; transform: translateX(0) rotate(-2deg) scale(1); }
.pm-row-add { display: none; }
@media (min-width: 900px) { .pm-row-thumb { display: block; } .pm-row-add { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 50%; background: var(--pm-accent); color: var(--pm-ink); position: absolute; right: 54px; top: 50%; margin-top: -17px; opacity: 0; transition: opacity .3s; } .pm-row:hover .pm-row-add { opacity: 1; } .pm-row-price { margin-right: 0; } }
.pm-empty { color: var(--pm-muted); text-align: center; padding: 50px 0; }

/* Galerie */
.pm-gal { display: grid; grid-template-columns: repeat(2, 1fr); gap: clamp(10px, 2vw, 24px); }
.pm-gal-col:nth-child(3) { display: none; }
.pm-gal-stack { display: grid; gap: clamp(10px, 2vw, 24px); }
.pm-gal-item { position: relative; display: block; width: 100%; aspect-ratio: 4/5; overflow: hidden; border-radius: var(--pm-radius); border: 1px solid var(--pm-border) !important; }
.pm-gal-col:nth-child(2) .pm-gal-item { aspect-ratio: 1; }
.pm-gal-item .pm-img { transition: transform .9s cubic-bezier(.16,1,.3,1); }
.pm-gal-item:hover .pm-img { transform: scale(1.06); }
.pm-gal-item span { position: absolute; left: 12px; bottom: 10px; right: 12px; font-size: .82rem; color: #fff; text-shadow: 0 1px 8px rgba(0,0,0,.7); text-align: left; }
@media (min-width: 800px) { .pm-gal { grid-template-columns: repeat(3, 1fr); } .pm-gal-col:nth-child(3) { display: block; } }
.pm-lightbox { position: fixed; inset: 0; z-index: 400; background: rgba(0,0,0,.92); display: grid; place-items: center; padding: 24px; }
.pm-lb-close { position: absolute; top: 18px; right: 18px; width: 46px; height: 46px; border-radius: 50%; display: grid; place-items: center; background: rgba(255,255,255,.1) !important; color: #fff; }
.pm-lb-frame { max-width: min(92vw, 1000px); max-height: 88vh; display: grid; gap: 12px; text-align: center; }
.pm-lb-img { max-width: 100%; max-height: 80vh; object-fit: contain; border-radius: 12px; margin: 0 auto; }
.pm-videos { display: grid; gap: 18px; }
.pm-video { width: 100%; aspect-ratio: 16/9; border-radius: var(--pm-radius); background: #000; }
@media (min-width: 800px) { .pm-videos { grid-template-columns: 1fr 1fr; } }

/* Formulaires */
.pm-form-card { margin-top: 28px; background: var(--pm-surface); border: 1px solid var(--pm-border); border-radius: var(--pm-radius); padding: clamp(18px, 4vw, 40px); }
.pm-reserve .pm-form-card { max-width: 820px; }

/* Infos */
.pm-infos ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 22px; border-top: 1px solid var(--pm-border); padding-top: 38px; }
.pm-infos li { display: flex; gap: 16px; align-items: flex-start; }
.pm-infos li svg { color: var(--pm-accent); margin-top: 6px; flex: none; }
.pm-infos small { display: block; color: var(--pm-muted); letter-spacing: .16em; text-transform: uppercase; font-size: .72rem; margin-bottom: 4px; }
.pm-infos b { font-family: var(--pm-display); font-size: clamp(1.2rem, 3vw, 1.9rem); font-weight: 600; }
@media (min-width: 900px) { .pm-infos ul { grid-template-columns: repeat(3, 1fr); gap: 40px; } }

/* Footer */
.pm-footer { position: relative; z-index: 2; border-top: 1px solid var(--pm-border); padding: 40px clamp(16px, 5vw, 64px) 100px; overflow: hidden; }
.pm-footer-name { font-family: var(--pm-display); text-transform: var(--pm-case); font-weight: 700; font-size: clamp(3rem, 16vw, 13rem); line-height: .9; white-space: nowrap; color: color-mix(in srgb, var(--pm-text) 9%, transparent); text-align: center; }
.pm-footer-row { display: flex; flex-wrap: wrap; gap: 14px 30px; justify-content: space-between; margin-top: 26px; color: var(--pm-muted); font-size: .88rem; }
.pm-social { display: inline-flex; gap: 22px; }
.pm-social a:hover { color: var(--pm-accent); }

/* Variantes */
.pm-aurum .pm-title, .pm-aurum .pm-head h2, .pm-aurum .pm-manifesto-text { font-weight: 600; }
.pm-aurum .pm-eyebrow { letter-spacing: .4em; }
.pm-braise .pm-head h2, .pm-braise .pm-title { letter-spacing: .01em; }
.pm-braise .pm-hero::before { background: radial-gradient(80% 70% at 80% 100%, color-mix(in srgb, var(--pm-accent) 26%, transparent), transparent 70%); }
.pm-neon .pm-btn-main { box-shadow: 0 0 34px -4px var(--pm-accent); }
.pm-neon .pm-sig, .pm-neon .pm-form-card { box-shadow: 0 0 0 1px color-mix(in srgb, var(--pm-accent) 25%, transparent), 0 30px 70px -40px var(--pm-accent); }
.pm-terroir .pm-marquee { background: var(--pm-accent); color: var(--pm-ink); border-color: transparent; }
.pm-terroir .pm-marquee-dot { background: var(--pm-ink); }
.pm-terroir .pm-footer-name { color: color-mix(in srgb, var(--pm-text) 7%, transparent); }

/* ===== Matière et profondeur ===== */
@keyframes pm-twinkle { 0%, 100% { opacity: 0; transform: translateY(0) scale(.6) } 50% { opacity: .85; transform: translateY(-26px) scale(1) } }
@keyframes pm-aurora { 0% { background-position: 0% 0%, 100% 0%, 50% 100% } 100% { background-position: 30% 40%, 70% 30%, 50% 70% } }
@keyframes pm-pulse { 0%, 100% { opacity: .55 } 50% { opacity: 1 } }
.pm-hero::before { z-index: 0; }
.pm-bd { position: absolute; inset: 0; overflow: hidden; z-index: 0; }
.pm-bd-base, .pm-bd-photo, .pm-bd-light, .pm-bd-shade, .pm-bd-pattern, .pm-bd-motes { position: absolute; inset: 0; }
.pm-bd-photo { inset: -5%; }
.pm-bd-photo .pm-img { opacity: .5; filter: saturate(1.15) contrast(1.05); }
.pm-bd-braise .pm-bd-photo .pm-img { opacity: .75; }
.pm-bd-aurum .pm-bd-base { background: radial-gradient(60% 50% at 50% 0%, rgba(212,166,74,.3), transparent 70%), radial-gradient(40% 40% at 12% 85%, rgba(122,90,23,.4), transparent 70%), radial-gradient(35% 35% at 90% 70%, rgba(122,90,23,.3), transparent 70%), var(--pm-bg); }
.pm-bd-braise .pm-bd-base { background: radial-gradient(80% 70% at 85% 100%, color-mix(in srgb, var(--pm-accent) 38%, transparent), transparent 70%), var(--pm-bg); }
.pm-bd-neon .pm-bd-base { background: radial-gradient(50% 45% at 20% 20%, rgba(169,139,255,.42), transparent 70%), radial-gradient(40% 40% at 80% 30%, rgba(57,240,200,.2), transparent 70%), radial-gradient(55% 50% at 50% 100%, rgba(75,47,179,.55), transparent 70%), var(--pm-bg); background-size: 130% 130%, 130% 130%, 130% 130%; animation: pm-aurora 16s ease-in-out infinite alternate; }
.pm-bd-terroir .pm-bd-base { background: radial-gradient(50% 60% at 88% 8%, color-mix(in srgb, var(--pm-accent) 32%, transparent), transparent 70%), radial-gradient(45% 55% at 4% 92%, rgba(31,122,77,.2), transparent 70%), var(--pm-bg); }
.pm-bd-light { background: radial-gradient(40% 65% at 50% -5%, color-mix(in srgb, var(--pm-accent) 26%, transparent), transparent 75%); animation: pm-pulse 7s ease-in-out infinite; }
.pm-bd-shade { background: linear-gradient(180deg, color-mix(in srgb, var(--pm-bg) 72%, transparent) 0%, color-mix(in srgb, var(--pm-bg) 40%, transparent) 38%, var(--pm-bg) 100%); }
.pm-hero-split .pm-bd-shade { background: linear-gradient(90deg, var(--pm-bg) 8%, color-mix(in srgb, var(--pm-bg) 72%, transparent) 50%, transparent 100%), linear-gradient(180deg, transparent 65%, var(--pm-bg) 100%); }
.pm-bd-terroir .pm-bd-shade { background: linear-gradient(180deg, transparent 70%, var(--pm-bg) 100%); }
.pm-bd-pattern { background: var(--pm-accent); opacity: .04; -webkit-mask: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='48' height='48' viewBox='0 0 48 48'><g fill='none' stroke='black' stroke-width='2'><path d='M0 12l6-6 6 6 6-6 6 6 6-6 6 6 6-6 6 6'/><path d='M0 36l6-6 6 6 6-6 6 6 6-6 6 6 6-6 6 6'/></g><g fill='black'><circle cx='12' cy='24' r='2'/><circle cx='36' cy='24' r='2'/></g><path d='M22 22l4 4m0-4l-4 4' stroke='black' stroke-width='2'/></svg>") repeat 0 0 / 48px 48px; mask: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='48' height='48' viewBox='0 0 48 48'><g fill='none' stroke='black' stroke-width='2'><path d='M0 12l6-6 6 6 6-6 6 6 6-6 6 6 6-6 6 6'/><path d='M0 36l6-6 6 6 6-6 6 6 6-6 6 6 6-6 6 6'/></g><g fill='black'><circle cx='12' cy='24' r='2'/><circle cx='36' cy='24' r='2'/></g><path d='M22 22l4 4m0-4l-4 4' stroke='black' stroke-width='2'/></svg>") repeat 0 0 / 48px 48px; }
.pm-bd-terroir .pm-bd-pattern { opacity: .09; }
.pm-bd-motes > i { position: absolute; border-radius: 50%; background: var(--pm-accent); box-shadow: 0 0 10px 1px var(--pm-accent); opacity: 0; animation: pm-twinkle ease-in-out infinite; }
.pm-bd-motes .pm-embers { position: absolute; inset: 0; }
.pm-hero-inner { z-index: 2; }
.pm-hero-split .pm-title, .pm-hero-collage .pm-title { font-size: clamp(2.8rem, 7.4vw, 6.4rem); }

/* Cartes vitrées */
.pm-glass { list-style: none; padding: 0; margin: 46px 0 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; width: min(720px, 100%); }
.pm-hero-centered .pm-glass, .pm-hero-stack .pm-glass { margin-left: auto; margin-right: auto; }
.pm-glass li { position: relative; text-align: center; padding: 18px 12px; background: color-mix(in srgb, var(--pm-text) 7%, transparent); border: 1px solid var(--pm-border); border-radius: var(--pm-radius); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); }
.pm-glass li::before { content: ""; position: absolute; inset: 5px; border: 1px solid color-mix(in srgb, var(--pm-accent) 28%, transparent); border-radius: calc(var(--pm-radius) - 2px); pointer-events: none; }
.pm-glass b { display: inline-flex; align-items: center; gap: 6px; font-family: var(--pm-display); font-size: clamp(1.15rem, 3.4vw, 1.7rem); color: var(--pm-accent); text-transform: var(--pm-case); line-height: 1.1; }
.pm-glass li > span { display: block; margin-top: 4px; font-size: .68rem; letter-spacing: .16em; text-transform: uppercase; color: var(--pm-muted); }

/* Plat vedette en cercle */
.pm-arch-wrap { position: relative; width: min(420px, 78vw); margin-top: 56px; }
.pm-arch-wrap .pm-arch { margin-top: 0; width: 100%; }
.pm-feat-slot { position: absolute; right: -64px; bottom: -34px; z-index: 3; }
.pm-feat { position: relative; display: block; width: 150px; height: 150px; border-radius: 50%; background: var(--pm-bg); box-shadow: 0 20px 50px -14px var(--pm-accent); transition: transform .4s cubic-bezier(.16,1,.3,1); }
.pm-feat:hover { transform: scale(1.07) rotate(-3deg); }
.pm-feat-pic { position: absolute; inset: 20px; border-radius: 50%; overflow: hidden; border: 2px solid var(--pm-accent); display: block; }
.pm-feat-ring { position: absolute; inset: 0; width: 100%; height: 100%; color: var(--pm-accent); }
@media (max-width: 720px) { .pm-feat-slot { right: -14px; bottom: -22px; } .pm-feat { width: 116px; height: 116px; } .pm-feat-pic { inset: 16px; } }

/* Titres de section numérotés */
.pm-main { counter-reset: pmsec; }
.pm-head { counter-increment: pmsec; position: relative; }
.pm-head::before { content: counter(pmsec, decimal-leading-zero); position: absolute; right: 0; top: -.35em; font-family: var(--pm-display); font-size: clamp(5rem, 17vw, 12rem); line-height: 1; color: transparent; -webkit-text-stroke: 1px color-mix(in srgb, var(--pm-accent) 42%, transparent); opacity: .6; pointer-events: none; z-index: -1; }
.pm-head-pin::before { right: clamp(16px, 5vw, 64px); }

/* Bandeau motif */
.pm-band { height: 24px; background: var(--pm-accent); opacity: .5; -webkit-mask: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='48' height='24' viewBox='0 0 48 24'><path d='M0 18l6-12 6 12 6-12 6 12 6-12 6 12 6-12 6 12' fill='none' stroke='black' stroke-width='2'/><circle cx='12' cy='22' r='1.6' fill='black'/><circle cx='36' cy='22' r='1.6' fill='black'/></svg>") repeat-x 0 50% / 48px 24px; mask: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='48' height='24' viewBox='0 0 48 24'><path d='M0 18l6-12 6 12 6-12 6 12 6-12 6 12 6-12 6 12' fill='none' stroke='black' stroke-width='2'/><circle cx='12' cy='22' r='1.6' fill='black'/><circle cx='36' cy='22' r='1.6' fill='black'/></svg>") repeat-x 0 50% / 48px 24px; }

/* Cartes signature : coins ornés, reflet, ombre colorée */
.pm-sig { position: relative; transition: box-shadow .5s, transform .5s; }
.pm-sig:hover { box-shadow: 0 30px 70px -30px var(--pm-accent); }
.pm-sig::before, .pm-sig::after { content: ""; position: absolute; width: 28px; height: 28px; border: 2px solid var(--pm-accent); z-index: 3; pointer-events: none; transition: width .4s, height .4s; }
.pm-sig::before { top: 10px; left: 10px; border-right: 0; border-bottom: 0; }
.pm-sig::after { bottom: 10px; right: 10px; border-left: 0; border-top: 0; }
.pm-sig:hover::before, .pm-sig:hover::after { width: 44px; height: 44px; }
.pm-sig-media::after { content: ""; position: absolute; inset: 0; background: linear-gradient(180deg, transparent 55%, color-mix(in srgb, var(--pm-surface) 85%, transparent)); pointer-events: none; }

/* Image absente : art typographique à motif */
.pm .pm-fallback { position: relative; display: grid; place-items: center; overflow: hidden; }
.pm-fallback::before { content: ""; position: absolute; inset: 0; background: var(--pm-accent); opacity: .14; -webkit-mask: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='48' height='48' viewBox='0 0 48 48'><g fill='none' stroke='black' stroke-width='2'><path d='M0 12l6-6 6 6 6-6 6 6 6-6 6 6 6-6 6 6'/><path d='M0 36l6-6 6 6 6-6 6 6 6-6 6 6 6-6 6 6'/></g><g fill='black'><circle cx='12' cy='24' r='2'/><circle cx='36' cy='24' r='2'/></g><path d='M22 22l4 4m0-4l-4 4' stroke='black' stroke-width='2'/></svg>") repeat 0 0 / 40px 40px; mask: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='48' height='48' viewBox='0 0 48 48'><g fill='none' stroke='black' stroke-width='2'><path d='M0 12l6-6 6 6 6-6 6 6 6-6 6 6 6-6 6 6'/><path d='M0 36l6-6 6 6 6-6 6 6 6-6 6 6 6-6 6 6'/></g><g fill='black'><circle cx='12' cy='24' r='2'/><circle cx='36' cy='24' r='2'/></g><path d='M22 22l4 4m0-4l-4 4' stroke='black' stroke-width='2'/></svg>") repeat 0 0 / 40px 40px; }
.pm-fallback span { position: relative; font-family: var(--pm-display); font-size: clamp(3rem, 10vw, 6rem); font-weight: 700; color: var(--pm-accent); }

/* Halo doux derrière les sections */
.pm-section::before { content: ""; position: absolute; width: 60vw; height: 60vw; max-width: 760px; max-height: 760px; left: -20vw; top: 10%; background: radial-gradient(circle, color-mix(in srgb, var(--pm-accent) 10%, transparent), transparent 65%); pointer-events: none; z-index: -1; }
.pm-section:nth-of-type(even)::before { left: auto; right: -20vw; }

@media (prefers-reduced-motion: reduce) { .pm *, .pm *::before, .pm *::after { animation: none !important; transition-duration: .01ms !important; } }
`;

