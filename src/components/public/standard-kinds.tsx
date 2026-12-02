import type { ReactNode } from "react";
import { toast } from "sonner";
import { Crown, Flame, Maximize2, Plus, Search, Star, X, Wine, Utensils, Sparkles, ChevronRight } from "lucide-react";
import { StorageImage } from "@/components/StorageImage";
import { Reveal } from "@/components/landing/Reveal";
import type { PublicGalleryImage, PublicMenuItem } from "./shared";
import { fmtPrice } from "./shared";

/**
 * Standard : quatre templates à structure propre (hero, carte, galerie, bandeau, fond).
 * Le moteur (panier, réservation, avis, modales) reste dans premium-templates.tsx.
 */

export type Kind = "royal" | "nuit" | "feu" | "luxe";

export type KCfg = { kind: Kind; background: string; subtitle: string; capsule: string; label: string };

export type KCtx = {
  cfg: KCfg;
  name: string;
  cuisine: string | null;
  city: string;
  description: string | null;
  rating: number;
  count: number;
  waHref: string | null;
  href: (v: string) => string;
  heroDish?: PublicMenuItem;
  signatures: PublicMenuItem[];
  available: PublicMenuItem[];
  filtered: PublicMenuItem[];
  categories: string[];
  category: string;
  setCategory: (c: string) => void;
  query: string;
  setQuery: (q: string) => void;
  open: (d: PublicMenuItem) => void;
  add: ((id: string) => void) | null;
  gallery: PublicGalleryImage[];
  lightbox: (i: number) => void;
};

function Pic({ src, alt, fallback, className }: { src?: string | null; alt: string; fallback: string; className?: string }) {
  const p = src || fallback;
  if (p.startsWith("/") || p.startsWith("http")) return <img loading="lazy" decoding="async" src={p} alt={alt} className={className} />;
  return <StorageImage path={p} alt={alt} className={className} />;
}

function addTo(c: KCtx, d: PublicMenuItem) {
  return (e: React.MouseEvent) => {
    e.stopPropagation();
    c.add?.(d.id);
    toast.success(`${d.name} ajouté au panier !`);
  };
}

/* ---------------- Fond ---------------- */

export function KindBackdrop({ kind, bg }: { kind: Kind; bg: string }) {
  return (
    <div className={`premium-bg kb kb-${kind}`} aria-hidden>
      {(kind === "royal" || kind === "feu") && <img src={bg} alt="" />}
      <span />
      {kind === "feu" && <i className="kb-fire" />}
      {kind === "royal" && <i className="kb-frame" />}
    </div>
  );
}

/* ---------------- Recherche + onglets (réutilisés avec styles par kind) ---------------- */

function Filters({ c }: { c: KCtx }) {
  return (
    <>
      <div className="kx-search">
        <Search size={16} />
        <input value={c.query} onChange={(e) => c.setQuery(e.target.value)} placeholder="Rechercher un plat, une boisson..." />
        {c.query && (
          <button onClick={() => c.setQuery("")} aria-label="Effacer">
            <X size={14} />
          </button>
        )}
      </div>
      <div className="kx-tabs">
        {c.categories.map((cat) => (
          <button key={cat} className={cat === c.category ? "on" : ""} onClick={() => c.setCategory(cat)}>
            {cat}
          </button>
        ))}
      </div>
    </>
  );
}

/* ---------------- HERO ---------------- */

function Ctas({ c, alt }: { c: KCtx; alt?: ReactNode }) {
  return (
    <div className="kx-ctas">
      <a href={c.href("reservation")} className="kx-btn">
        Réserver une table
      </a>
      <a href={c.href("menu")} className="kx-btn kx-btn-line">
        Voir la carte
      </a>
      {c.waHref && (
        <a href={c.waHref} target="_blank" rel="noopener noreferrer" className="kx-btn kx-btn-line">
          WhatsApp
        </a>
      )}
      {alt}
    </div>
  );
}

function HeroRoyal({ c }: { c: KCtx }) {
  const arches = c.signatures.slice(0, 3);
  return (
    <section id="accueil" className="kr-hero">
      <Reveal as="div" className="kr-hero-in">
        <Crown className="kr-crown" size={34} />
        <p className="kx-kicker">{c.cuisine ?? c.cfg.capsule}</p>
        <h1>{c.name}</h1>
        <div className="kr-orn" aria-hidden>
          <i />
          <b />
          <i />
        </div>
        <p className="kx-lead">{c.description ?? c.cfg.subtitle}</p>
        <Ctas c={c} />
      </Reveal>
      {arches.length > 0 && (
        <div className="kr-arches">
          {arches.map((d, i) => (
            <button key={d.id} className={`kr-arch kr-arch-${i}`} onClick={() => c.open(d)}>
              <span className="kr-arch-ph">
                <Pic src={d.image_url} alt={d.name} fallback={c.gallery[i]?.image_url ?? c.cfg.background} />
              </span>
              <small>{d.category}</small>
              <strong>{d.name}</strong>
              <em>{fmtPrice(d.price)}</em>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

function HeroNuit({ c }: { c: KCtx }) {
  const d = c.heroDish;
  return (
    <section id="accueil" className="kn-hero">
      <span className="kn-vert" aria-hidden>
        {c.cfg.label}
      </span>
      <Reveal as="div" className="kn-hero-t">
        <p className="kx-kicker">{c.cuisine ?? c.cfg.capsule}</p>
        <h1>{c.name}</h1>
        <p className="kx-lead">{c.description ?? c.cfg.subtitle}</p>
        <Ctas c={c} />
        <ul className="kn-facts">
          <li>
            <b>{String(c.available.length).padStart(2, "0")}</b>
            <span>plats à la carte</span>
          </li>
          <li>
            <b>{c.rating ? c.rating.toFixed(1) : "5.0"}</b>
            <span>note des convives</span>
          </li>
          <li>
            <b>{c.count}</b>
            <span>avis publiés</span>
          </li>
        </ul>
      </Reveal>
      <div className="kn-hero-ph">
        <span className="kn-hero-line" aria-hidden />
        <button onClick={() => d && c.open(d)} aria-label={d ? `Voir ${d.name}` : undefined}>
          <Pic src={d?.image_url} alt={d?.name ?? c.name} fallback={c.cfg.background} />
        </button>
        {d && (
          <p className="kn-cap">
            <small>Le plat de la maison</small>
            <strong>{d.name}</strong>
            <em>{fmtPrice(d.price)}</em>
          </p>
        )}
      </div>
    </section>
  );
}

function HeroFeu({ c }: { c: KCtx }) {
  const d = c.heroDish;
  const words = c.name.split(" ");
  return (
    <section id="accueil" className="kf-hero">
      <div className="kf-hero-t">
        <p className="kf-tag">
          <Flame size={14} /> {c.cuisine ?? c.cfg.capsule}
        </p>
        <h1>
          {words.map((w, i) => (
            <span key={i}>{w}</span>
          ))}
        </h1>
        <p className="kx-lead">{c.description ?? c.cfg.subtitle}</p>
        <Ctas c={c} />
      </div>
      <div className="kf-hero-art">
        <span className="kf-glow" aria-hidden />
        <button className="kf-plate" onClick={() => d && c.open(d)} aria-label={d ? `Voir ${d.name}` : undefined}>
          <Pic src={d?.image_url} alt={d?.name ?? c.name} fallback={c.cfg.background} />
        </button>
        <span className="kf-stamp" aria-hidden>
          <svg viewBox="0 0 120 120">
            <defs>
              <path id="kf-c" d="M60,60 m-44,0 a44,44 0 1,1 88,0 a44,44 0 1,1 -88,0" />
            </defs>
            <text>
              <textPath href="#kf-c">AU FEU DE BOIS · AU FEU DE BOIS · AU FEU DE BOIS ·</textPath>
            </text>
          </svg>
          <Flame size={22} />
        </span>
        {d && (
          <p className="kf-price">
            <small>{d.name}</small>
            <b>{fmtPrice(d.price)}</b>
          </p>
        )}
      </div>
    </section>
  );
}

function HeroLuxe({ c }: { c: KCtx }) {
  const d = c.heroDish;
  const list = c.signatures.slice(0, 4);
  return (
    <section id="accueil" className="kl-hero">
      <div className="kl-hero-ph">
        <Pic src={d?.image_url} alt={d?.name ?? c.name} fallback={c.cfg.background} />
        <span className="kl-seal" aria-hidden>
          <Sparkles size={18} />
          <b>Maison</b>
          <small>Signature</small>
        </span>
      </div>
      <Reveal as="div" className="kl-hero-t">
        <p className="kx-kicker">{c.cuisine ?? c.cfg.capsule}</p>
        <h1>{c.name}</h1>
        <p className="kx-lead">{c.description ?? c.cfg.subtitle}</p>
        {list.length > 0 && (
          <div className="kl-reco">
            <h3>Recommandations du Chef</h3>
            <ul>
              {list.map((x) => (
                <li key={x.id}>
                  <button onClick={() => c.open(x)}>
                    <span>{x.name}</span>
                    <i aria-hidden />
                    <b>{fmtPrice(x.price)}</b>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        <Ctas c={c} />
      </Reveal>
    </section>
  );
}

export function KindHero({ c }: { c: KCtx }) {
  if (c.cfg.kind === "royal") return <HeroRoyal c={c} />;
  if (c.cfg.kind === "nuit") return <HeroNuit c={c} />;
  if (c.cfg.kind === "feu") return <HeroFeu c={c} />;
  return <HeroLuxe c={c} />;
}

/* ---------------- BANDEAU ---------------- */

const STRIPS: Record<Kind, { t: string; d: string }[]> = {
  royal: [
    { t: "Salons privés", d: "Réceptions et anniversaires" },
    { t: "Grands crus", d: "Une cave choisie" },
    { t: "Haute gastronomie", d: "Menus d'exception" },
  ],
  nuit: [
    { t: "Carte courte", d: "Peu de plats, bien faits" },
    { t: "Accords mets et vins", d: "Conseillés par la salle" },
    { t: "Service à l'assiette", d: "Du premier au dernier verre" },
  ],
  feu: [
    { t: "Feu de bois", d: "Cuisson vive à la braise" },
    { t: "Piment fumé", d: "Sauces maison, plus ou moins fortes" },
    { t: "Sur place ou emporter", d: "Commande directe" },
    { t: "Du frais chaque jour", d: "Viande et poisson du marché" },
  ],
  luxe: [
    { t: "Table d'honneur", d: "Service sur mesure" },
    { t: "QR code à table", d: "La carte sur le téléphone" },
    { t: "Chef à l'écoute", d: "Menus sur demande" },
  ],
};

export function KindStrip({ kind }: { kind: Kind }) {
  return (
    <section className={`kx-strip kx-strip-${kind}`} aria-label="Points forts">
      {STRIPS[kind].map((s, i) => (
        <article key={s.t}>
          {kind === "nuit" ? <span className="kx-n">{String(i + 1).padStart(2, "0")}</span> : kind === "feu" ? <Flame size={20} /> : kind === "royal" ? <Wine size={20} /> : <Star size={20} />}
          <strong>{s.t}</strong>
          <span>{s.d}</span>
        </article>
      ))}
    </section>
  );
}

/* ---------------- CARTE ---------------- */

function groupBy(list: PublicMenuItem[]) {
  const m = new Map<string, PublicMenuItem[]>();
  list.forEach((d) => m.set(d.category, [...(m.get(d.category) ?? []), d]));
  return Array.from(m.entries());
}

function MenuRoyal({ c }: { c: KCtx }) {
  const groups = groupBy(c.filtered);
  return (
    <div className="kr-menu">
      <Filters c={c} />
      {groups.map(([cat, items]) => (
        <div key={cat} className="kr-cat">
          <h3>
            <i /> {cat} <i />
          </h3>
          <ul>
            {items.map((d) => (
              <li key={d.id}>
                <button className="kr-row" onClick={() => c.open(d)}>
                  <span className="kr-n">{d.name}</span>
                  <span className="kr-dots" aria-hidden />
                  <span className="kr-p">{fmtPrice(d.price)}</span>
                  {d.description && <em>{d.description}</em>}
                </button>
                {c.add && (
                  <button className="kr-add" onClick={addTo(c, d)} aria-label={`Ajouter ${d.name}`}>
                    <Plus size={14} />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function MenuNuit({ c }: { c: KCtx }) {
  let n = 0;
  return (
    <div className="kn-menu">
      <aside className="kn-side">
        <Filters c={c} />
      </aside>
      <ol className="kn-list">
        {c.filtered.map((d) => {
          n += 1;
          return (
            <li key={d.id}>
              <button className="kn-row" onClick={() => c.open(d)}>
                <span className="kn-no">{String(n).padStart(2, "0")}</span>
                <span className="kn-body">
                  <small>{d.category}</small>
                  <strong>{d.name}</strong>
                  {d.description && <em>{d.description}</em>}
                </span>
                <span className="kn-ph">
                  <Pic src={d.image_url} alt={d.name} fallback={c.cfg.background} />
                </span>
                <b>{fmtPrice(d.price)}</b>
              </button>
              {c.add && (
                <button className="kn-add" onClick={addTo(c, d)}>
                  Ajouter
                </button>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function MenuFeu({ c }: { c: KCtx }) {
  return (
    <div className="kf-menu">
      <Filters c={c} />
      <div className="kf-grid">
        {c.filtered.map((d) => (
          <article key={d.id} className="kf-card" onClick={() => c.open(d)}>
            <div className="kf-card-ph">
              <Pic src={d.image_url} alt={d.name} fallback={c.cfg.background} />
              <b className="kf-badge">{fmtPrice(d.price)}</b>
            </div>
            <div className="kf-card-b">
              <small>{d.category}</small>
              <h3>{d.name}</h3>
              {d.description && <p>{d.description}</p>}
              {c.add && (
                <button onClick={addTo(c, d)}>
                  <Flame size={14} /> Commander
                </button>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

function MenuLuxe({ c }: { c: KCtx }) {
  const [first, ...rest] = c.filtered;
  return (
    <div className="kl-menu">
      <Filters c={c} />
      {first && (
        <article className="kl-feat" onClick={() => c.open(first)}>
          <div className="kl-feat-ph">
            <Pic src={first.image_url} alt={first.name} fallback={c.cfg.background} />
          </div>
          <div className="kl-feat-t">
            <small>À la une · {first.category}</small>
            <h3>{first.name}</h3>
            {first.description && <p>{first.description}</p>}
            <div>
              <b>{fmtPrice(first.price)}</b>
              {c.add && (
                <button onClick={addTo(c, first)}>
                  Ajouter <ChevronRight size={14} />
                </button>
              )}
            </div>
          </div>
        </article>
      )}
      <div className="kl-list">
        {rest.map((d) => (
          <article key={d.id} className="kl-item" onClick={() => c.open(d)}>
            <span className="kl-item-ph">
              <Pic src={d.image_url} alt={d.name} fallback={c.cfg.background} />
            </span>
            <span className="kl-item-t">
              <small>{d.category}</small>
              <strong>{d.name}</strong>
              {d.description && <em>{d.description}</em>}
            </span>
            <span className="kl-item-p">
              <b>{fmtPrice(d.price)}</b>
              {c.add && (
                <button onClick={addTo(c, d)} aria-label={`Ajouter ${d.name}`}>
                  <Plus size={14} />
                </button>
              )}
            </span>
          </article>
        ))}
      </div>
    </div>
  );
}

export function KindMenu({ c }: { c: KCtx }) {
  if (c.cfg.kind === "royal") return <MenuRoyal c={c} />;
  if (c.cfg.kind === "nuit") return <MenuNuit c={c} />;
  if (c.cfg.kind === "feu") return <MenuFeu c={c} />;
  return <MenuLuxe c={c} />;
}

/* ---------------- GALERIE ---------------- */

export function KindGallery({ c, max }: { c: KCtx; max: number }) {
  const list = c.gallery.length ? c.gallery.slice(0, max) : [{ id: "bg", image_url: c.cfg.background, caption: c.name } as PublicGalleryImage];
  return (
    <div className={`kx-gal kx-gal-${c.cfg.kind}`}>
      {list.map((p, i) => (
        <figure key={p.id ?? i} onClick={() => c.lightbox(i)}>
          <Pic src={p.image_url} alt={p.caption ?? c.name} fallback={c.cfg.background} />
          <span className="kx-gal-ov">
            <Maximize2 size={20} />
          </span>
          {p.caption && <figcaption>{p.caption}</figcaption>}
        </figure>
      ))}
    </div>
  );
}

/* ---------------- Textes par kind ---------------- */

export const KIND_COPY: Record<
  Kind,
  { menuEyebrow: string; menuTitle: string; galEyebrow: string; galTitle: string; resaTitle: string; resaBtn: string; avisTitle: string; icon: typeof Utensils }
> = {
  royal: { menuEyebrow: "La Carte Royale", menuTitle: "Entrées, plats et desserts de la maison", galEyebrow: "Le Palais en images", galTitle: "Salons, tables dressées et grands moments", resaTitle: "Réservez votre salon ou votre table", resaBtn: "Réserver au Palais", avisTitle: "Le livre d'or du Palais", icon: Crown },
  nuit: { menuEyebrow: "Menu de la soirée", menuTitle: "Une carte courte, pensée pour le soir", galEyebrow: "Instants", galTitle: "La lumière, la table, l'assiette", resaTitle: "Une table pour ce soir ?", resaBtn: "Réserver pour ce soir", avisTitle: "Ils ont dîné chez nous", icon: Wine },
  feu: { menuEyebrow: "Direct du feu", menuTitle: "Grillades, braises et piments", galEyebrow: "Dans la fumée", galTitle: "Le feu, la viande, la bande", resaTitle: "Ta table près du feu", resaBtn: "Réserver ma table", avisTitle: "Ils reviennent pour la braise", icon: Flame },
  luxe: { menuEyebrow: "Carte de la Maison", menuTitle: "Sélection du Chef, plat après plat", galEyebrow: "Dans la Maison", galTitle: "Une grande table, un grand service", resaTitle: "Réservez votre table d'honneur", resaBtn: "Réserver ma table", avisTitle: "Paroles de convives", icon: Star },
};

/* ---------------- CSS ---------------- */

export const KIND_CSS = `
.kx-kicker{color:var(--pr-accent);font-size:11px;font-weight:900;text-transform:uppercase;letter-spacing:.34em;margin:0 0 16px}
.kx-lead{color:var(--pr-muted);font-size:clamp(15px,1.7vw,19px);line-height:1.7;max-width:560px;margin:20px 0 0}
.kx-ctas{display:flex;flex-wrap:wrap;gap:12px;margin-top:28px}
.kx-btn{background:var(--pr-accent);color:var(--pr-ink);padding:13px 26px;font-weight:900;font-size:12px;letter-spacing:.14em;text-transform:uppercase;text-decoration:none;border:1px solid var(--pr-accent);transition:transform .18s,box-shadow .25s}
.kx-btn:hover{transform:translateY(-2px);box-shadow:0 10px 30px color-mix(in oklab,var(--pr-accent) 45%,transparent)}
.kx-btn-line{background:transparent;color:var(--pr-text);border-color:var(--pr-border)}
.kx-btn-line:hover{border-color:var(--pr-accent);box-shadow:none}
.kx-search{display:flex;align-items:center;gap:10px;border:1px solid var(--pr-border);background:var(--pr-surface);padding:0 14px;max-width:520px;margin-bottom:18px;color:var(--pr-muted)}
.kx-search input{flex:1;background:none;border:0;outline:0;color:var(--pr-text);padding:13px 0;font-size:14px}
.kx-search button{background:none;border:0;color:var(--pr-muted);cursor:pointer}
.kx-tabs{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:34px}
.kx-tabs button{background:transparent;color:var(--pr-muted);border:1px solid var(--pr-border);padding:9px 16px;font-size:12px;font-weight:800;cursor:pointer;transition:all .2s}
.kx-tabs button:hover{color:var(--pr-text);border-color:var(--pr-accent)}
.kx-tabs button.on{background:var(--pr-accent);color:var(--pr-ink);border-color:var(--pr-accent)}

/* bandeau */
.kx-strip{display:grid;border-block:1px solid var(--pr-border);background:color-mix(in oklab,var(--pr-bg) 90%,transparent)}
.kx-strip article{display:grid;gap:6px;padding:26px clamp(16px,3vw,40px);color:var(--pr-accent)}
.kx-strip strong{color:var(--pr-text);font-size:15px}
.kx-strip span{color:var(--pr-muted);font-size:12.5px;line-height:1.5}
.kx-strip-royal,.kx-strip-luxe{grid-template-columns:repeat(3,1fr)}
.kx-strip-royal article{text-align:center;justify-items:center;border-right:1px solid var(--pr-border)}
.kx-strip-royal article:last-child{border-right:0}
.kx-strip-nuit{grid-template-columns:repeat(3,1fr);border-inline:0}
.kx-strip-nuit .kx-n{font-family:var(--pr-serif);font-size:34px;color:var(--pr-accent);font-style:italic;line-height:1}
.kx-strip-feu{grid-template-columns:repeat(4,1fr);background:var(--pr-accent);border:0}
.kx-strip-feu article{color:var(--pr-ink);border-right:2px solid rgba(0,0,0,.25)}
.kx-strip-feu article:last-child{border-right:0}
.kx-strip-feu strong,.kx-strip-feu span{color:var(--pr-ink)}
.kx-strip-feu strong{text-transform:uppercase;letter-spacing:.06em}
.kx-strip-luxe article{margin:18px;border:1px solid var(--pr-border);background:var(--pr-surface)}

/* fonds */
.kb span{position:absolute;inset:0}
.kb-royal span{background:radial-gradient(ellipse at 50% 0%,rgba(0,0,0,.35),rgba(0,0,0,.88) 70%),linear-gradient(180deg,rgba(10,6,12,.55),rgba(10,6,12,.92))}
.kb-royal .kb-frame{position:absolute;inset:14px;border:1px solid var(--pr-border);pointer-events:none;box-shadow:inset 0 0 0 5px transparent,inset 0 0 0 6px color-mix(in oklab,var(--pr-accent) 18%,transparent)}
.kb-nuit{background:var(--pr-bg)}
.kb-nuit span{background:radial-gradient(ellipse 60% 55% at 78% 8%,color-mix(in oklab,var(--pr-accent) 22%,transparent),transparent 70%),radial-gradient(ellipse 50% 40% at 8% 90%,color-mix(in oklab,var(--pr-accent2) 70%,transparent),transparent 70%)}
.kb-feu img{filter:saturate(1.2) contrast(1.2) brightness(.7)}
.kb-feu span{background:linear-gradient(180deg,rgba(8,6,4,.78),rgba(8,6,4,.9))}
.kb-fire{position:absolute;left:0;right:0;bottom:0;height:42vh;background:radial-gradient(ellipse 70% 100% at 50% 110%,color-mix(in oklab,var(--pr-accent) 55%,transparent),transparent 70%),radial-gradient(ellipse 40% 80% at 15% 110%,color-mix(in oklab,var(--pr-accent2) 70%,transparent),transparent 70%);animation:kf-flick 3.2s ease-in-out infinite alternate;pointer-events:none}
@keyframes kf-flick{0%{opacity:.7;transform:scaleY(.95)}100%{opacity:1;transform:scaleY(1.06)}}
.kb-luxe{background:linear-gradient(135deg,#050b08,var(--pr-bg) 50%,#06100b)}
.kb-luxe span{background:repeating-linear-gradient(115deg,transparent 0 46px,color-mix(in oklab,var(--pr-accent) 5%,transparent) 46px 47px),radial-gradient(ellipse 60% 50% at 20% 10%,color-mix(in oklab,var(--pr-accent2) 55%,transparent),transparent 70%)}

/* ===== ROYAL ===== */
.kr-hero{padding:clamp(60px,8vw,110px) clamp(18px,5vw,72px) 60px;text-align:center}
.kr-hero-in{display:grid;justify-items:center;max-width:900px;margin:0 auto}
.kr-crown{color:var(--pr-accent);margin-bottom:14px}
.kr-hero h1{font-family:var(--pr-serif);font-weight:600;font-size:clamp(46px,9vw,112px);line-height:.95;margin:0;text-wrap:balance;letter-spacing:.02em}
.kr-hero .kx-lead{margin-inline:auto}
.kr-hero .kx-ctas{justify-content:center}
.kr-hero .kx-btn{border-radius:0}
.kr-orn{display:flex;align-items:center;gap:14px;margin:22px 0 4px;width:min(360px,70%)}
.kr-orn i{flex:1;height:1px;background:linear-gradient(90deg,transparent,var(--pr-accent))}
.kr-orn i:last-child{background:linear-gradient(270deg,transparent,var(--pr-accent))}
.kr-orn b{width:9px;height:9px;background:var(--pr-accent);transform:rotate(45deg)}
.kr-arches{display:grid;grid-template-columns:repeat(3,minmax(0,260px));justify-content:center;gap:clamp(14px,3vw,44px);margin-top:64px}
.kr-arch{background:none;border:0;color:inherit;cursor:pointer;display:grid;gap:4px;justify-items:center;text-align:center;font:inherit}
.kr-arch-1{margin-top:-28px}
.kr-arch-ph{display:block;width:100%;aspect-ratio:3/4;border-radius:999px 999px 6px 6px;overflow:hidden;border:1px solid var(--pr-accent);padding:7px;background:var(--pr-surface);margin-bottom:12px}
.kr-arch-ph img,.kr-arch-ph picture{width:100%;height:100%;object-fit:cover;border-radius:999px 999px 2px 2px;transition:transform .7s}
.kr-arch:hover .kr-arch-ph img{transform:scale(1.07)}
.kr-arch small{color:var(--pr-accent);font-size:10px;letter-spacing:.26em;text-transform:uppercase;font-weight:800}
.kr-arch strong{font-family:var(--pr-serif);font-size:22px;font-weight:600}
.kr-arch em{font-style:normal;color:var(--pr-muted);font-size:13px}
.kr-menu .kx-search{margin-inline:auto}
.kr-menu .kx-tabs{justify-content:center}
.kr-menu .kx-tabs button,.kr-menu .kx-search{border-radius:0}
.kr-cat{margin:0 auto 44px;max-width:860px}
.kr-cat h3{display:flex;align-items:center;gap:16px;justify-content:center;font-family:var(--pr-serif);font-size:clamp(24px,3vw,34px);color:var(--pr-accent);font-weight:600;margin:0 0 22px;letter-spacing:.06em;text-transform:uppercase}
.kr-cat h3 i{flex:1;height:1px;background:linear-gradient(90deg,transparent,var(--pr-border))}
.kr-cat h3 i:last-child{background:linear-gradient(270deg,transparent,var(--pr-border))}
.kr-cat ul{list-style:none;margin:0;padding:0;display:grid;gap:4px}
.kr-cat li{position:relative}
.kr-row{display:grid;grid-template-columns:auto 1fr auto;align-items:baseline;gap:10px;width:100%;background:none;border:0;color:inherit;text-align:left;cursor:pointer;padding:12px 44px 12px 0;font:inherit}
.kr-n{font-family:var(--pr-serif);font-size:21px;font-weight:600}
.kr-dots{border-bottom:2px dotted var(--pr-border);transform:translateY(-4px)}
.kr-p{color:var(--pr-accent);font-weight:800}
.kr-row em{grid-column:1/-1;color:var(--pr-muted);font-size:13.5px;line-height:1.5;margin-top:-4px}
.kr-row:hover .kr-n{color:var(--pr-accent)}
.kr-add{position:absolute;right:0;top:14px;width:30px;height:30px;display:grid;place-items:center;border:1px solid var(--pr-border);background:transparent;color:var(--pr-accent);cursor:pointer;transition:all .2s}
.kr-add:hover{background:var(--pr-accent);color:var(--pr-ink)}
.kx-gal-royal{display:grid;grid-template-columns:repeat(3,1fr);gap:22px}
.kx-gal-royal figure{margin:0;position:relative;aspect-ratio:1;padding:9px;border:1px solid var(--pr-accent);background:var(--pr-surface);cursor:pointer;overflow:hidden}
.kx-gal-royal img{width:100%;height:100%;object-fit:cover;transition:transform .8s}
.kx-gal-royal figure:hover img{transform:scale(1.06)}

/* ===== NUIT ===== */
.kn-hero{position:relative;display:grid;grid-template-columns:minmax(0,1.05fr) minmax(280px,.8fr);gap:clamp(30px,6vw,90px);align-items:center;min-height:calc(100vh - 74px);padding:clamp(50px,7vw,100px) clamp(18px,6vw,96px) 50px 96px}
.kn-vert{position:absolute;left:28px;top:50%;writing-mode:vertical-rl;transform:rotate(180deg) translateY(50%);color:var(--pr-muted);font-size:10px;letter-spacing:.5em;text-transform:uppercase;white-space:nowrap}
.kn-hero h1{font-family:var(--pr-serif);font-style:italic;font-weight:500;font-size:clamp(46px,8vw,104px);line-height:.98;margin:0;text-wrap:balance}
.kn-hero .kx-btn{border-radius:2px;padding:13px 24px}
.kn-facts{display:flex;gap:clamp(20px,4vw,48px);list-style:none;padding:26px 0 0;margin:38px 0 0;border-top:1px solid var(--pr-border)}
.kn-facts b{display:block;font-family:var(--pr-serif);font-size:34px;font-weight:500;color:var(--pr-accent);line-height:1}
.kn-facts span{display:block;margin-top:6px;color:var(--pr-muted);font-size:11px;letter-spacing:.14em;text-transform:uppercase}
.kn-hero-ph{position:relative;padding:0 0 0 22px}
.kn-hero-line{position:absolute;left:0;top:34px;bottom:-22px;right:34px;border:1px solid var(--pr-accent);opacity:.6}
.kn-hero-ph button{position:relative;display:block;width:100%;aspect-ratio:3/4;background:var(--pr-surface);border:0;padding:0;cursor:pointer;overflow:hidden;margin-left:22px;box-shadow:0 40px 80px rgba(0,0,0,.6)}
.kn-hero-ph img{width:100%;height:100%;object-fit:cover;filter:saturate(.95) contrast(1.05)}
.kn-cap{position:absolute;left:0;bottom:-10px;margin:0;background:var(--pr-bg);border:1px solid var(--pr-border);padding:12px 18px;display:grid;gap:2px;max-width:70%;z-index:2}
.kn-cap small{font-size:9.5px;letter-spacing:.24em;text-transform:uppercase;color:var(--pr-accent)}
.kn-cap strong{font-family:var(--pr-serif);font-size:19px;font-weight:500}
.kn-cap em{font-style:normal;color:var(--pr-muted);font-size:12px}
.kn-menu{display:grid;grid-template-columns:240px 1fr;gap:clamp(24px,5vw,70px);align-items:start}
.kn-side{position:sticky;top:96px}
.kn-side .kx-tabs{flex-direction:column;gap:0;margin:0}
.kn-side .kx-tabs button{text-align:left;border:0;border-left:1px solid var(--pr-border);padding:11px 16px;font-size:13px;letter-spacing:.06em}
.kn-side .kx-tabs button.on{background:transparent;color:var(--pr-accent);border-left:2px solid var(--pr-accent)}
.kn-side .kx-search{border-radius:0;background:transparent;border-width:0 0 1px}
.kn-list{list-style:none;margin:0;padding:0;counter-reset:n}
.kn-list li{position:relative;border-bottom:1px solid var(--pr-border)}
.kn-row{display:grid;grid-template-columns:50px 1fr 84px auto;gap:18px;align-items:center;width:100%;background:none;border:0;color:inherit;text-align:left;cursor:pointer;padding:22px 0;font:inherit;transition:padding-left .3s}
.kn-row:hover{padding-left:12px}
.kn-no{font-family:var(--pr-serif);font-style:italic;font-size:26px;color:var(--pr-accent);opacity:.8}
.kn-body{display:grid;gap:3px;min-width:0}
.kn-body small{font-size:10px;letter-spacing:.24em;text-transform:uppercase;color:var(--pr-muted)}
.kn-body strong{font-family:var(--pr-serif);font-size:clamp(20px,2.3vw,27px);font-weight:500}
.kn-body em{font-style:normal;color:var(--pr-muted);font-size:13.5px;line-height:1.5}
.kn-ph{width:84px;height:84px;border-radius:999px;overflow:hidden;opacity:.9;transition:transform .4s}
.kn-row:hover .kn-ph{transform:scale(1.08)}
.kn-ph img{width:100%;height:100%;object-fit:cover}
.kn-row b{font-family:var(--pr-serif);font-size:22px;font-weight:500;color:var(--pr-accent);min-width:90px;text-align:right}
.kn-add{position:absolute;right:0;bottom:6px;background:none;border:0;color:var(--pr-muted);font-size:11px;letter-spacing:.18em;text-transform:uppercase;cursor:pointer;padding:4px 0}
.kn-add:hover{color:var(--pr-accent)}
.kx-gal-nuit{column-count:3;column-gap:16px}
.kx-gal-nuit figure{margin:0 0 16px;break-inside:avoid;position:relative;cursor:pointer;overflow:hidden}
.kx-gal-nuit img{width:100%;height:auto;display:block;transition:transform .8s,filter .5s;filter:grayscale(.35)}
.kx-gal-nuit figure:hover img{transform:scale(1.04);filter:none}

/* ===== FEU ===== */
.kf-hero{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(300px,.9fr);align-items:center;gap:30px;min-height:calc(100vh - 74px);padding:clamp(50px,6vw,90px) clamp(18px,5vw,72px) 80px}
.kf-tag{display:inline-flex;align-items:center;gap:8px;background:var(--pr-accent);color:var(--pr-ink);font-weight:900;font-size:11px;letter-spacing:.2em;text-transform:uppercase;padding:7px 14px;margin:0 0 20px;transform:rotate(-2deg)}
.kf-hero h1{display:grid;font-family:var(--pr-serif);text-transform:uppercase;font-weight:400;font-size:clamp(58px,12.5vw,168px);line-height:.84;margin:0;letter-spacing:-.01em}
.kf-hero h1 span:nth-child(odd){color:var(--pr-text)}
.kf-hero h1 span:nth-child(even){color:var(--pr-accent);-webkit-text-stroke:0;text-shadow:0 0 40px color-mix(in oklab,var(--pr-accent) 55%,transparent)}
.kf-hero .kx-btn{border-radius:0;box-shadow:6px 6px 0 var(--pr-accent2)}
.kf-hero .kx-btn-line{box-shadow:none}
.kf-hero-art{position:relative;display:grid;place-items:center;aspect-ratio:1;max-width:520px;width:100%;justify-self:center}
.kf-glow{position:absolute;inset:-12%;background:radial-gradient(circle,color-mix(in oklab,var(--pr-accent) 50%,transparent),transparent 62%);animation:kf-flick 2.6s ease-in-out infinite alternate}
.kf-plate{position:relative;width:88%;aspect-ratio:1;border-radius:50%;overflow:hidden;border:6px solid var(--pr-accent);padding:0;background:var(--pr-surface);cursor:pointer;transform:rotate(-5deg);box-shadow:0 30px 70px rgba(0,0,0,.65);transition:transform .5s cubic-bezier(.16,1,.3,1)}
.kf-plate:hover{transform:rotate(2deg) scale(1.04)}
.kf-plate img{width:100%;height:100%;object-fit:cover}
.kf-stamp{position:absolute;top:2%;right:2%;width:112px;height:112px;border-radius:50%;background:var(--pr-accent2);color:var(--pr-text);display:grid;place-items:center;animation:kf-spin 18s linear infinite}
.kf-stamp svg{position:absolute;inset:0}
.kf-stamp text{font-size:10.5px;font-weight:800;letter-spacing:.12em;fill:var(--pr-text)}
.kf-stamp>svg+svg{animation:none}
@keyframes kf-spin{to{transform:rotate(360deg)}}
.kf-price{position:absolute;left:0;bottom:4%;margin:0;background:var(--pr-bg);border:2px solid var(--pr-accent);padding:10px 16px;display:grid;gap:2px;transform:rotate(3deg);max-width:70%}
.kf-price small{font-size:11px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:var(--pr-muted)}
.kf-price b{font-family:var(--pr-serif);font-size:28px;color:var(--pr-accent);font-weight:400}
.kf-tabs{}
.kf-menu .kx-tabs button{border-radius:0;border-width:2px;text-transform:uppercase;letter-spacing:.08em}
.kf-menu .kx-search{border-radius:0;border-width:2px}
.kf-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:22px}
.kf-card{background:var(--pr-surface);border:2px solid var(--pr-border);cursor:pointer;display:grid;grid-template-rows:auto 1fr;transition:transform .3s,border-color .3s,box-shadow .3s}
.kf-card:hover{transform:translate(-4px,-4px);border-color:var(--pr-accent);box-shadow:8px 8px 0 var(--pr-accent)}
.kf-card-ph{position:relative;aspect-ratio:4/3;overflow:hidden}
.kf-card-ph img{width:100%;height:100%;object-fit:cover;transition:transform .7s}
.kf-card:hover img{transform:scale(1.08)}
.kf-badge{position:absolute;right:12px;bottom:12px;background:var(--pr-accent);color:var(--pr-ink);font-family:var(--pr-serif);font-size:20px;font-weight:400;padding:6px 14px;transform:rotate(-3deg)}
.kf-card-b{padding:18px;display:grid;gap:8px;align-content:start}
.kf-card-b small{font-size:10px;letter-spacing:.22em;text-transform:uppercase;color:var(--pr-accent);font-weight:900}
.kf-card-b h3{font-family:var(--pr-serif);font-weight:400;text-transform:uppercase;font-size:26px;line-height:1;margin:0}
.kf-card-b p{margin:0;color:var(--pr-muted);font-size:13.5px;line-height:1.55}
.kf-card-b button{margin-top:6px;display:inline-flex;align-items:center;justify-content:center;gap:8px;background:transparent;color:var(--pr-text);border:2px solid var(--pr-accent);padding:10px;font-weight:900;font-size:12px;letter-spacing:.14em;text-transform:uppercase;cursor:pointer;transition:all .2s}
.kf-card-b button:hover{background:var(--pr-accent);color:var(--pr-ink)}
.kx-gal-feu{display:grid;grid-template-columns:repeat(4,1fr);grid-auto-rows:170px;grid-auto-flow:dense;gap:10px}
.kx-gal-feu figure{margin:0;position:relative;overflow:hidden;cursor:pointer;border:2px solid transparent;transition:border-color .25s}
.kx-gal-feu figure:first-child{grid-column:span 2;grid-row:span 2}
.kx-gal-feu figure:hover{border-color:var(--pr-accent)}
.kx-gal-feu img{width:100%;height:100%;object-fit:cover;transition:transform .7s}
.kx-gal-feu figure:hover img{transform:scale(1.08)}

/* ===== LUXE ===== */
.kl-hero{display:grid;grid-template-columns:minmax(0,.95fr) minmax(0,1.05fr);gap:clamp(28px,5vw,80px);align-items:center;min-height:calc(100vh - 74px);padding:clamp(40px,6vw,80px) clamp(18px,5vw,72px)}
.kl-hero-ph{position:relative;aspect-ratio:4/5;max-height:76vh;border-radius:220px 220px 14px 14px;overflow:hidden;border:1px solid var(--pr-border);box-shadow:0 40px 90px rgba(0,0,0,.55)}
.kl-hero-ph img{width:100%;height:100%;object-fit:cover}
.kl-seal{position:absolute;right:18px;bottom:18px;width:104px;height:104px;border-radius:50%;background:var(--pr-bg);border:1px solid var(--pr-accent);display:grid;place-content:center;justify-items:center;color:var(--pr-accent);text-align:center}
.kl-seal b{font-family:var(--pr-serif);font-size:19px;font-weight:600;line-height:1;color:var(--pr-text)}
.kl-seal small{font-size:8.5px;letter-spacing:.24em;text-transform:uppercase}
.kl-hero h1{font-family:var(--pr-serif);font-weight:500;font-size:clamp(42px,6.4vw,84px);line-height:1;margin:0;text-wrap:balance;background:linear-gradient(115deg,var(--pr-text) 20%,var(--pr-accent) 50%,var(--pr-text) 80%);-webkit-background-clip:text;background-clip:text;color:transparent}
.kl-hero .kx-btn{border-radius:999px}
.kl-reco{margin-top:28px;border:1px solid var(--pr-border);background:var(--pr-surface);padding:20px 22px;max-width:520px}
.kl-reco h3{margin:0 0 10px;font-size:11px;letter-spacing:.3em;text-transform:uppercase;color:var(--pr-accent);font-weight:900}
.kl-reco ul{list-style:none;margin:0;padding:0}
.kl-reco button{display:flex;align-items:baseline;gap:10px;width:100%;background:none;border:0;color:inherit;font:inherit;cursor:pointer;padding:9px 0;text-align:left}
.kl-reco button span{font-family:var(--pr-serif);font-size:20px}
.kl-reco i{flex:1;border-bottom:1px solid var(--pr-border)}
.kl-reco b{color:var(--pr-accent);font-weight:800;font-size:14px}
.kl-reco button:hover span{color:var(--pr-accent)}
.kl-menu .kx-search{border-radius:999px}
.kl-menu .kx-tabs button{border-radius:999px}
.kl-feat{display:grid;grid-template-columns:1.1fr 1fr;border:1px solid var(--pr-border);background:var(--pr-surface);margin-bottom:26px;cursor:pointer;overflow:hidden;border-radius:14px}
.kl-feat-ph{min-height:320px;overflow:hidden}
.kl-feat-ph img{width:100%;height:100%;object-fit:cover;transition:transform .8s}
.kl-feat:hover img{transform:scale(1.05)}
.kl-feat-t{padding:clamp(22px,3.5vw,46px);display:grid;align-content:center;gap:12px}
.kl-feat-t small{font-size:10.5px;letter-spacing:.26em;text-transform:uppercase;color:var(--pr-accent);font-weight:800}
.kl-feat-t h3{font-family:var(--pr-serif);font-weight:500;font-size:clamp(28px,3.6vw,44px);line-height:1.05;margin:0}
.kl-feat-t p{margin:0;color:var(--pr-muted);line-height:1.65}
.kl-feat-t div{display:flex;align-items:center;gap:18px;margin-top:8px}
.kl-feat-t b{font-family:var(--pr-serif);font-size:28px;color:var(--pr-accent);font-weight:500}
.kl-feat-t button{display:inline-flex;align-items:center;gap:6px;background:var(--pr-accent);color:var(--pr-ink);border:0;border-radius:999px;padding:10px 20px;font-weight:900;font-size:12px;letter-spacing:.1em;text-transform:uppercase;cursor:pointer}
.kl-list{display:grid;grid-template-columns:repeat(2,1fr);gap:14px}
.kl-item{display:grid;grid-template-columns:96px 1fr auto;gap:16px;align-items:center;border:1px solid var(--pr-border);background:var(--pr-surface);padding:12px;border-radius:14px;cursor:pointer;transition:border-color .25s,transform .25s}
.kl-item:hover{border-color:var(--pr-accent);transform:translateY(-3px)}
.kl-item-ph{width:96px;height:96px;border-radius:10px;overflow:hidden}
.kl-item-ph img{width:100%;height:100%;object-fit:cover}
.kl-item-t{display:grid;gap:2px;min-width:0}
.kl-item-t small{font-size:9.5px;letter-spacing:.22em;text-transform:uppercase;color:var(--pr-accent)}
.kl-item-t strong{font-family:var(--pr-serif);font-size:20px;font-weight:600}
.kl-item-t em{font-style:normal;color:var(--pr-muted);font-size:12.5px;line-height:1.45;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.kl-item-p{display:grid;justify-items:end;gap:8px}
.kl-item-p b{color:var(--pr-accent);font-weight:800}
.kl-item-p button{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;border:1px solid var(--pr-accent);background:transparent;color:var(--pr-accent);cursor:pointer}
.kl-item-p button:hover{background:var(--pr-accent);color:var(--pr-ink)}
.kx-gal-luxe{display:flex;gap:16px;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:14px}
.kx-gal-luxe figure{flex:0 0 min(320px,72vw);aspect-ratio:4/5;margin:0;position:relative;scroll-snap-align:start;border-radius:160px 160px 12px 12px;overflow:hidden;cursor:pointer;border:1px solid var(--pr-border)}
.kx-gal-luxe img{width:100%;height:100%;object-fit:cover;transition:transform .8s}
.kx-gal-luxe figure:hover img{transform:scale(1.06)}

/* commun galerie */
.kx-gal figure figcaption{position:absolute;left:10px;right:10px;bottom:10px;font-size:12px;background:rgba(0,0,0,.6);backdrop-filter:blur(6px);padding:8px 12px;color:#fff}
.kx-gal-ov{position:absolute;inset:0;display:grid;place-items:center;background:rgba(0,0,0,.4);color:#fff;opacity:0;transition:opacity .3s;pointer-events:none}
.kx-gal figure:hover .kx-gal-ov{opacity:1}

@media(max-width:980px){
  .kr-arches{grid-template-columns:repeat(3,1fr)}
  .kn-hero{grid-template-columns:1fr;padding:64px 18px 40px 44px}
  .kn-vert{left:12px}
  .kn-hero-ph{max-width:420px}
  .kn-menu{grid-template-columns:1fr}
  .kn-side{position:static}
  .kn-side .kx-tabs{flex-direction:row;flex-wrap:wrap;gap:8px}
  .kn-side .kx-tabs button{border:1px solid var(--pr-border)}
  .kn-side .kx-tabs button.on{border:1px solid var(--pr-accent)}
  .kf-hero,.kl-hero{grid-template-columns:1fr;min-height:auto}
  .kl-hero-ph{max-height:none;max-width:460px}
  .kl-feat{grid-template-columns:1fr}
  .kl-list{grid-template-columns:1fr}
  .kx-strip-feu{grid-template-columns:repeat(2,1fr)}
  .kx-strip-feu article:nth-child(2){border-right:0}
  .kx-gal-royal{grid-template-columns:repeat(2,1fr)}
  .kx-gal-nuit{column-count:2}
  .kx-gal-feu{grid-template-columns:repeat(2,1fr)}
}
@media(max-width:620px){
  .kr-arches{gap:8px;margin-top:40px}
  .kr-arch strong{font-size:15px}
  .kr-arch-1{margin-top:0}
  .kr-row{padding-right:46px}
  .kr-n{font-size:18px}
  .kx-strip-royal,.kx-strip-nuit,.kx-strip-luxe{grid-template-columns:1fr}
  .kx-strip-royal article{border-right:0;border-bottom:1px solid var(--pr-border)}
  .kn-facts{gap:18px}
  .kn-row{grid-template-columns:34px 1fr auto;gap:12px}
  .kn-ph{display:none}
  .kn-no{font-size:20px}
  .kn-row b{min-width:0;font-size:18px}
  .kf-stamp{width:84px;height:84px}
  .kf-stamp text{font-size:9px}
  .kl-item{grid-template-columns:72px 1fr auto}
  .kl-item-ph{width:72px;height:72px}
  .kx-gal-royal{gap:10px}
  .kx-gal-feu{grid-auto-rows:120px}
}
@media(prefers-reduced-motion:reduce){.kb-fire,.kf-glow,.kf-stamp{animation:none}}
`;
