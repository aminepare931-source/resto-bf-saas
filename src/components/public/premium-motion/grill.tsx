import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useTransform } from "motion/react";
import { ArrowRight, ChefHat, Clock, Flame, Star, Users, Wheat } from "lucide-react";
import { ReviewForm, ReviewList } from "../shared";
import { Appear, CountUp, Marquee, SmoothScroll, useReducedMotion } from "../motion/kit";
import type { TemplateProps } from "../shared";
import {
  FastfoodShell,
  FoodPic,
  Line,
  LocationBlock,
  MenuSection,
  PhotoWall,
  ResaSection,
  PageHero,
  Swoosh,
  Tag,
  lum,
  viewHref,
} from "./fastfood";
import type { FFSkin, HomeCtx, Palette } from "./fastfood";

/* ============================================================
   Premium « Maquis & Grill » : nuit, braise et fumée.
   Réutilise la structure (pages, commande, localisation) du
   template Fast Street avec sa propre identité : charbon,
   orange braise, or ; titres condensés ; flammes et braises
   dessinées en code (aucune photo requise).
   ============================================================ */

const FONTS =
  "https://fonts.googleapis.com/css2?family=Oswald:wght@500;600;700&family=DM+Sans:ital,wght@0,400;0,500;0,700;1,400&display=swap";

const IMGM = "/premium-motion/maquis";
const PHOTOS = [
  { src: `${IMGM}/poulet.webp`, alt: "Poulet braisé sur le charbon", pos: "50% 70%" },
  { src: `${IMGM}/brochettes.webp`, alt: "Brochettes de bœuf et poivrons", pos: "50% 50%" },
  { src: `${IMGM}/plateau.webp`, alt: "Grand plateau de grillades", pos: "50% 45%" },
];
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
        "--ff-bg": "#f7efe2",
        "--ff-bg2": "#efe2cc",
        "--ff-surface": "#fffaf1",
        "--ff-text": "#20140c",
        "--ff-muted": "#6f5e4d",
        "--ff-border": "rgba(32,20,12,0.15)",
        "--ff-shade": "247, 239, 226",
      }
    : {
        "--ff-bg": "#0c0907",
        "--ff-bg2": "#14100d",
        "--ff-surface": "#1a1511",
        "--ff-text": "#f7efe6",
        "--ff-muted": "#b9aa9a",
        "--ff-border": "rgba(255,235,210,0.14)",
        "--ff-shade": "12, 9, 7",
      };
  const ember = light ? "#e04a12" : "#ff5a1f";
  return {
    ...base,
    "--ff-red": ember,
    "--ff-red-ink": lum(ember) > 160 ? "#141414" : "#ffffff",
    "--ff-yellow": light ? "#c98a14" : "#f2b84b",
  };
}

/* ---------- braises et flammes ---------- */

function Embers({ n = 26 }: { n?: number }) {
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
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

const FLAME = "M50 0 C58 26 86 38 80 78 C77 98 23 98 20 78 C14 40 42 30 50 0 Z";

/* ---------- Hero ---------- */

function GrillHero({ c }: { c: HomeCtx }) {
  const { restaurant, reviews, rating, reduced, sub, visit, videos, onVideo } = c;
  const raw = restaurant.hero_title?.trim();
  const custom = raw && raw.length <= 26 && raw.split(/\s+/).length <= 4 ? raw : "";
  const words = custom ? custom.split(/\s+/) : [];
  const head = custom ? words.slice(0, -1).join(" ") || words[0] : "Grillé au";
  const hl = custom ? (words.length > 1 ? words[words.length - 1] : "") : "feu de bois";
  const cuisine = restaurant.cuisine?.trim();
  return (
    <section id="accueil" className="gr-hero">
      <div className="gr-hero-bg" aria-hidden />
      <Embers n={34} />
      <div className="gr-hero-in">
        <div className="gr-hero-copy">
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9 }}>
            <Tag icon={<Flame size={14} />}>{cuisine && cuisine.length <= 28 ? cuisine : "Maquis & grillades"}</Tag>
          </motion.div>
          <h1 className="ff-h1 gr-h1">
            <Line delay={1.0}>{head}</Line>
            {hl && (
              <span className="ff-hl ff-hl-big">
                <Line delay={1.14} className="ff-yellow">
                  {hl}
                </Line>
                <Swoosh color="var(--ff-red)" delay={1.9} />
              </span>
            )}
          </h1>
          <Appear delay={1.6} y={18}>
            <p className="ff-lead ff-clamp">{sub}</p>
          </Appear>
          <Appear delay={1.8} y={18}>
            <div className="ff-cta">
              <a className="ff-btn ff-btn-red ff-btn-lg" href={viewHref("menu")}>
                <Flame size={18} /> Voir la carte <ArrowRight size={18} />
              </a>
              {videos.length > 0 ? (
                <button className="ff-play" onClick={onVideo}>
                  <span className="ff-play-dot">
                    <ArrowRight size={18} />
                  </span>
                  Voir la vidéo
                </button>
              ) : (
                <a className="ff-play" href={viewHref("reservation")}>
                  <span className="ff-play-dot">
                    <ArrowRight size={18} />
                  </span>
                  Réserver une table
                </a>
              )}
            </div>
          </Appear>
          {reviews.length > 0 && (
            <Appear delay={2.0} y={18}>
              <div className="ff-proof">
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
        </div>
        <motion.div
          className="gr-hero-art"
          initial={reduced ? false : { opacity: 0, scale: 0.92, y: 50 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ delay: 1.1, duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
        >
          <PhotoStack reduced={reduced} />
        </motion.div>
      </div>
      <button className="gr-scroll" onClick={() => visit("menu")} aria-label="Voir la carte">
        <span />
      </button>
    </section>
  );
}

/** Diaporama de photos en cartes inclinées. */
function PhotoStack({ reduced }: { reduced: boolean }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reduced) return;
    const t = setInterval(() => setI((n) => (n + 1) % PHOTOS.length), 5200);
    return () => clearInterval(t);
  }, [reduced]);
  return (
    <div className="gr-stack">
      <div className="gr-stack-back" aria-hidden />
      <div className="gr-stack-card">
        <AnimatePresence initial={false}>
          <motion.img
            key={i}
            src={PHOTOS[i].src}
            alt={PHOTOS[i].alt}
            className="gr-stack-img"
            style={{ objectPosition: PHOTOS[i].pos }}
            initial={{ opacity: 0, scale: 1.12 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.3, ease: [0.16, 1, 0.3, 1] }}
          />
        </AnimatePresence>
        <div className="gr-stack-shade" />
        <div className="gr-stack-dots">
          {PHOTOS.map((p, k) => (
            <button key={p.src} className={k === i ? "on" : ""} aria-label={`Photo ${k + 1}`} onClick={() => setI(k)} />
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------- Scène du feu : la viande cuit au fil du scroll ---------- */

const FIRE_STEPS = [
  { t: "Marinade", d: "Épices maison, citron et ail : la viande repose avant d'aller au feu." },
  { t: "Braise", d: "Cuisson sur le charbon de bois, retournée à la main, sans se presser." },
  { t: "Assaisonnement", d: "Sel, piment et oignons grillés ajoutés au bon moment." },
  { t: "Service", d: "Servi fumant, avec les accompagnements du jour." },
];

function FireScene({ reduced, onMenu }: { reduced: boolean; onMenu: () => void }) {
  const ref = useRef<HTMLElement | null>(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const c1 = useTransform(p, [0, 0.2, 0.55, 0.9], ["#e8737d", "#c9605a", "#8f522f", "#3a2217"]);
  const c2 = useTransform(p, [0, 0.2, 0.55, 0.9], ["#d4545f", "#b04a3b", "#6f3c22", "#2a1810"]);
  const marks = useTransform(p, [0.2, 0.6], [0, 0.9]);
  const flame = useTransform(p, [0, 0.3, 1], [0.35, 1, 1.1]);
  const glow = useTransform(p, [0, 0.4, 1], [0.15, 0.85, 1]);
  const smoke = useTransform(p, [0.1, 0.5, 1], [0, 0.55, 0.8]);
  const temp = useTransform(p, [0, 0.7], [20, 320]);
  const tempText = useTransform(temp, (v) => `${Math.round(v)}°C`);
  const bar = useTransform(p, [0, 1], ["0%", "100%"]);
  const [step, setStep] = useState(0);
  useMotionValueEvent(p, "change", (v) => setStep(v < 0.25 ? 0 : v < 0.6 ? 1 : v < 0.85 ? 2 : 3));

  const rows = [90, 170, 250];
  return (
    <section id="plateau" ref={ref} className="gr-fire" style={{ height: reduced ? "auto" : "330vh" }}>
      <div className="gr-fire-stick">
        <div className="gr-fire-in">
          <div className="gr-fire-copy">
            <Tag icon={<Flame size={14} />}>Sur la braise</Tag>
            <h2 className="ff-h2">
              <Line>Du feu&nbsp;</Line>
              <Line delay={0.1}>
                <em className="ff-yellow">à l'assiette</em>
              </Line>
            </h2>
            <ol className="gr-steps">
              {FIRE_STEPS.map((s, k) => (
                <li key={s.t} className={k === step ? "on" : k < step ? "done" : ""}>
                  <span>{k + 1}</span>
                  <div>
                    <b>{s.t}</b>
                    <AnimatePresence initial={false}>
                      {k === step && (
                        <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.4 }}>
                          {s.d}
                        </motion.p>
                      )}
                    </AnimatePresence>
                  </div>
                </li>
              ))}
            </ol>
            <div className="gr-temp">
              <Clock size={16} />
              <motion.b>{tempText}</motion.b>
              <span className="gr-temp-bar">
                <motion.i style={{ width: bar }} />
              </span>
            </div>
            <a className="ff-btn ff-btn-red" href={viewHref("menu")} onClick={onMenu}>
              Découvrir la carte <ArrowRight size={16} />
            </a>
          </div>
          <div className="gr-fire-stage">
            <svg viewBox="0 0 560 380" className="gr-fire-svg" aria-hidden>
              <defs>
                <radialGradient id="gr-coal2" cx="50%" cy="50%" r="50%">
                  <stop offset="0" stopColor="var(--ff-yellow)" stopOpacity="0.95" />
                  <stop offset="0.5" stopColor="var(--ff-red)" stopOpacity="0.8" />
                  <stop offset="1" stopColor="var(--ff-red)" stopOpacity="0" />
                </radialGradient>
                <linearGradient id="gr-fl2" x1="0" y1="1" x2="0" y2="0">
                  <stop offset="0" stopColor="var(--ff-red)" />
                  <stop offset="0.6" stopColor="#ff8a2a" />
                  <stop offset="1" stopColor="var(--ff-yellow)" />
                </linearGradient>
                <filter id="gr-blur2">
                  <feGaussianBlur stdDeviation="10" />
                </filter>
              </defs>
              <motion.ellipse cx="280" cy="350" rx="280" ry="46" fill="url(#gr-coal2)" filter="url(#gr-blur2)" style={{ opacity: glow }} />
              {/* flammes */}
              <motion.g style={{ scaleY: flame, transformOrigin: "280px 358px" }}>
                {Array.from({ length: 10 }).map((_, i) => (
                  <g key={i} transform={`translate(${6 + i * 56} ${196 + ((i * 3) % 4) * 10}) scale(0.62 1.3)`}>
                    <path className="gr-flame" style={{ animationDelay: `${-(i % 5) * 0.4}s` }} d={FLAME} fill="url(#gr-fl2)" opacity="0.92" />
                  </g>
                ))}
              </motion.g>
              {/* brochettes */}
              {rows.map((y, ri) => (
                <g key={ri}>
                  <line x1="14" y1={y} x2="546" y2={y} stroke="#d8d0c4" strokeWidth="4" strokeLinecap="round" />
                  {Array.from({ length: 6 }).map((_, i) => (
                    <g key={i}>
                      <motion.rect x={32 + i * 85} y={y - 30} width="76" height="60" rx="17" style={{ fill: i % 2 ? c2 : c1 }} />
                      <motion.path
                        d={`M${42 + i * 85} ${y - 14} l54 24 M${42 + i * 85} ${y + 2} l54 24`}
                        stroke="#120a06"
                        strokeWidth="5"
                        strokeLinecap="round"
                        style={{ opacity: marks }}
                      />
                      <ellipse cx={70 + i * 85} cy={y - 18} rx="20" ry="6" fill="#fff" opacity="0.13" />
                    </g>
                  ))}
                </g>
              ))}
              <rect x="6" y="296" width="548" height="12" rx="6" fill="#241a14" stroke="#4a3a2e" />
              {Array.from({ length: 10 }).map((_, i) => (
                <rect key={i} x={14 + i * 58} y="304" width="9" height="56" rx="3" fill="#1d1511" stroke="#3a2d24" />
              ))}
              {/* fumée */}
              {[120, 280, 430].map((x, i) => (
                <motion.path
                  key={x}
                  className="gr-smoke"
                  style={{ opacity: smoke, animationDelay: `${-i * 1.7}s` }}
                  d={`M${x} 40 c-24 -22 24 -40 0 -62 s24 -40 0 -62`}
                  fill="none"
                  stroke="#fff"
                  strokeOpacity="0.35"
                  strokeWidth="6"
                  strokeLinecap="round"
                  transform="translate(0 70)"
                />
              ))}
            </svg>
            <Embers n={16} />
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- Vidéo : de la marinade à l'assiette ---------- */

function BraiseVideo({ className }: { className?: string }) {
  const reduced = useReducedMotion();
  if (reduced) return <img className={className} src={`${IMGM}/braise.webp`} alt="" />;
  return <video className={className} src={`${IMGM}/braise.mp4`} poster={`${IMGM}/braise.webp`} autoPlay muted loop playsInline preload="metadata" aria-hidden />;
}

function GrillReel({ restaurant }: { restaurant: TemplateProps["restaurant"] }) {
  return (
    <section className="ff-reel">
      <div className="ff-reel-bg" aria-hidden>
        <BraiseVideo className="ff-reel-bgv" />
      </div>
      <div className="ff-reel-in">
        <div className="ff-reel-copy">
          <Tag icon={<Flame size={14} />}>En cuisine</Tag>
          <h2 className="ff-h2">
            <Line>Ça grille, ça fume,&nbsp;</Line>
            <Line delay={0.12}>
              <em className="ff-yellow">ça se partage</em>
            </Line>
          </h2>
          <Appear delay={0.15} y={20}>
            <p className="ff-p">
              Des viandes marinées, du charbon de bois et du temps : chez {restaurant.name}, chaque brochette est
              grillée à la commande.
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
          <BraiseVideo className="ff-reel-v" />
        </motion.div>
      </div>
    </section>
  );
}

/* ---------- Valeurs ---------- */

function Values() {
  const items: { i: ReactNode; a: string; b: string }[] = [
    { i: <Flame size={28} strokeWidth={1.6} />, a: "Le vrai feu", b: "Charbon de bois et cuisson lente : le goût que le gaz n'a jamais." },
    { i: <Wheat size={28} strokeWidth={1.6} />, a: "Produits du jour", b: "Viandes et poissons choisis le matin, épices préparées maison." },
    { i: <Users size={28} strokeWidth={1.6} />, a: "Fait pour partager", b: "Grandes tablées, plats à partager, ambiance de maquis." },
  ];
  return (
    <section className="ff-section gr-values">
      <ul className="ff-values">
        {items.map((v, k) => (
          <motion.li
            key={v.a}
            initial={{ opacity: 0, y: 40 }}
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
  );
}

/* ---------- Accueil ---------- */

function GrillHome(c: HomeCtx) {
  const { restaurant, menu, reviews, theme, light, waHref, reduced, ticker, wall, videos, onOpen, onAdd, poppedId, canAdd, visit } = c;
  return (
    <>
      <GrillHero c={c} />
      <Marquee items={ticker} className="ff-ticker" speed={26} />
      <FireScene reduced={reduced} onMenu={() => visit("menu")} />
      <GrillReel restaurant={restaurant} />
      <MenuSection menu={menu} onOpen={onOpen} onAdd={onAdd} poppedId={poppedId} canAdd={canAdd} />
      <Values />
      {wall.length >= 3 && <PhotoWall photos={wall} videos={videos} reduced={reduced} />}

      <section id="avis" className="ff-section ff-reviews">
        <Tag icon={<Star size={14} />}>Avis clients</Tag>
        <h2 className="ff-h2">
          <Line>Ils sont repartis&nbsp;</Line>
          <Line delay={0.1}>
            <em className="ff-yellow">rassasiés</em>
          </Line>
        </h2>
        <Appear>
          <ReviewList reviews={reviews} theme={{ ...theme, surface: light ? "#fffaf1" : "#1a1511" }} />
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

      <LocationBlock restaurant={restaurant} waHref={waHref} />
      <ResaSection restaurant={restaurant} theme={theme} waHref={waHref} />
    </>
  );
}

/* ---------- Page « Notre feu » ---------- */

function GrillStory({ restaurant, about, stats, reduced, visit }: Parameters<FFSkin["story"]>[0]) {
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
      <section className="ff-section ff-story">
        <div className="gr-story-grid">
          <div>
            <h2 className="ff-h2">
              <Line>Bien plus qu'un repas,&nbsp;</Line>
              <Line delay={0.1}>
                <em className="ff-yellow">un moment partagé</em>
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
          <div className="ff-photos ff-photos-story">
            <motion.figure
              className="ff-polaroid ff-p1"
              initial={reduced ? false : { opacity: 0, x: -80, rotate: -14 }}
              whileInView={{ opacity: 1, x: 0, rotate: -4 }}
              whileHover={{ rotate: 0, scale: 1.03 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
            >
              <FoodPic path={null} alt={PHOTOS[1].alt} fallback={PHOTOS[1].src} />
            </motion.figure>
            <motion.figure
              className="ff-polaroid ff-p2"
              initial={reduced ? false : { opacity: 0, x: 80, y: 40, rotate: 16 }}
              whileInView={{ opacity: 1, x: 0, y: 0, rotate: 5 }}
              whileHover={{ rotate: 0, scale: 1.05 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 1, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
            >
              <FoodPic path={null} alt={PHOTOS[0].alt} fallback={PHOTOS[0].src} />
            </motion.figure>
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
      </section>
      <Values />
      <FireScene reduced={reduced} onMenu={() => visit("menu")} />
      <section className="ff-band">
        <h2 className="ff-h2">
          <Line>Une table vous attend</Line>
        </h2>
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

/* ---------- Habillage ---------- */

const GRILL_CSS = `
.gr { font-family: 'DM Sans', system-ui, sans-serif; }
.gr .ff-h1, .gr .ff-h2, .gr .ff-cat-title, .gr .ff-order-h, .gr .ff-dish-title, .gr .ff-mobnav a, .gr .ff-score-n, .gr .ff-stats b, .gr .ff-ticket-brand, .gr .ff-ticket-total strong, .gr .ff-steps .ff-step-n { font-family: 'Oswald', 'Arial Narrow', sans-serif; font-style: normal; text-transform: uppercase; letter-spacing: .01em; }
.gr .ff-h1 { font-weight: 700; line-height: .96; font-size: clamp(2.8rem, 8.4vw, 6.4rem); }
.gr .ff-h2 { font-weight: 700; line-height: 1; font-size: clamp(2rem, 5.2vw, 3.6rem); }
.gr .ff-h2 em, .gr .ff-h1 em, .gr em { font-style: normal; }
.gr .ff-dish-title { font-weight: 700; }
.gr .ff-btn { border-radius: 4px; text-transform: uppercase; letter-spacing: .12em; font-size: .78rem; font-weight: 700; }
.gr .ff-btn-sm { font-size: .72rem; }
.gr .ff-tag { border-radius: 2px; text-transform: uppercase; letter-spacing: .18em; font-size: .68rem; }
.gr .ff-pills button { border-radius: 4px; text-transform: uppercase; letter-spacing: .08em; font-size: .74rem; }
.gr .ff-card, .gr .ff-glass, .gr .ff-modecard, .gr .ff-oline, .gr .ff-values li, .gr .ff-stats li, .gr .ff-score, .gr .ff-steps li, .gr .ff-loc-cards li, .gr .ff-map { border-radius: 8px; }
.gr .ff-logo-mark { border-radius: 8px; }
.gr .ff-links a { text-transform: uppercase; letter-spacing: .12em; font-size: .72rem; font-weight: 600; }
.gr .ff-ticker .pm-marquee-item { font-family: 'Oswald', sans-serif; font-style: normal; letter-spacing: .08em; }
.gr .ff-search, .gr .ff-sort { border-radius: 6px; }
.gr .ff-map { box-shadow: 12px 12px 0 -2px color-mix(in srgb, var(--ff-red) 80%, transparent), 0 40px 80px -30px rgba(0,0,0,.6); }
.gr .ff-reel-phone { border-radius: 16px; }

/* hero */
.gr-hero { position: relative; min-height: 100svh; display: grid; align-items: center; overflow: hidden; padding: 120px clamp(16px, 5vw, 64px) 150px; }
.gr-hero-bg { position: absolute; inset: 0; background: radial-gradient(70% 55% at 75% 78%, color-mix(in srgb, var(--ff-red) 38%, transparent), transparent 70%), radial-gradient(45% 40% at 12% 8%, color-mix(in srgb, var(--ff-yellow) 12%, transparent), transparent 70%), linear-gradient(180deg, var(--ff-bg) 0%, var(--ff-bg2) 100%); }
.gr-hero-in { position: relative; z-index: 3; max-width: 1320px; width: 100%; margin: 0 auto; display: grid; gap: 40px; align-items: center; }
@media (min-width: 960px) { .gr-hero-in { grid-template-columns: 1.05fr 1fr; } }
.gr-hero-copy { display: grid; gap: 4px; justify-items: start; }
.gr-hero-copy .ff-h1 { margin-top: 16px; }
.gr-hero-art { filter: drop-shadow(0 30px 60px rgba(0,0,0,.55)); }
.gr-skewers, .gr-fire-svg { width: 100%; height: auto; display: block; overflow: visible; }
.gr-chunk { animation: gr-turn 3.2s ease-in-out infinite alternate; transform-box: fill-box; transform-origin: 50% 50%; }
@keyframes gr-turn { from { transform: scaleY(.9) rotate(-1.5deg); filter: brightness(.86); } to { transform: scaleY(1) rotate(1.5deg); filter: brightness(1.12); } }
.gr-coal { animation: gr-glow 2.4s ease-in-out infinite alternate; }
@keyframes gr-glow { from { opacity: .65; } to { opacity: 1; } }
.gr-hero-flames { position: absolute; left: 0; right: 0; bottom: -2px; width: 100%; height: clamp(60px, 11vh, 110px); z-index: 2; opacity: .95; }
.gr-flame { transform-box: fill-box; transform-origin: 50% 100%; animation: gr-flick 1.6s ease-in-out infinite alternate; }
@keyframes gr-flick { 0% { transform: scale(1, .82) skewX(-4deg); } 50% { transform: scale(.96, 1.08) skewX(3deg); } 100% { transform: scale(1.03, .9) skewX(-2deg); } }
.gr-embers { position: absolute; inset: 0; overflow: hidden; pointer-events: none; z-index: 1; }
.gr-embers i { position: absolute; bottom: -12px; left: var(--x); width: var(--s); height: var(--s); border-radius: 50%; background: var(--ff-yellow); box-shadow: 0 0 10px 3px var(--ff-red); opacity: 0; animation: gr-rise var(--d) linear infinite; animation-delay: var(--dl); }
@keyframes gr-rise { 0% { transform: translate(0, 0); opacity: 0; } 12% { opacity: .95; } 100% { transform: translate(var(--dx), -105vh); opacity: 0; } }
.gr-scroll { position: absolute; z-index: 4; left: 50%; bottom: 22px; width: 24px; height: 40px; margin-left: -12px; border-radius: 14px; border: 2px solid color-mix(in srgb, var(--ff-text) 60%, transparent); display: none; }
.gr-scroll span { position: absolute; left: 50%; top: 7px; width: 4px; height: 8px; margin-left: -2px; border-radius: 2px; background: var(--ff-text); animation: gr-wheel 1.6s ease-in-out infinite; }
@keyframes gr-wheel { 0% { transform: translateY(0); opacity: 1; } 100% { transform: translateY(14px); opacity: 0; } }
@media (min-width: 960px) { .gr-scroll { display: block; } }

/* scène du feu */
.gr-fire { position: relative; background: var(--ff-bg2); }
.gr-fire-stick { position: sticky; top: 0; height: 100svh; overflow: hidden; display: grid; align-items: center; background: radial-gradient(60% 50% at 70% 85%, color-mix(in srgb, var(--ff-red) 22%, transparent), transparent 70%), var(--ff-bg2); }
.gr-fire-in { max-width: 1320px; width: 100%; margin: 0 auto; padding: 70px clamp(16px, 5vw, 64px) 20px; display: grid; gap: 18px; align-items: center; }
@media (min-width: 960px) { .gr-fire-in { grid-template-columns: .9fr 1.1fr; gap: 56px; } }
.gr-fire-copy { display: grid; gap: 14px; justify-items: start; }
.gr-fire-stage { position: relative; }
.gr-steps { list-style: none; padding: 0; margin: 6px 0 0; display: grid; gap: 4px; width: 100%; }
.gr-steps li { display: flex; gap: 14px; align-items: flex-start; padding: 8px 0; color: var(--ff-muted); transition: color .4s; }
.gr-steps li span { flex: none; width: 30px; height: 30px; border-radius: 50%; display: grid; place-items: center; font-weight: 700; font-size: .8rem; border: 1.5px solid var(--ff-border); transition: all .4s; }
.gr-steps li b { font-family: 'Oswald', sans-serif; text-transform: uppercase; letter-spacing: .06em; font-size: 1.05rem; font-weight: 600; }
.gr-steps li p { margin: 4px 0 0; font-size: .92rem; line-height: 1.55; overflow: hidden; max-width: 42ch; }
.gr-steps li.on { color: var(--ff-text); }
.gr-steps li.on span { background: var(--ff-red); border-color: var(--ff-red); color: var(--ff-red-ink); box-shadow: 0 0 0 6px color-mix(in srgb, var(--ff-red) 22%, transparent); }
.gr-steps li.done span { background: var(--ff-yellow); border-color: var(--ff-yellow); color: #1a1100; }
.gr-temp { display: flex; align-items: center; gap: 12px; width: 100%; max-width: 380px; color: var(--ff-yellow); }
.gr-temp b { font-family: 'Oswald', sans-serif; font-size: 1.7rem; min-width: 84px; font-weight: 700; }
.gr-temp-bar { flex: 1; height: 6px; border-radius: 6px; background: var(--ff-border); overflow: hidden; }
.gr-temp-bar i { display: block; height: 100%; background: linear-gradient(90deg, var(--ff-yellow), var(--ff-red)); }
.gr-smoke { animation: gr-smoke 5s ease-in-out infinite; }
@keyframes gr-smoke { 0%, 100% { transform: translate(0, 70px); } 50% { transform: translate(10px, 40px); } }
@media (max-width: 959px) { .gr-fire-stage { order: -1; max-height: 34svh; } .gr-fire-svg { max-height: 34svh; } .gr-steps li p { font-size: .85rem; } .gr-fire-in { padding-top: 76px; gap: 8px; } .gr-steps li { padding: 4px 0; } }

/* pages */
.gr .ff-phero-fx { background: radial-gradient(70% 100% at 80% 110%, color-mix(in srgb, var(--ff-red) 60%, transparent), transparent 70%), radial-gradient(40% 60% at 12% 0%, color-mix(in srgb, var(--ff-yellow) 16%, transparent), transparent 70%), var(--ff-bg2); }
.gr .ff-phero-fx::after { content: ""; position: absolute; inset: 0; background-image: radial-gradient(circle, var(--ff-yellow) 0 1.5px, transparent 2px), radial-gradient(circle, var(--ff-red) 0 2px, transparent 2.5px); background-size: 90px 120px, 140px 170px; background-position: 0 0, 40px 60px; opacity: .35; animation: gr-drift 14s linear infinite; mask-image: linear-gradient(0deg, #000, transparent 85%); -webkit-mask-image: linear-gradient(0deg, #000, transparent 85%); }
@keyframes gr-drift { to { background-position: 30px -240px, 10px -340px; } }
.gr .ff-phero-shade { background: linear-gradient(0deg, var(--ff-bg) 0%, transparent 45%); }
.gr .ff-phero-h, .gr .ff-phero .ff-lead, .gr .ff-crumb { color: var(--ff-text); }
.gr .ff-crumb { color: var(--ff-muted); }
.gr .ff-phero { min-height: 48svh; }
.gr-story-grid { display: grid; gap: 40px; align-items: center; }
@media (min-width: 900px) { .gr-story-grid { grid-template-columns: 1fr 1fr; gap: 64px; } }
.gr-story-art { position: relative; }
.gr .ff-resa-shade { background: linear-gradient(90deg, rgba(var(--ff-shade), .92), rgba(var(--ff-shade), .6)); }
.gr .ff-resa-bg .ff-phero-fx { opacity: 1; }
.gr .ff-band { background: linear-gradient(120deg, var(--ff-red), color-mix(in srgb, var(--ff-red) 55%, #000)); }

.gr-stack { position: relative; width: min(380px, 80vw); margin: 0 auto; aspect-ratio: 3 / 4.2; }
.gr-stack-back { position: absolute; inset: 0; border-radius: 10px; transform: translate(18px, 18px) rotate(3deg); background: var(--ff-red); box-shadow: 0 0 60px -10px var(--ff-red); }
.gr-stack-card { position: absolute; inset: 0; border-radius: 10px; overflow: hidden; border: 1px solid var(--ff-border); background: #120c09; transform: rotate(-2deg); box-shadow: 0 40px 80px -30px rgba(0,0,0,.8); }
.gr-stack-img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.gr-stack-shade { position: absolute; inset: 0; background: linear-gradient(0deg, rgba(12,9,7,.7), transparent 40%); pointer-events: none; }
.gr-stack-dots { position: absolute; left: 0; right: 0; bottom: 14px; display: flex; gap: 8px; justify-content: center; z-index: 2; }
.gr-stack-dots button { width: 26px; height: 4px; border-radius: 4px; background: rgba(255,255,255,.4); transition: background .3s, width .3s; }
.gr-stack-dots button.on { background: var(--ff-yellow); width: 40px; }
@media (min-width: 960px) { .gr-stack { width: min(430px, 100%); margin-left: auto; margin-right: 6%; } }
.gr .ff-phero-bg img { filter: saturate(1.15) contrast(1.05); object-position: 50% 55%; }
.gr .ff-phero-shade { background: linear-gradient(90deg, rgba(12,9,7,.94) 0%, rgba(12,9,7,.7) 55%, rgba(12,9,7,.45) 100%), linear-gradient(0deg, var(--ff-bg) 0%, transparent 30%); }
.gr .ff-phero-h, .gr .ff-phero .ff-lead { color: #fff; }
.gr .ff-crumb { color: rgba(255,255,255,.75); }

.gr .ff-stats b, .gr .ff-stats b * { font: inherit; color: inherit; }
.gr .ff-stats b { font-size: clamp(2rem, 5vw, 3rem); color: var(--ff-yellow); }
`;

const GRILL_SKIN: FFSkin = {
  fonts: FONTS,
  head: "'Oswald'",
  cls: "gr",
  css: GRILL_CSS,
  palette,
  pagePhoto: (src) => PAGE_PHOTO[src.split("/").pop() ?? ""] ?? PHOTOS[0].src,
  logo: (n) => <Flame size={n} />,
  home: (c) => <GrillHome {...c} />,
  story: (c) => <GrillStory {...c} />,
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
