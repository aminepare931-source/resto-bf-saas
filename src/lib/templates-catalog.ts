import type { PlanKey } from "@/lib/plans";

/**
 * Catalogue unique des templates de site public.
 *
 * Le dashboard (/dashboard/templates) et le choix à l'inscription (/auth/choisir-template)
 * lisent tous les deux cette liste : un template ajouté ou renommé ici apparaît partout.
 * Le rendu réel d'un template est dans components/public/render-template.tsx, et le
 * niveau de forfait requis est celui du champ `tier` (voir aussi templateTier dans plans.ts).
 *
 * Répartition : Basique = 4 templates simples (« std-* ») ; Standard = les 4 « prem-* »
 * (anciens Premium) ; Premium = les 4 « pm-* » (motion design). Les identifiants historiques sont
 * conservés pour ne casser aucun site existant : le niveau se lit dans `tier`, pas dans le préfixe.
 */

export type TemplateEntry = {
  id: string;
  name: string;
  tagline: string;
  /** Forfait minimal conseillé ; l'accès réel dépend des cases cochées du forfait. */
  tier: PlanKey;
  /** Fond de la vignette (valeur CSS `background`). */
  vibe: string;
  features: string[];
};

const PREMIUM_FEU_BG = "/premium-bgs/premium-feu-bg.webp";
const PREMIUM_ROYAL_BG = "/premium-bgs/premium-royal-bg.webp";
const PREMIUM_GRILL_BG = "/premium-bgs/premium-grill-bg.webp";
const PREMIUM_PASTA_BG = "/premium-bgs/premium-pasta-bg.webp";

export const TEMPLATE_CATALOG: TemplateEntry[] = [
  {
    id: "pm-fastfood",
    name: "Fast Street",
    tagline: "Fast-food, burgers et glaces, rouge & jaune",
    tier: "premium",
    vibe: "radial-gradient(120% 120% at 70% 0%, #ffd23f 0%, #e11d2e 45%, #140c0c 100%)",
    features: ["Burger qui se compose au scroll", "Carrousel de carte interactif", "Thème clair / sombre", "Ajout au panier animé"],
  },
  {
    id: "pm-maquis",
    name: "Maquis Grill",
    tagline: "Maquis, braise et grillades, orange & charbon",
    tier: "premium",
    vibe: "radial-gradient(120% 120% at 75% 100%, #ff5a1f 0%, #6b2108 40%, #0c0907 100%)",
    features: ["Viande qui cuit au scroll", "Flammes et braises animées", "Pages séparées et commande en direct", "Thème clair / sombre"],
  },
  {
    id: "pm-cafe",
    name: "Délice Café",
    tagline: "Café et pâtisserie, crème, bordeaux et caramel",
    tier: "premium",
    vibe: "radial-gradient(120% 120% at 25% 20%, #ffd9a0 0%, #e6891c 40%, #7c1618 100%)",
    features: ["Intro tasse qui se remplit", "Ardoise de spécialités à onglets", "Stories vidéo gourmandes", "Vitrine interactive", "Journée pilotée par le soleil"],
  },
  {
    id: "pm-signature",
    name: "Aurum Signature",
    tagline: "Brasserie chic, bordeaux, laiton et fenêtres en arche",
    tier: "premium",
    vibe: "radial-gradient(120% 120% at 78% 30%, #9b1c36 0%, #3a0f1b 45%, #13060b 100%)",
    features: ["Intro en portes qui s'ouvrent", "Vidéos en fenêtres en arche", "Carte en actes empilés", "Cave révélée au scroll", "Réservation en écran partagé"],
  },
  {
    id: "prem-royal",
    name: "Palais Royal",
    tagline: "Atmosphère prestige, Or & Ébène",
    tier: "standard",
    vibe: `url(${PREMIUM_ROYAL_BG}) center/cover`,
    features: ["Bannière prestige", "Réservation VIP", "Carte des vins", "QR Code intégré"],
  },
  {
    id: "prem-nuit",
    name: "Aurum Nuit",
    tagline: "Fine dining sombre & luxueux",
    tier: "standard",
    vibe: `url(${PREMIUM_PASTA_BG}) center/cover`,
    features: ["Carte curatée", "Avis clients", "Galerie HD", "Ambiance feutrée"],
  },
  {
    id: "prem-feu",
    name: "Ignis Feu & Grillades",
    tagline: "Braises flamboyantes & Maquis",
    tier: "standard",
    vibe: `url(${PREMIUM_FEU_BG}) center/cover`,
    features: ["Spécial Maquis & Grill", "Poulet Bicyclette", "Commande WhatsApp", "Effets braises"],
  },
  {
    id: "prem-luxe",
    name: "Luxe Grill & Lounge",
    tagline: "Table d'honneur & événements",
    tier: "standard",
    vibe: `url(${PREMIUM_GRILL_BG}) center/cover`,
    features: ["Espace VIP", "Commandes QR", "Traiteur & Fêtes", "Galerie immersive"],
  },
  {
    id: "std-soleil",
    name: "Soleil Chaleureux",
    tagline: "Éditorial doré & solaire",
    tier: "basique",
    vibe: "linear-gradient(135deg, #fabc4d, #7e5700)",
    features: ["Couleurs solaires", "Menu structuré", "Module avis"],
  },
  {
    id: "std-savane",
    name: "Savane & Ocre",
    tagline: "Rustique africain authentique",
    tier: "basique",
    vibe: "linear-gradient(135deg, #e5a93c, #504535)",
    features: ["Teintes terre d'ocre", "Authentique", "Spécialités locales"],
  },
  {
    id: "std-marche",
    name: "Vert Terroir",
    tagline: "Vert émeraude & produits frais",
    tier: "basique",
    vibe: "linear-gradient(135deg, #49eb7b, #0d2818)",
    features: ["Vert émeraude", "Terroir & marché", "Affichage réactif"],
  },
  {
    id: "std-moderne",
    name: "Épuré",
    tagline: "Minimalisme contemporain",
    tier: "basique",
    vibe: "linear-gradient(135deg, #d4c4b0, #0b0f19)",
    features: ["Typographie nette", "Navigation fluide", "Adaptatif mobile"],
  },
];

export function templateEntry(id?: string | null): TemplateEntry | undefined {
  return TEMPLATE_CATALOG.find((t) => t.id === id);
}

export function templatesOfTier(tier: PlanKey): TemplateEntry[] {
  return TEMPLATE_CATALOG.filter((t) => t.tier === tier);
}
