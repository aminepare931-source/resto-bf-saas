import { useEffect, useMemo, useRef, useState } from "react";
import { m as mu, isOverridden, ps } from "@/lib/template-media";
import type { CSSProperties, ReactNode } from "react";
import { AnimatePresence, motion, useMotionTemplate, useScroll, useTransform } from "motion/react";
import type { MotionValue } from "motion/react";
import { ArrowRight, CalendarDays, CheckCircle2, ChefHat, Clock, MapPin, Phone, Play, Plus, Star, Users, Wine } from "lucide-react";
import { AdvancedReservationForm, groupByCategory } from "../shared";
import type { PublicMenuItem, TemplateProps, Theme } from "../shared";
import { Appear, CountUp, SmoothScroll, useReducedMotion } from "../motion/kit";
import { FastfoodShell, FoodPic, Line, PageHero, fcfa, lum, viewHref } from "./fastfood";
import type { FFSkin, HomeCtx, Palette, Pt } from "./fastfood";

/* ============================================================
   Premium « Aurum Signature » : brasserie chic
   Bordeaux, laiton et ivoire. Fenêtres en arche, cartes
   empilées, cave révélée au scroll. Typographie Cormorant.
   ============================================================ */

const FONTS =
  "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;0,600;1,300;1,400;1,500;1,600&family=Jost:wght@300;400;500;600&family=Pinyon+Script&display=swap";

const M = "/premium-motion/signature";
const P = {
  salle: `${M}/salle.webp`,
  convive: `${M}/convive.webp`,
  boeuf: `${M}/boeuf.webp`,
  dessert: `${M}/dessert.webp`,
  saumon: `${M}/saumon.webp`,
  salon: `${M}/salon.webp`,
  salle2: `${M}/salle2.webp`,
  vin: `${M}/vin-roses.webp`,
  table: `${M}/table-romantique.webp`,
  risotto: `${M}/risotto.webp`,
  cave: `${M}/cave.webp`,
  chef: `${M}/chef.webp`,
};
const DISH_FALLBACK = [P.boeuf, P.risotto, P.saumon, P.dessert];
const PAGE_PHOTO: Record<string, string> = {
  "plat.webp": P.risotto,
  "table.webp": P.table,
  "gros-plan.webp": P.boeuf,
  "mangeur.webp": P.convive,
  "salle.webp": P.salle,
};

function palette(light: boolean): Palette {
  const base: Palette = light
    ? {
        "--ff-bg": "#f7efe3",
        "--ff-bg2": "#efe3d0",
        "--ff-surface": "#fffaf2",
        "--ff-text": "#2b0e16",
        "--ff-muted": "#7b6055",
        "--ff-border": "rgba(122,18,48,0.2)",
        "--ff-shade": "247, 239, 227",
      }
    : {
        "--ff-bg": "#13060b",
        "--ff-bg2": "#1b0a11",
        "--ff-surface": "#250d17",
        "--ff-text": "#f3e8d9",
        "--ff-muted": "#c4aea0",
        "--ff-border": "rgba(217,183,121,0.24)",
        "--ff-shade": "19, 6, 11",
      };
  const red = light ? "#7a1230" : "#9b1c36";
  return {
    ...base,
    "--ff-red": red,
    "--ff-red-ink": lum(red) > 160 ? "#141414" : "#ffffff",
    "--ff-yellow": light ? "#9a7228" : "#d9b779",
  };
}

/* ---------- briques ---------- */

function Video({ src, poster, className }: { src: string; poster: string; className?: string }) {
  const reduced = useReducedMotion();
  if (reduced) return poster ? <img className={className} src={mu(poster)} alt="" /> : <span className={className} />;
  return <video className={className} src={mu(src)} poster={isOverridden(src) ? undefined : mu(poster)} autoPlay muted loop playsInline preload="auto" aria-hidden />;
}

function Ornament({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 120 14" aria-hidden>
      <path d="M0 7 H48 M72 7 H120" stroke="currentColor" strokeWidth="1" />
      <path d="M60 1 L66 7 L60 13 L54 7 Z" fill="none" stroke="currentColor" strokeWidth="1" />
      <circle cx="60" cy="7" r="1.6" fill="currentColor" />
    </svg>
  );
}

function Kicker({ children }: { children: ReactNode }) {
  return (
    <span className="sg-kicker">
      <Ornament className="sg-orn" />
      {children}
    </span>
  );
}

const CLIP_EASE = [0.76, 0, 0.24, 1] as const;
const CLIP_UP = { hide: { clipPath: "inset(100% 0 0 0)" }, show: { clipPath: "inset(0% 0 0 0)", transition: { duration: 1.4, ease: CLIP_EASE } } };
const CLIP_RIGHT = { hide: { clipPath: "inset(0 100% 0 0)" }, show: { clipPath: "inset(0 0% 0 0)", transition: { duration: 1.4, ease: CLIP_EASE } } };
const NOCLIP = { hide: { clipPath: "inset(0% 0 0 0)" }, show: { clipPath: "inset(0% 0 0 0)" } };

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];

/* ---------- intro : deux portes qui s'ouvrent ---------- */

function SgIntro({ name }: { name: string }) {
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [gone, setGone] = useState(false);
  useEffect(() => {
    if (reduced) return;
    const a = setTimeout(() => setOpen(true), 2300);
    const b = setTimeout(() => setGone(true), 3700);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [reduced]);
  if (reduced || gone) return null;
  const letter = name.trim().charAt(0).toUpperCase() || "A";
  const ease = [0.76, 0, 0.24, 1] as const;
  return (
    <div className="sg-intro" aria-hidden style={{ pointerEvents: open ? "none" : "auto" }}>
      <motion.div className="sg-door sg-door-l" initial={{ x: 0 }} animate={{ x: open ? "-101%" : 0 }} transition={{ duration: 1.25, ease }} />
      <motion.div className="sg-door sg-door-r" initial={{ x: 0 }} animate={{ x: open ? "101%" : 0 }} transition={{ duration: 1.25, ease }} />
      <motion.div className="sg-intro-c" animate={{ opacity: open ? 0 : 1, scale: open ? 1.08 : 1 }} transition={{ duration: 0.7 }}>
        <svg viewBox="0 0 120 120" className="sg-mono">
          <motion.circle cx="60" cy="60" r="54" fill="none" stroke="currentColor" strokeWidth="1" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.6, ease: "easeInOut" }} />
          <motion.circle cx="60" cy="60" r="47" fill="none" stroke="currentColor" strokeWidth=".5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.6, delay: 0.25, ease: "easeInOut" }} />
          <motion.text x="60" y="76" textAnchor="middle" className="sg-mono-l" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8, duration: 0.9 }}>
            {letter}
          </motion.text>
        </svg>
        <motion.b initial={{ opacity: 0, letterSpacing: "0.1em" }} animate={{ opacity: 1, letterSpacing: "0.42em" }} transition={{ delay: 0.9, duration: 1.3, ease: [0.16, 1, 0.3, 1] }}>
          {name}
        </motion.b>
        <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.5, duration: 0.8 }}>
          Savourer l'exception
        </motion.span>
      </motion.div>
    </div>
  );
}

/* ---------- hero : texte + fenêtres en arche ---------- */

function Ring() {
  return (
    <div className="sg-ring" aria-hidden>
      <svg viewBox="0 0 200 200">
        <defs>
          <path id="sg-circ" d="M100 100 m-78 0 a78 78 0 1 1 156 0 a78 78 0 1 1 -156 0" />
        </defs>
        <text>
          <textPath href="#sg-circ" startOffset="0">
            AURUM · SAVOURER L'EXCEPTION · TABLE D'EXCEPTION ·
          </textPath>
        </text>
      </svg>
      <span>
        <Wine size={26} strokeWidth={1.3} />
      </span>
    </div>
  );
}

function SgHero({ c }: { c: HomeCtx }) {
  const { restaurant, rating, reviews, sub, reduced } = c;
  const ref = useRef<HTMLElement | null>(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const yBig = useTransform(p, [0, 1], ["0%", reduced ? "0%" : "10%"]);
  const ySmall = useTransform(p, [0, 1], ["0%", reduced ? "0%" : "-22%"]);
  const yMarq = useTransform(p, [0, 1], ["0%", reduced ? "0%" : "-30%"]);
  const raw = restaurant.hero_title?.trim();
  const tagline = raw && raw.length <= 34 ? raw : "Savourer l'exception";
  const cuisine = restaurant.cuisine?.trim();
  const words = restaurant.name.trim().split(/\s+/);
  const first = words[0];
  const rest = words.slice(1).join(" ");
  const d = 2.5;
  return (
    <section id="accueil" ref={ref} className="sg-hero">
      <motion.div className="sg-marq" style={{ y: yMarq }} aria-hidden>
        <div className="sg-marq-t">
          {Array.from({ length: 4 }).map((_, i) => (
            <span key={i}>{tagline} ·&nbsp;</span>
          ))}
        </div>
      </motion.div>
      <div className="sg-hero-in">
        <div className="sg-hero-copy">
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: d, duration: 0.8 }}>
            <Kicker>Bien plus qu'un restaurant</Kicker>
          </motion.div>
          <h1 className="sg-name">
            <Line delay={d + 0.1}>{first}</Line>
            {rest && <Line delay={d + 0.25}>{rest}</Line>}
          </h1>
          <motion.p className="sg-cuis" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: d + 0.5, duration: 0.9 }}>
            {cuisine && cuisine.length <= 36 ? cuisine : "Brasserie & cuisine raffinée"}
          </motion.p>
          <motion.p className="sg-sig" initial={{ opacity: 0, x: -24, filter: "blur(6px)" }} animate={{ opacity: 1, x: 0, filter: "blur(0px)" }} transition={{ delay: d + 0.7, duration: 1.1 }}>
            {tagline}
          </motion.p>
          <Appear delay={d + 0.9} y={16}>
            <p className="sg-lead">{sub}</p>
          </Appear>
          <Appear delay={d + 1.05} y={16}>
            <div className="sg-cta">
              <a className="ff-btn ff-btn-red ff-btn-lg" href={viewHref("reservation")}>
                <CalendarDays size={17} /> Réserver une table
              </a>
              <a className="ff-btn ff-btn-line ff-btn-lg" href={viewHref("experience")}>
                <Play size={15} /> Découvrir notre univers
              </a>
            </div>
          </Appear>
          {reviews.length > 0 && (
            <Appear delay={d + 1.2} y={12}>
              <div className="sg-proof">
                <span className="ff-stars" aria-hidden>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} size={14} fill="currentColor" style={{ opacity: i < Math.round(rating ?? 0) ? 1 : 0.25 }} />
                  ))}
                </span>
                <b>{(rating ?? 0).toFixed(1)}</b> · {reviews.length} avis
              </div>
            </Appear>
          )}
        </div>
        <div className="sg-hero-art">
          <motion.div className="sg-arch sg-arch-big" style={{ y: yBig }} initial={{ clipPath: "inset(100% 0 0 0)" }} animate={{ clipPath: "inset(0% 0 0 0)" }} transition={{ delay: d, duration: 1.5, ease: [0.76, 0, 0.24, 1] }}>
            <Video src={`${M}/cuisine.mp4`} poster={`${M}/cuisine.webp`} className="sg-arch-v" />
          </motion.div>
          <span className="sg-arch-line" aria-hidden />
          <motion.div className="sg-arch sg-arch-small" style={{ y: ySmall }} initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: d + 0.6, duration: 1.1, ease: [0.16, 1, 0.3, 1] }}>
            <img src={mu(P.convive)} alt="" style={{ objectPosition: ps(P.convive, "50% 30%") }} />
          </motion.div>
          <Ring />
        </div>
      </div>
      <div className="sg-info">
        {restaurant.hours && (
          <span>
            <Clock size={15} /> {restaurant.hours}
          </span>
        )}
        {restaurant.address && (
          <span>
            <MapPin size={15} /> {restaurant.address}
          </span>
        )}
        {restaurant.phone && (
          <span>
            <Phone size={15} /> {restaurant.phone}
          </span>
        )}
      </div>
    </section>
  );
}

/* ---------- manifeste : phrase révélée mot à mot ---------- */

function Word({ w, i, n, p }: { w: string; i: number; n: number; p: MotionValue<number> }) {
  const o = useTransform(p, [i / n, Math.min(1, (i + 1.6) / n)], [0.16, 1]);
  return (
    <motion.span style={{ opacity: o }} className="sg-w">
      {w}{" "}
    </motion.span>
  );
}

const PERKS = ["Une cuisine raffinée", "Un service d'exception", "Une ambiance élégante", "Un lieu de partage"];

function clip(s: string, max: number) {
  if (s.length <= max) return s;
  const cut = s.slice(0, max);
  return cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:.\s]+$/, "") + ".";
}

function Manifeste({ about, reduced }: { about: string; reduced: boolean }) {
  const ref = useRef<HTMLElement | null>(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start 85%", "end 55%"] });
  const text = clip(about || "Une cuisine raffinée, une ambiance chaleureuse pour des moments inoubliables.", 230);
  const words = text.split(/\s+/);
  return (
    <section ref={ref} className="sg-mani">
      <Kicker>Notre histoire</Kicker>
      <p className="sg-mani-t">
        {reduced ? text : words.map((w, i) => <Word key={i} w={w} i={i} n={words.length} p={p} />)}
      </p>
      <ul className="sg-perks">
        {PERKS.map((t, i) => (
          <motion.li key={t} initial={reduced ? false : { opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.6 }} transition={{ delay: i * 0.1, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}>
            <em>{String(i + 1).padStart(2, "0")}</em>
            <span>{t}</span>
          </motion.li>
        ))}
      </ul>
      <a className="sg-link" href={viewHref("experience")}>
        En savoir plus <ArrowRight size={15} />
      </a>
    </section>
  );
}

/* ---------- la carte : actes empilés ---------- */

function CarteStack({ menu, onOpen, onAdd, canAdd }: { menu: PublicMenuItem[]; onOpen: (d: PublicMenuItem, pt: Pt) => void; onAdd: (d: PublicMenuItem) => void; canAdd: boolean }) {
  const groups = useMemo(() => groupByCategory(menu).slice(0, 5), [menu]);
  if (groups.length === 0) return null;
  return (
    <section id="carte" className="sg-carte">
      <div className="sg-carte-head">
        <Kicker>La carte</Kicker>
        <h2 className="sg-h2">
          <Line>Nos spécialités</Line>
        </h2>
        <p className="sg-carte-sub">Des plats savoureux, préparés avec passion.</p>
      </div>
      <div className="sg-stack">
        {groups.map(([cat, items], k) => {
          const lead = items.find((d) => d.image_url) ?? items[0];
          return (
            <article key={cat} className="sg-act" style={{ top: `calc(84px + ${k * 14}px)`, "--k": k } as CSSProperties}>
              <div className="sg-act-copy">
                <span className="sg-act-n">{ROMAN[k]}</span>
                <h3>{cat}</h3>
                <ul>
                  {items.slice(0, 5).map((d, i) => (
                    <motion.li key={d.id} initial={{ opacity: 0, x: -24 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, amount: 0.4 }} transition={{ delay: i * 0.08, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}>
                      <button onClick={(e) => onOpen(d, { x: e.clientX, y: e.clientY })} aria-label={`Voir ${d.name}`}>
                        <span className="sg-dish-top">
                          <b>{d.name}</b>
                          <i />
                          <em>{fcfa(d.price)}</em>
                        </span>
                        {d.description && <small>{d.description}</small>}
                      </button>
                      {canAdd && (
                        <button className="sg-add" onClick={() => onAdd(d)} aria-label={`Ajouter ${d.name}`}>
                          <Plus size={15} />
                        </button>
                      )}
                    </motion.li>
                  ))}
                </ul>
              </div>
              <div className="sg-act-art">
                <div className="sg-act-arch">
                  <FoodPic path={lead.image_url} alt={lead.name} fallback={DISH_FALLBACK[k % DISH_FALLBACK.length]} />
                </div>
              </div>
            </article>
          );
        })}
      </div>
      <div className="sg-center">
        <a className="ff-btn ff-btn-line" href={viewHref("menu")}>
          Voir toute la carte <ArrowRight size={15} />
        </a>
      </div>
    </section>
  );
}

/* ---------- le bar : vidéo verticale ---------- */

function Bar({ reduced }: { reduced: boolean }) {
  const ref = useRef<HTMLElement | null>(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y2 = useTransform(p, [0, 1], ["12%", reduced ? "12%" : "-18%"]);
  const rot = useTransform(p, [0, 1], [-4, 4]);
  return (
    <section ref={ref} className="sg-bar">
      <div className="sg-bar-in">
        <div className="sg-bar-copy">
          <Kicker>Le bar</Kicker>
          <h2 className="sg-h2 sg-h2-l">
            <Line>Cocktails</Line>
            <Line delay={0.12}>
              <em>signature</em>
            </Line>
          </h2>
          <Appear delay={0.2} y={18}>
            <p className="sg-p">
              Créations à la minute, agrumes pressés, verres givrés : le bar prolonge l'expérience avant, pendant et après le dîner.
            </p>
          </Appear>
          <Appear delay={0.3} y={18}>
            <ul className="sg-tags">
              <li>Cocktails</li>
              <li>Vins</li>
              <li>Digestifs</li>
            </ul>
          </Appear>
        </div>
        <div className="sg-bar-art">
          <motion.div className="sg-bar-v" initial="hide" whileInView="show" viewport={{ once: true, amount: 0.2 }}>
            <motion.div className="sg-clip" variants={reduced ? NOCLIP : CLIP_UP}>
              <Video src={`${M}/bar.mp4`} poster={`${M}/bar.webp`} className="sg-fill" />
            </motion.div>
          </motion.div>
          <motion.div className="sg-bar-ph" style={{ y: y2, rotate: rot }}>
            <img src={mu(P.vin)} alt="" loading="lazy" style={{ objectPosition: ps(P.vin) }} />
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/* ---------- la cave : ouverture circulaire au scroll ---------- */

function Cave({ reduced }: { reduced: boolean }) {
  const ref = useRef<HTMLElement | null>(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const r = useTransform(p, [0, 0.7], [6, 78]);
  const mask = useMotionTemplate`radial-gradient(circle at 50% 50%, transparent ${r}%, rgba(12,4,8,.97) ${useTransform(r, (v) => v + 22)}%)`;
  const scale = useTransform(p, [0, 1], [1.25, 1]);
  const tOp = useTransform(p, [0.45, 0.75], [0, 1]);
  const tY = useTransform(p, [0.45, 0.75], [40, 0]);
  return (
    <section ref={ref} className="sg-cave" style={{ height: reduced ? "auto" : "230vh" }}>
      <div className="sg-cave-stick">
        <motion.img className="sg-cave-img" src={mu(P.cave)} alt="Cave à vin" style={{ scale }} />
        {!reduced && <motion.div className="sg-cave-mask" style={{ background: mask }} />}
        <motion.div className="sg-cave-t" style={reduced ? undefined : { opacity: tOp, y: tY }}>
          <Kicker>La cave</Kicker>
          <h2 className="sg-h2 sg-h2-xl">
            <em>Chaque plat,</em>
            <br />
            son vin
          </h2>
          <p className="sg-p sg-p-c">Une sélection choisie avec soin pour accompagner la table.</p>
        </motion.div>
      </div>
    </section>
  );
}

/* ---------- le chef + chiffres ---------- */

function Chef({ stats, reduced }: { stats: HomeCtx["stats"]; reduced: boolean }) {
  const ref = useRef<HTMLElement | null>(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(p, [0, 1], ["-8%", reduced ? "-8%" : "8%"]);
  return (
    <section ref={ref} className="sg-chef">
      <motion.div className="sg-chef-ph" initial="hide" whileInView="show" viewport={{ once: true, amount: 0.2 }}>
        <motion.div className="sg-clip" variants={reduced ? NOCLIP : CLIP_RIGHT}>
          <motion.img src={mu(P.chef)} alt="Le chef dresse une assiette" style={{ y, scale: 1.18, objectPosition: ps(P.chef) }} loading="lazy" />
        </motion.div>
      </motion.div>
      <div className="sg-chef-t">
        <Kicker>En cuisine</Kicker>
        <blockquote>
          Cuisiner, c'est offrir <em>un instant</em> qui reste.
        </blockquote>
        <p className="sg-p">Des produits choisis, des gestes précis, et le temps de bien faire. Chaque assiette est dressée avec le même soin.</p>
        <span className="sg-hand">Le Chef</span>
        <ul className="sg-stats">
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
      </div>
    </section>
  );
}

/* ---------- ambiance : colonnes en décalage ---------- */

function Ambiance({ wall, reduced }: { wall: HomeCtx["wall"]; reduced: boolean }) {
  const ref = useRef<HTMLElement | null>(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const k = reduced ? 0 : 1;
  const y1 = useTransform(p, [0, 1], [70 * k, -90 * k]);
  const y2 = useTransform(p, [0, 1], [-60 * k, 80 * k]);
  const y3 = useTransform(p, [0, 1], [90 * k, -60 * k]);
  const ys = [y1, y2, y3];
  const fall = [P.salle, P.table, P.salon, P.vin, P.salle2, P.convive];
  const items = Array.from({ length: 6 }).map((_, i) => ({ w: wall[i], f: fall[i] }));
  const cols = [items.filter((_, i) => i % 3 === 0), items.filter((_, i) => i % 3 === 1), items.filter((_, i) => i % 3 === 2)];
  return (
    <section id="ambiance" ref={ref} className="sg-amb">
      <div className="sg-amb-head">
        <Kicker>Notre ambiance</Kicker>
        <h2 className="sg-h2">
          <Line>Un cadre élégant</Line>
          <Line delay={0.12}>
            pour vos <em>moments spéciaux</em>
          </Line>
        </h2>
        <a className="sg-link" href={viewHref("galerie")}>
          Voir la galerie <ArrowRight size={15} />
        </a>
      </div>
      <div className="sg-amb-cols">
        {cols.map((col, ci) => (
          <motion.div key={ci} className="sg-amb-col" style={{ y: ys[ci] }}>
            {col.map((it, i) => (
              <figure key={i} className={i % 2 ? "sg-amb-fig sg-tall" : "sg-amb-fig"}>
                <FoodPic path={it.w?.src ?? null} alt={it.w?.alt ?? "Ambiance"} fallback={it.w?.fallback ?? it.f} />
              </figure>
            ))}
          </motion.div>
        ))}
      </div>
    </section>
  );
}

/* ---------- réservation + localisation ---------- */

function Final({ restaurant, waHref }: { restaurant: TemplateProps["restaurant"]; waHref: string | null }) {
  const hasCity = !!restaurant.address && !!restaurant.city && restaurant.address.toLowerCase().includes(restaurant.city.toLowerCase());
  const address = [restaurant.address, hasCity ? "" : restaurant.city, "Burkina Faso"].filter(Boolean).join(", ");
  const q = encodeURIComponent(address);
  return (
    <section id="localisation" className="sg-final">
      <div className="sg-final-in">
        <motion.div className="sg-final-arch" initial="hide" whileInView="show" viewport={{ once: true, amount: 0.2 }}>
          <motion.div className="sg-clip" variants={CLIP_UP}>
            <img src={mu(P.table)} alt="Table dressée aux chandelles" loading="lazy" style={{ objectPosition: ps(P.table) }} />
          </motion.div>
        </motion.div>
        <div className="sg-final-t">
          <Kicker>Réservation</Kicker>
          <h2 className="sg-h2 sg-h2-xl">
            <Line>Une table</Line>
            <Line delay={0.12}>
              <em>vous attend</em>
            </Line>
          </h2>
          <Appear delay={0.2} y={16}>
            <p className="sg-p">Vivez une expérience culinaire inoubliable chez {restaurant.name}.</p>
          </Appear>
          <Appear delay={0.3} y={16}>
            <div className="sg-cta">
              <a className="ff-btn ff-btn-yellow ff-btn-lg" href={viewHref("reservation")}>
                Réserver maintenant <ArrowRight size={16} />
              </a>
              {waHref && (
                <a className="ff-btn ff-btn-line ff-btn-lg" href={waHref} target="_blank" rel="noopener noreferrer">
                  WhatsApp
                </a>
              )}
            </div>
          </Appear>
          <ul className="sg-final-info">
            {address && (
              <li>
                <MapPin size={16} /> {address}
              </li>
            )}
            {restaurant.hours && (
              <li>
                <Clock size={16} /> {restaurant.hours}
              </li>
            )}
          </ul>
        </div>
      </div>
      {address && (
        <motion.div className="sg-map" initial={{ opacity: 0, y: 50 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.3 }} transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}>
          <iframe title="Carte" loading="lazy" src={`https://www.google.com/maps?q=${q}&output=embed`} />
          <a className="ff-btn ff-btn-line ff-btn-sm sg-map-btn" href={`https://www.google.com/maps/search/?api=1&query=${q}`} target="_blank" rel="noopener noreferrer">
            Voir sur Google Maps <ArrowRight size={14} />
          </a>
        </motion.div>
      )}
    </section>
  );
}

/* ---------- témoignages : une citation à la fois ---------- */

function Citations({ reviews }: { reviews: HomeCtx["reviews"] }) {
  const list = reviews.filter((r) => r.comment).slice(0, 6);
  const [i, setI] = useState(0);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced || list.length < 2) return;
    const t = setInterval(() => setI((v) => (v + 1) % list.length), 6500);
    return () => clearInterval(t);
  }, [list.length, reduced]);
  const r = list[i];
  return (
    <section id="avis" className="sg-cit">
      <Kicker>Témoignages</Kicker>
      {!r ? (
        <div className="sg-cit-empty">
          <p>Soyez le premier à partager votre expérience.</p>
          <a className="ff-btn ff-btn-red ff-btn-sm" href={viewHref("avis")}>
            Laisser un avis
          </a>
        </div>
      ) : (
        <>
          <span className="sg-qm" aria-hidden>
            “
          </span>
          <div className="sg-cit-box">
            <AnimatePresence mode="wait">
              <motion.figure key={r.id} initial={{ opacity: 0, y: 26, filter: "blur(6px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} exit={{ opacity: 0, y: -20, filter: "blur(6px)" }} transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}>
                <blockquote>{r.comment}</blockquote>
                <figcaption>
                  <span className="ff-stars" aria-label={`${r.rating} sur 5`}>
                    {Array.from({ length: 5 }).map((_, s) => (
                      <Star key={s} size={14} fill="currentColor" style={{ opacity: s < r.rating ? 1 : 0.25 }} />
                    ))}
                  </span>
                  <b>{r.author_name}</b>
                </figcaption>
              </motion.figure>
            </AnimatePresence>
          </div>
          <div className="sg-dots">
            {list.map((x, s) => (
              <button key={x.id} className={s === i ? "on" : ""} onClick={() => setI(s)} aria-label={`Avis ${s + 1}`} />
            ))}
          </div>
          <a className="sg-link" href={viewHref("avis")}>
            Tous les avis <ArrowRight size={15} />
          </a>
        </>
      )}
    </section>
  );
}

/* ---------- pages ---------- */

function SgHome(c: HomeCtx) {
  const { restaurant, menu, reviews, waHref, reduced, about, onOpen, onAdd, canAdd, wall, stats } = c;
  return (
    <>
      <SgHero c={c} />
      <Manifeste about={about} reduced={reduced} />
      <CarteStack menu={menu} onOpen={onOpen} onAdd={onAdd} canAdd={canAdd} />
      <Bar reduced={reduced} />
      <Cave reduced={reduced} />
      <Chef stats={stats} reduced={reduced} />
      <Ambiance wall={wall} reduced={reduced} />
      <Final restaurant={restaurant} waHref={waHref} />
      <Citations reviews={reviews} />
    </>
  );
}

function SgStory({ restaurant, about, stats, reduced }: Parameters<FFSkin["story"]>[0]) {
  return (
    <>
      <PageHero crumb="Notre histoire" eyebrow="Notre histoire" icon={<ChefHat size={14} />} title="Une passion née" em="du goût du partage" sub={`${restaurant.name} · ${restaurant.city}`} photo="" />
      <Manifeste about={about} reduced={reduced} />
      <Chef stats={stats} reduced={reduced} />
      <Bar reduced={reduced} />
      <Cave reduced={reduced} />
    </>
  );
}

function SgResa({ restaurant, theme, waHref, reduced }: { restaurant: TemplateProps["restaurant"]; theme: Theme; waHref: string | null; reduced: boolean }) {
  const ref = useRef<HTMLElement | null>(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const imgY = useTransform(p, [0, 1], ["0%", reduced ? "0%" : "-8%"]);
  const tlRef = useRef<HTMLOListElement | null>(null);
  const { scrollYProgress: tp } = useScroll({ target: tlRef, offset: ["start 75%", "end 60%"] });
  const steps = [
    { i: <CalendarDays size={22} />, a: "Choisissez", b: "la date et l'heure qui vous conviennent." },
    { i: <Users size={22} />, a: "Précisez", b: "le nombre de convives et l'occasion." },
    { i: <CheckCircle2 size={22} />, a: "Installez-vous", b: "votre table est dressée, il ne reste qu'à savourer." },
  ];
  return (
    <>
      <section id="reservation" ref={ref} className="sg-rs">
        <div className="sg-rs-l">
          <div className="sg-rs-stick">
            <motion.img src={mu(P.table)} alt="" style={{ y: imgY, scale: 1.12, objectPosition: ps(P.table) }} />
            <span className="sg-rs-shade" />
            <div className="sg-rs-t">
              <Kicker>Réservation</Kicker>
              <h1 className="sg-h2 sg-h2-xl">
                <Line>Réservez</Line>
                <Line delay={0.12}>
                  <em>votre table</em>
                </Line>
              </h1>
              <motion.p className="sg-sig" initial={reduced ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6, duration: 0.9 }}>
                une soirée à savourer
              </motion.p>
              <ul className="sg-rs-chips">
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
            </div>
          </div>
        </div>
        <div className="sg-rs-r">
          <motion.div className="sg-rs-card" initial={reduced ? false : { opacity: 0, y: 50 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35, duration: 1, ease: [0.16, 1, 0.3, 1] }}>
            <AdvancedReservationForm restaurantId={restaurant.id} restaurantName={restaurant.name} theme={theme} waLink={waHref} />
          </motion.div>
          <div className="sg-tl-wrap">
            <h2 className="sg-tl-h">Comment ça se passe</h2>
            <ol className="sg-tl" ref={tlRef}>
              <motion.span className="sg-tl-line" style={{ scaleY: reduced ? 1 : tp }} aria-hidden />
              {steps.map((s, k) => (
                <motion.li key={s.a} initial={reduced ? false : { opacity: 0, x: 30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, amount: 0.6 }} transition={{ delay: k * 0.1, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}>
                  <span className="sg-tl-ic">{s.i}</span>
                  <div>
                    <b>{s.a}</b>
                    <small>{s.b}</small>
                  </div>
                </motion.li>
              ))}
            </ol>
          </div>
        </div>
      </section>
      <Cave reduced={reduced} />
    </>
  );
}

/* ---------- habillage ---------- */

const SG_CSS = `
.sg { font-family: 'Jost', system-ui, sans-serif; font-weight: 400; }
.sg .ff-btn { border-radius: 2px; text-transform: uppercase; letter-spacing: .14em; font-size: .74rem; font-weight: 500; font-family: 'Jost', sans-serif; }
.sg .ff-btn-lg { padding: 17px 30px; }
.sg .ff-btn-line { border-color: rgba(217,183,121,.55); color: var(--ff-text); }
.sg .ff-btn-line:hover { background: rgba(217,183,121,.12); }
.sg .ff-btn-yellow { color: #1a0a10; }
.sg-kicker { display: inline-flex; align-items: center; gap: 12px; font-size: .74rem; letter-spacing: .3em; text-transform: uppercase; color: var(--ff-yellow); font-weight: 500; }
.sg-orn { width: 54px; height: 10px; color: var(--ff-yellow); flex: none; }
.sg-h2 { font-family: 'Cormorant Garamond', Georgia, serif; font-weight: 300; font-size: clamp(2.3rem, 5.4vw, 4rem); line-height: 1.04; margin: 14px 0 0; letter-spacing: -.01em; }
.sg-h2 em { font-style: italic; font-weight: 400; color: var(--ff-yellow); }
.sg-h2-xl { font-size: clamp(2.8rem, 7vw, 5.4rem); }
.sg-p { color: var(--ff-muted); line-height: 1.75; font-size: 1.02rem; max-width: 46ch; margin: 16px 0 0; font-weight: 300; }
.sg-p-c { margin-left: auto; margin-right: auto; text-align: center; color: rgba(255,255,255,.82); }
.sg-link { display: inline-flex; align-items: center; gap: 8px; color: var(--ff-yellow); text-transform: uppercase; letter-spacing: .18em; font-size: .74rem; font-weight: 500; border-bottom: 1px solid rgba(217,183,121,.4); padding-bottom: 5px; margin-top: 22px; }
.sg-center { display: flex; justify-content: center; margin-top: 56px; }
.sg-sig { font-family: 'Pinyon Script', cursive; font-size: clamp(2rem, 4.2vw, 3rem); color: var(--ff-yellow); margin: 0; line-height: 1.2; }
.sg-cta { display: flex; gap: 12px; flex-wrap: wrap; margin-top: 28px; }

.sg .ff-h1, .sg .ff-h2, .sg .ff-cat-title, .sg .ff-order-h, .sg .ff-dish-title, .sg .ff-mobnav a, .sg .ff-score-n, .sg .ff-stats b, .sg .ff-ticket-brand, .sg .ff-ticket-total strong, .sg .ff-steps .ff-step-n, .sg .ff-phero-h { font-family: 'Cormorant Garamond', Georgia, serif; font-style: normal; text-transform: none; letter-spacing: 0; font-weight: 400; }
.sg .ff-phero-h { font-size: clamp(2.8rem, 6.6vw, 5.2rem); line-height: 1; color: #fff; }
.sg .ff-phero-h em, .sg .ff-h2 em { font-style: italic; color: var(--ff-yellow); }
.sg .ff-h2 { font-size: clamp(2rem, 4.6vw, 3.3rem); }
.sg .ff-phero .ff-lead { color: rgba(255,255,255,.85); }
.sg .ff-phero-shade { background: linear-gradient(90deg, rgba(19,6,11,.93) 0%, rgba(19,6,11,.65) 55%, rgba(19,6,11,.35) 100%), linear-gradient(0deg, var(--ff-bg) 0%, transparent 30%); }
.sg .ff-phero-fx { background: radial-gradient(70% 100% at 80% 110%, color-mix(in srgb, var(--ff-red) 70%, transparent), transparent 70%), var(--ff-bg2); }

/* intro */
.sg-intro { position: fixed; inset: 0; z-index: 200; overflow: hidden; }
.sg-door { position: absolute; top: 0; bottom: 0; width: 50.2%; background: linear-gradient(180deg, #1b0a11, #0d0407); }
.sg-door-l { left: 0; border-right: 1px solid rgba(217,183,121,.55); }
.sg-door-r { right: 0; border-left: 1px solid rgba(217,183,121,.55); }
.sg-door::after { content: ""; position: absolute; inset: 22px; border: 1px solid rgba(217,183,121,.25); }
.sg-intro-c { position: absolute; inset: 0; display: grid; place-content: center; justify-items: center; gap: 18px; color: #d9b779; z-index: 3; text-align: center; padding: 20px; }
.sg-mono { width: 118px; height: 118px; }
.sg-mono-l { font-family: 'Cormorant Garamond', serif; font-size: 58px; fill: currentColor; font-style: italic; }
.sg-intro-c b { font-family: 'Cormorant Garamond', serif; font-weight: 400; font-size: clamp(1.4rem, 4vw, 2.4rem); text-transform: uppercase; }
.sg-intro-c span { font-family: 'Pinyon Script', cursive; font-size: 1.7rem; color: #f3e8d9; }

/* hero */
.sg-hero { position: relative; min-height: 100svh; padding: 110px clamp(18px, 5vw, 84px) 0; display: grid; grid-template-rows: 1fr auto; overflow: hidden; background: radial-gradient(60% 70% at 78% 40%, rgba(155,28,54,.45), transparent 70%), radial-gradient(50% 50% at 8% 90%, rgba(217,183,121,.12), transparent 70%), var(--ff-bg); }
.sg-marq { position: absolute; left: 0; right: 0; top: 18%; pointer-events: none; opacity: .9; }
.sg-marq-t { display: flex; white-space: nowrap; width: max-content; animation: sg-marq 60s linear infinite; font-family: 'Cormorant Garamond', serif; font-style: italic; font-weight: 300; font-size: clamp(6rem, 17vw, 15rem); line-height: 1; color: transparent; -webkit-text-stroke: 1px rgba(217,183,121,.2); }
@keyframes sg-marq { to { transform: translateX(-25%); } }
.sg-hero-in { position: relative; z-index: 2; max-width: 1380px; margin: 0 auto; width: 100%; display: grid; gap: 40px; align-items: center; padding: 20px 0 40px; }
@media (min-width: 980px) { .sg-hero-in { grid-template-columns: 1.1fr .9fr; gap: 40px; } }
.sg-name { font-family: 'Cormorant Garamond', serif; font-weight: 300; font-size: clamp(3.4rem, 9.4vw, 8rem); line-height: .94; margin: 20px 0 0; letter-spacing: -.02em; color: var(--ff-text); }
.sg-name .ff-line:first-child { font-weight: 500; background: linear-gradient(180deg, #f1d9a2, #c4964a); -webkit-background-clip: text; background-clip: text; color: transparent; }
.sg-name .ff-line { padding-bottom: .08em; }
.sg-cuis { font-family: 'Cormorant Garamond', serif; font-style: italic; font-size: clamp(1.5rem, 3vw, 2.2rem); margin: 14px 0 0; color: var(--ff-text); }
.sg-sig { margin-top: 2px; }
.sg-lead { color: var(--ff-muted); max-width: 44ch; line-height: 1.7; margin: 16px 0 0; font-weight: 300; }
.sg-proof { margin-top: 26px; display: inline-flex; align-items: center; gap: 10px; font-size: .9rem; color: var(--ff-muted); }
.sg-proof b { color: var(--ff-text); }
.sg-hero-art { position: relative; min-height: 460px; display: grid; place-items: center; }
.sg-arch { overflow: hidden; border-radius: 999px 999px 0 0; }
.sg-arch-big { width: min(100%, 400px); aspect-ratio: 3 / 4.5; position: relative; border: 1px solid rgba(217,183,121,.5); box-shadow: 0 40px 80px rgba(0,0,0,.5); }
.sg-arch-v { width: 100%; height: 100%; object-fit: cover; filter: saturate(1.1) contrast(1.05); }
.sg-arch-line { position: absolute; width: min(100%, 400px); aspect-ratio: 3 / 4.5; border: 1px solid rgba(217,183,121,.3); border-radius: 999px 999px 0 0; transform: translate(20px, 20px); pointer-events: none; }
.sg-arch-small { position: absolute; width: clamp(120px, 32%, 190px); aspect-ratio: 3 / 4; left: 0; bottom: 4%; border: 3px solid var(--ff-bg); box-shadow: 0 20px 50px rgba(0,0,0,.55); }
.sg-arch-small img { width: 100%; height: 100%; object-fit: cover; }
.sg-ring { position: absolute; right: -2%; top: 4%; width: 140px; height: 140px; display: grid; place-items: center; color: var(--ff-yellow); background: rgba(19,6,11,.7); border-radius: 50%; backdrop-filter: blur(6px); }
.sg-ring > svg { position: absolute; inset: 0; width: 100%; height: 100%; animation: sg-spin 24s linear infinite; }
.sg-ring text { fill: currentColor; font: 500 13px 'Jost', sans-serif; letter-spacing: .16em; }
@keyframes sg-spin { to { transform: rotate(360deg); } }
@media (min-width: 980px) { .sg-arch-small { left: -6%; } .sg-ring { right: -4%; } }
.sg-info { position: relative; z-index: 2; border-top: 1px solid var(--ff-border); display: flex; flex-wrap: wrap; justify-content: center; gap: 12px 40px; padding: 20px 0; font-size: .86rem; color: var(--ff-muted); }
.sg-info span { display: inline-flex; align-items: center; gap: 8px; }
.sg-info svg { color: var(--ff-yellow); }

/* manifeste */
.sg-mani { position: relative; padding: clamp(80px, 12vw, 160px) clamp(18px, 6vw, 90px); text-align: center; background: var(--ff-bg2); }
.sg-mani-t { font-family: 'Cormorant Garamond', serif; font-weight: 400; font-size: clamp(1.8rem, 4.2vw, 3.3rem); line-height: 1.25; max-width: 24ch; margin: 28px auto 0; color: var(--ff-text); }
@media (min-width: 900px) { .sg-mani-t { max-width: 28ch; } }
.sg-perks { list-style: none; margin: 56px auto 0; padding: 0; display: grid; gap: 0; max-width: 1000px; border-top: 1px solid var(--ff-border); }
@media (min-width: 760px) { .sg-perks { grid-template-columns: repeat(4, 1fr); } }
.sg-perks li { padding: 22px 12px; display: grid; gap: 6px; border-bottom: 1px solid var(--ff-border); }
@media (min-width: 760px) { .sg-perks li { border-bottom: 0; border-right: 1px solid var(--ff-border); } .sg-perks li:last-child { border-right: 0; } }
.sg-perks em { font-family: 'Cormorant Garamond', serif; font-size: 1.6rem; color: var(--ff-yellow); font-style: italic; }
.sg-perks span { font-size: .92rem; color: var(--ff-text); }

/* carte empilée */
.sg-carte { padding: clamp(70px, 10vw, 130px) clamp(14px, 4vw, 64px) clamp(60px, 8vw, 110px); background: var(--ff-bg); }
.sg-carte-head { text-align: center; display: grid; justify-items: center; margin-bottom: 40px; }
.sg-carte-sub { color: var(--ff-muted); margin: 12px 0 0; }
.sg-stack { max-width: 1180px; margin: 0 auto; }
.sg-act { position: sticky; display: grid; gap: 0; height: auto; min-height: 66svh; margin-bottom: 26px; border: 1px solid var(--ff-border); background: linear-gradient(135deg, var(--ff-surface), var(--ff-bg2)); overflow: hidden; box-shadow: 0 -20px 50px rgba(0,0,0,.35); }
.sg-act:nth-child(even) { background: linear-gradient(135deg, #2c0f1a, #1b0a11); }
@media (min-width: 860px) { .sg-act { grid-template-columns: 1.15fr .85fr; height: 70svh; min-height: 480px; } .sg-act:nth-child(even) { grid-template-columns: .85fr 1.15fr; } .sg-act:nth-child(even) .sg-act-art { order: -1; } }
.sg-act-copy { padding: clamp(24px, 4vw, 52px); display: grid; align-content: center; gap: 6px; position: relative; }
.sg-act-n { font-family: 'Cormorant Garamond', serif; font-style: italic; font-size: clamp(3rem, 6vw, 5rem); line-height: 1; color: rgba(217,183,121,.35); }
.sg-act-copy h3 { font-family: 'Cormorant Garamond', serif; font-weight: 400; font-size: clamp(1.9rem, 3.4vw, 2.8rem); margin: 0 0 14px; color: var(--ff-text); }
.sg-act-copy ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 14px; }
.sg-act-copy li { display: flex; align-items: flex-start; gap: 10px; }
.sg-act-copy li > button:first-child { flex: 1; text-align: left; background: none; border: 0; color: inherit; padding: 0; cursor: pointer; display: grid; gap: 3px; }
.sg-dish-top { display: flex; align-items: baseline; gap: 10px; }
.sg-dish-top b { font-family: 'Cormorant Garamond', serif; font-weight: 500; font-size: 1.3rem; color: var(--ff-text); }
.sg-dish-top i { flex: 1; border-bottom: 1px dotted rgba(217,183,121,.4); transform: translateY(-4px); min-width: 20px; }
.sg-dish-top em { font-style: normal; font-weight: 500; color: var(--ff-yellow); white-space: nowrap; font-size: .95rem; }
.sg-act-copy small { color: var(--ff-muted); font-size: .86rem; font-weight: 300; line-height: 1.5; }
.sg-add { width: 30px; height: 30px; flex: none; border-radius: 50%; border: 1px solid rgba(217,183,121,.5); background: transparent; color: var(--ff-yellow); display: grid; place-items: center; cursor: pointer; }
.sg-add:hover { background: var(--ff-yellow); color: #1a0a10; }
.sg-act-art { position: relative; min-height: 260px; display: grid; place-items: center; padding: 26px; background: radial-gradient(70% 70% at 50% 50%, rgba(155,28,54,.35), transparent 75%); }
.sg-act-arch { width: min(100%, 340px); height: 100%; min-height: 320px; max-height: 100%; border-radius: 999px 999px 0 0; overflow: hidden; border: 1px solid rgba(217,183,121,.5); }
.sg-act-arch .ff-img, .sg-act-arch img { width: 100%; height: 100%; object-fit: cover; }

/* bar */
.sg-bar { background: linear-gradient(180deg, var(--ff-bg), #2a0b17 55%, var(--ff-bg)); padding: clamp(70px, 10vw, 140px) clamp(18px, 5vw, 84px); overflow: hidden; }
.sg-bar-in { max-width: 1280px; margin: 0 auto; display: grid; gap: 50px; align-items: center; }
@media (min-width: 900px) { .sg-bar-in { grid-template-columns: 1fr 1fr; gap: 80px; } }
.sg-h2-l { font-size: clamp(2.8rem, 6vw, 5rem); }
.sg-tags { list-style: none; padding: 0; margin: 26px 0 0; display: flex; gap: 10px; flex-wrap: wrap; }
.sg-tags li { padding: 8px 18px; border: 1px solid rgba(217,183,121,.45); text-transform: uppercase; letter-spacing: .16em; font-size: .7rem; color: var(--ff-yellow); }
.sg-bar-art { position: relative; display: grid; justify-items: center; }
.sg-bar-v { position: relative; width: min(100%, 380px); aspect-ratio: 9 / 15; overflow: hidden; border: 1px solid rgba(217,183,121,.5); box-shadow: 0 40px 90px rgba(0,0,0,.55); }
.sg-clip { position: absolute; inset: 0; overflow: hidden; }
.sg-fill { width: 100%; height: 100%; object-fit: cover; display: block; }
.sg-bar-ph { position: absolute; width: clamp(160px, 52%, 270px); right: 0; bottom: -6%; border: 4px solid var(--ff-bg); box-shadow: 0 24px 50px rgba(0,0,0,.6); }
@media (min-width: 900px) { .sg-bar-ph { right: -4%; } }
.sg-bar-ph img { width: 100%; display: block; }

/* cave */
.sg-cave { position: relative; background: #0c0408; }
.sg-cave-stick { position: sticky; top: 0; height: 100svh; overflow: hidden; display: grid; place-items: center; }
.sg-cave-img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.sg-cave-mask { position: absolute; inset: 0; }
.sg-cave-stick::after { content: ""; position: absolute; inset: 0; background: radial-gradient(60% 60% at 50% 50%, rgba(12,4,8,.6), rgba(12,4,8,.2)); }
.sg-cave-t { position: relative; z-index: 3; text-align: center; display: grid; justify-items: center; padding: 20px; }
.sg-cave-t .sg-h2 { color: #fff; text-shadow: 0 6px 40px rgba(0,0,0,.7); }
.sg-cave-t .sg-p { text-shadow: 0 2px 20px rgba(0,0,0,.8); }

/* chef */
.sg-chef { padding: clamp(70px, 10vw, 140px) clamp(18px, 5vw, 84px); max-width: 1380px; margin: 0 auto; display: grid; gap: 44px; align-items: center; }
@media (min-width: 900px) { .sg-chef { grid-template-columns: 1.15fr .85fr; gap: 80px; } }
.sg-chef-ph { position: relative; overflow: hidden; aspect-ratio: 4 / 4.2; border: 1px solid var(--ff-border); }
.sg-chef-ph img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; display: block; }
.sg-chef-t blockquote { font-family: 'Cormorant Garamond', serif; font-weight: 300; font-size: clamp(2rem, 4.4vw, 3.4rem); line-height: 1.12; margin: 18px 0 0; }
.sg-chef-t blockquote em { color: var(--ff-yellow); font-weight: 400; }
.sg-hand { display: block; font-family: 'Pinyon Script', cursive; font-size: 2.2rem; color: var(--ff-yellow); margin: 18px 0 0; }
.sg-stats { list-style: none; margin: 32px 0 0; padding: 26px 0 0; border-top: 1px solid var(--ff-border); display: grid; grid-template-columns: repeat(2, 1fr); gap: 22px; }
.sg-stats b { display: block; font-family: 'Cormorant Garamond', serif; font-size: 2.6rem; font-weight: 400; color: var(--ff-text); line-height: 1; }
.sg-stats b * { font: inherit; color: inherit; }
.sg-stats li > span { font-size: .78rem; letter-spacing: .14em; text-transform: uppercase; color: var(--ff-muted); }
.sg-h2 .ff-line, .sg-name .ff-line { display: block; }

/* ambiance */
.sg-amb { padding: clamp(70px, 10vw, 130px) clamp(14px, 4vw, 64px); overflow: hidden; background: var(--ff-bg2); }
.sg-amb-head { text-align: center; display: grid; justify-items: center; margin-bottom: 56px; }
.sg-amb-cols { max-width: 1180px; margin: 0 auto; display: grid; grid-template-columns: repeat(3, 1fr); gap: clamp(8px, 2vw, 22px); align-items: start; }
.sg-amb-col { display: grid; gap: clamp(8px, 2vw, 22px); }
.sg-amb-fig { margin: 0; overflow: hidden; aspect-ratio: 4 / 3.3; border: 1px solid var(--ff-border); }
.sg-amb-fig.sg-tall { aspect-ratio: 3 / 4; }
.sg-amb-fig .ff-img, .sg-amb-fig img { width: 100%; height: 100%; object-fit: cover; transition: transform 1.4s cubic-bezier(.16,1,.3,1); }
.sg-amb-fig:hover img, .sg-amb-fig:hover .ff-img { transform: scale(1.08); }

/* final */
.sg-final { padding: clamp(70px, 10vw, 130px) clamp(18px, 5vw, 84px); background: radial-gradient(60% 60% at 20% 40%, rgba(155,28,54,.4), transparent 70%), var(--ff-bg); }
.sg-final-in { max-width: 1240px; margin: 0 auto; display: grid; gap: 48px; align-items: center; }
@media (min-width: 900px) { .sg-final-in { grid-template-columns: .8fr 1.2fr; gap: 80px; } }
.sg-final-arch { position: relative; width: min(100%, 380px); aspect-ratio: 3 / 4.2; border-radius: 999px 999px 0 0; overflow: hidden; border: 1px solid rgba(217,183,121,.5); justify-self: center; }
.sg-final-arch img { width: 100%; height: 100%; object-fit: cover; display: block; }
.sg-final-info { list-style: none; padding: 0; margin: 28px 0 0; display: grid; gap: 10px; color: var(--ff-muted); font-size: .92rem; }
.sg-final-info li { display: flex; gap: 10px; align-items: center; }
.sg-final-info svg { color: var(--ff-yellow); flex: none; }
.sg-map { position: relative; max-width: 1240px; margin: 56px auto 0; height: 300px; border: 1px solid rgba(217,183,121,.5); overflow: hidden; }
.sg-map iframe { width: 100%; height: 100%; border: 0; filter: grayscale(.4) contrast(1.05); }
.sg-map-btn { position: absolute; right: 14px; bottom: 14px; background: rgba(19,6,11,.85); }

/* citations */
.sg-cit { text-align: center; padding: clamp(70px, 10vw, 130px) clamp(18px, 5vw, 84px); background: var(--ff-bg2); display: grid; justify-items: center; position: relative; }
.sg-qm { font-family: 'Cormorant Garamond', serif; font-size: 8rem; line-height: .6; color: rgba(217,183,121,.3); margin-top: 30px; }
.sg-cit-box { min-height: 190px; display: grid; align-items: center; max-width: 860px; }
.sg-cit blockquote { font-family: 'Cormorant Garamond', serif; font-style: italic; font-weight: 400; font-size: clamp(1.6rem, 3.4vw, 2.6rem); line-height: 1.3; margin: 0; }
.sg-cit figcaption { margin-top: 22px; display: grid; gap: 6px; justify-items: center; color: var(--ff-muted); }
.sg-cit figcaption b { color: var(--ff-text); letter-spacing: .14em; text-transform: uppercase; font-size: .8rem; font-weight: 500; }
.sg-dots { display: flex; gap: 10px; margin-top: 26px; }
.sg .sg-dots button { min-width: 0; min-height: 0; border-radius: 0; width: 28px; height: 3px; border: 0; background: rgba(217,183,121,.3); cursor: pointer; padding: 0; transition: background .4s, width .4s; }
.sg .sg-dots button.on { background: var(--ff-yellow); width: 46px; }
.sg-cit-empty { display: grid; gap: 16px; justify-items: center; margin-top: 30px; }

/* réservation */
.sg-rs { display: grid; background: var(--ff-bg); }
@media (min-width: 980px) { .sg-rs { grid-template-columns: .9fr 1.1fr; } }
.sg-rs-l { position: relative; }
.sg-rs-stick { position: relative; min-height: 70svh; overflow: hidden; display: grid; align-items: end; padding: 110px clamp(18px, 4vw, 56px) 50px; }
@media (min-width: 980px) { .sg-rs-stick { position: sticky; top: 0; height: 100svh; } }
.sg-rs-stick img { position: absolute; inset: -6% 0; width: 100%; height: 112%; object-fit: cover; }
.sg-rs-shade { position: absolute; inset: 0; background: linear-gradient(0deg, rgba(19,6,11,.95) 5%, rgba(19,6,11,.35) 60%, rgba(19,6,11,.55)); }
.sg-rs-t { position: relative; z-index: 2; display: grid; justify-items: start; }
.sg-rs-chips { list-style: none; padding: 0; margin: 20px 0 0; display: flex; flex-wrap: wrap; gap: 10px; }
.sg-rs-chips li { display: inline-flex; align-items: center; gap: 8px; padding: 8px 16px; border: 1px solid rgba(217,183,121,.45); font-size: .85rem; color: var(--ff-text); background: rgba(19,6,11,.6); }
.sg-rs-chips svg { color: var(--ff-yellow); }
.sg-rs-r { padding: clamp(24px, 5vw, 70px) clamp(16px, 4vw, 64px); display: grid; gap: 60px; align-content: start; background: radial-gradient(70% 40% at 80% 0%, rgba(155,28,54,.3), transparent 70%); }
@media (min-width: 980px) { .sg-rs-r { padding-top: 120px; } }
.sg-rs-card { border: 1px solid rgba(217,183,121,.45); background: var(--ff-surface); padding: clamp(18px, 3.4vw, 36px); box-shadow: 0 30px 70px rgba(0,0,0,.35); }
.sg-tl-h { font-family: 'Cormorant Garamond', serif; font-weight: 400; font-style: italic; font-size: 2rem; margin: 0 0 24px; color: var(--ff-yellow); }
.sg-tl { list-style: none; margin: 0; padding: 0 0 0 30px; display: grid; gap: 34px; position: relative; }
.sg-tl::before { content: ""; position: absolute; left: 21px; top: 8px; bottom: 8px; width: 1px; background: rgba(217,183,121,.25); }
.sg-tl-line { position: absolute; left: 21px; top: 8px; bottom: 8px; width: 1px; background: var(--ff-yellow); transform-origin: top; }
.sg-tl li { display: flex; gap: 20px; align-items: flex-start; position: relative; }
.sg-tl-ic { width: 44px; height: 44px; flex: none; margin-left: -30px; border-radius: 50%; display: grid; place-items: center; background: var(--ff-bg); border: 1px solid var(--ff-yellow); color: var(--ff-yellow); position: relative; z-index: 2; }
.sg-tl b { display: block; font-family: 'Cormorant Garamond', serif; font-size: 1.5rem; font-weight: 500; }
.sg-tl small { color: var(--ff-muted); font-size: .94rem; }
@media (prefers-reduced-motion: reduce) { .sg-marq-t, .sg-ring > svg { animation: none; } }
`;

const SG_SKIN: FFSkin = {
  fonts: FONTS,
  head: "'Cormorant Garamond'",
  cls: "sg",
  css: SG_CSS,
  palette,
  pagePhoto: (src) => PAGE_PHOTO[src.split("/").pop() ?? ""] ?? P.salle,
  logo: (n) => <Wine size={n} strokeWidth={1.5} />,
  home: (c) => <SgHome {...c} />,
  story: (c) => <SgStory {...c} />,
  intro: (name) => <SgIntro name={name} />,
  resa: (c) => <SgResa {...c} />,
  wall: (gallery, restaurant) =>
    [
      ...gallery.slice(0, 9).map((g, k) => ({ src: g.image_url as string | null, alt: `Photo ${k + 1} de ${restaurant.name}`, fallback: undefined as string | undefined })),
      ...[P.salle, P.table, P.salon, P.vin, P.salle2, P.convive, P.chef, P.risotto, P.dessert].map((f, k) => ({ src: null as string | null, alt: `Ambiance ${k + 1}`, fallback: f as string | undefined })),
    ].slice(0, 9),
  searchHint: "Rechercher un plat, un vin, un dessert…",
  menuSub: (n) => `${n} ${n > 1 ? "plats et boissons" : "plat"}, préparés avec passion.`,
};

export function TplMotionSignature(props: TemplateProps) {
  return (
    <SmoothScroll>
      <FastfoodShell {...props} skin={SG_SKIN} />
    </SmoothScroll>
  );
}
