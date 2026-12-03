/**
 * Médias personnalisables des templates.
 * Chaque template a des « emplacements » (photo ou vidéo de démonstration livrée avec le site).
 * Le restaurateur peut remplacer n'importe lequel ; sans remplacement, l'image d'origine reste.
 * Stockage : restaurants.template_media = { "premium-motion/cafe/convive.webp": "<chemin storage>" }.
 */

export type MediaSlot = { key: string; label: string; kind: "image" | "video"; group: string };


/* ---------- Résolution à l'affichage ---------- */

let overrides: Record<string, string> = {};
let focus: Record<string, string> = {};

/** Suffixe de la clé qui stocke le cadrage : "<clé>#pos" = "50% 30%". */
export const POS_SUFFIX = "#pos";

/**
 * Emplacements NON personnalisables : du texte se pose directement sur le média
 * (fond vidéo, photo plein écran) et une autre image le rendrait illisible.
 */
export const LOCKED_KEYS = new Set<string>([
  "premium-motion/cafe/verse.mp4",
  "premium-motion/cafe/parts.mp4",
  "premium-motion/cafe/grain.mp4",
  "premium-motion/signature/cave.webp",
]);

const keyOf = (url: string) => url.replace(/^\//, "");

/** Appelé par le fournisseur avant le rendu : clé d'emplacement -> URL signée (+ cadrages). */
export function setMediaOverrides(map: Record<string, string>, pos: Record<string, string> = {}) {
  overrides = map;
  focus = pos;
}

/** URL d'un média par défaut -> URL personnalisée si le restaurateur en a mis une. */
export function m(url: string): string {
  const k = keyOf(url);
  if (LOCKED_KEYS.has(k)) return url;
  return overrides[k] ?? url;
}

export function isOverridden(url: string): boolean {
  const k = keyOf(url);
  return !LOCKED_KEYS.has(k) && !!overrides[k];
}

/** Cadrage (object-position) : celui choisi par le restaurateur, sinon celui du template. */
export function ps(url: string, def?: string): string | undefined {
  const k = keyOf(url);
  return (isOverridden(url) ? focus[k] : undefined) ?? def;
}

/** Objet de chemins dont chaque lecture passe par m() : sûr à utiliser dans les rendus. */
export function mediaMap<T extends Record<string, string>>(o: T): T {
  const out = {} as T;
  (Object.keys(o) as (keyof T)[]).forEach((k) => {
    Object.defineProperty(out, k, { enumerable: true, get: () => m(o[k]) });
  });
  return out;
}

/* ---------- Catalogue des emplacements (pour l'admin) ---------- */

const img = (group: string, f: string, label: string): MediaSlot => ({ key: `premium-motion/${group}/${f}.webp`, label, kind: "image", group });
const vid = (group: string, f: string, label: string): MediaSlot => ({ key: `premium-motion/${group}/${f}.mp4`, label, kind: "video", group });

const CAFE: MediaSlot[] = [
  vid("cafe", "verse", "Vidéo du café versé (fond de l'accueil)"),
  vid("cafe", "chocolat", "Vidéo du chocolat (cercle de l'accueil)"),
  vid("cafe", "parts", "Vidéo de la part de gâteau (fond « Notre univers »)"),
  vid("cafe", "grain", "Vidéo du grain de café (fond « Ambiance »)"),
  img("cafe", "convive", "Client qui savoure (accueil)"),
  img("cafe", "chef", "Pâtissier au travail"),
  img("cafe", "vitrine", "Vitrine de pâtisseries"),
  img("cafe", "fenetre", "Petit-déjeuner près de la fenêtre"),
  img("cafe", "salle", "Salle du café"),
  img("cafe", "salon", "Coin salon"),
  img("cafe", "latte", "Café latte"),
  img("cafe", "croissants", "Croissants"),
  img("cafe", "gateau", "Gâteau"),
  img("cafe", "macarons", "Macarons"),
  img("cafe", "tartes", "Tartes"),
  img("cafe", "glace", "Glace"),
  img("cafe", "visage", "Portrait d'un client"),
];

const SIGNATURE: MediaSlot[] = [
  vid("signature", "cuisine", "Vidéo de la cuisine (accueil)"),
  vid("signature", "bar", "Vidéo du bar"),
  img("signature", "convive", "Convive (accueil)"),
  img("signature", "salle", "Salle principale"),
  img("signature", "salle2", "Seconde salle"),
  img("signature", "salon", "Salon privé"),
  img("signature", "table-romantique", "Table dressée aux chandelles"),
  img("signature", "vin-roses", "Vins"),
  img("signature", "cave", "Cave à vin"),
  img("signature", "chef", "Chef en cuisine"),
  img("signature", "risotto", "Plat signature : risotto"),
  img("signature", "boeuf", "Plat signature : bœuf"),
  img("signature", "saumon", "Plat signature : saumon"),
  img("signature", "dessert", "Dessert"),
];

const MAQUIS: MediaSlot[] = [
  vid("maquis", "braise", "Vidéo de la braise (accueil)"),
  img("maquis", "poulet", "Poulet braisé"),
  img("maquis", "brochettes", "Brochettes"),
  img("maquis", "plateau", "Plateau de grillades"),
];

const FASTFOOD: MediaSlot[] = [
  vid("fastfood", "ambiance", "Vidéo d'ambiance (accueil)"),
  img("fastfood", "hero", "Photo d'accueil"),
  img("fastfood", "burger", "Burger"),
  img("fastfood", "burger-gros", "Burger en gros plan"),
  img("fastfood", "plat", "Plat"),
  img("fastfood", "boisson", "Boisson"),
  img("fastfood", "gros-plan", "Gros plan"),
  img("fastfood", "mangeur", "Client qui mange"),
  img("fastfood", "chef", "Cuisinier"),
  img("fastfood", "salle", "Salle"),
  img("fastfood", "table", "Table"),
];

/** Fonds des templates Standard (un fond par template). */
const std = (f: string, label: string): MediaSlot => ({ key: `premium-bgs/${f}.webp`, label, kind: "image", group: "fond" });

const ALL_SLOTS: Record<string, MediaSlot[]> = {
  "pm-cafe": CAFE,
  "pm-signature": SIGNATURE,
  "pm-maquis": MAQUIS,
  "pm-fastfood": FASTFOOD,
  "prem-royal": [std("premium-royal-bg", "Image de fond")],
  "prem-nuit": [std("premium-pasta-bg", "Image de remplacement (plats et galerie sans photo)")],
  "prem-feu": [std("premium-feu-bg", "Image de fond")],
  "prem-luxe": [std("premium-grill-bg", "Image de remplacement (plats et galerie sans photo)")],
};

/** Emplacements proposés au restaurateur (sans les verrouillés). */
export const TEMPLATE_SLOTS: Record<string, MediaSlot[]> = Object.fromEntries(
  Object.entries(ALL_SLOTS).map(([id, list]) => [id, list.filter((x) => !LOCKED_KEYS.has(x.key))]),
);

export function slotDefaultUrl(slot: MediaSlot): string {
  return `/${slot.key}`;
}
