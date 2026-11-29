import type { PmVariant } from "./engine";

/**
 * Les 4 directions artistiques Premium. Même moteur motion, identités différentes :
 * palette, typographie, composition du hero, matière (grain, braises, halo curseur).
 */

export const AURUM: PmVariant = {
  id: "aurum",
  capsule: "Table gastronomique",
  tagline: "Une table d'exception, une cuisine qui prend son temps.",
  fontsUrl:
    "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=Jost:wght@400;500;600&display=swap",
  display: "'Cormorant Garamond', Georgia, serif",
  body: "'Jost'",
  colors: {
    bg: "#0b0906",
    bg2: "#120e08",
    surface: "#16110a",
    text: "#f4ead7",
    muted: "#a89a80",
    accent: "#d4a64a",
    accent2: "#7a5a17",
    ink: "#1a1205",
    border: "rgba(212,166,74,0.22)",
  },
  hero: "centered",
  marquee: ["Cuisine d'auteur", "Produits choisis", "Service soigné", "Réservation privilège"],
  spotlight: false,
  grain: true,
  radius: "6px",
  uppercaseDisplay: false,
};

export const BRAISE: PmVariant = {
  id: "braise",
  capsule: "Maquis & grillades",
  tagline: "Le feu, la fumée, le goût. Cuit devant vous, servi brûlant.",
  fontsUrl:
    "https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Sans:wght@400;500;700&display=swap",
  display: "'Bebas Neue', Impact, sans-serif",
  body: "'DM Sans'",
  colors: {
    bg: "#120806",
    bg2: "#1b0d08",
    surface: "#1d0f0a",
    text: "#fff1e6",
    muted: "#c3a08c",
    accent: "#ff6a2b",
    accent2: "#a3300a",
    ink: "#1a0a03",
    border: "rgba(255,106,43,0.25)",
  },
  hero: "split",
  marquee: ["Grillé au feu de bois", "Braisé minute", "Sauces maison", "Ambiance maquis"],
  spotlight: false,
  grain: true,
  radius: "8px",
  uppercaseDisplay: true,
};

export const NEON: PmVariant = {
  id: "neon",
  capsule: "Lounge & nuit",
  tagline: "Quand la ville s'allume, la table devient une scène.",
  fontsUrl:
    "https://fonts.googleapis.com/css2?family=Syne:wght@600;700;800&family=Space+Grotesk:wght@400;500;700&display=swap",
  display: "'Syne', sans-serif",
  body: "'Space Grotesk'",
  colors: {
    bg: "#07060d",
    bg2: "#0d0b18",
    surface: "#100d1f",
    text: "#f1eefc",
    muted: "#9d95bd",
    accent: "#a98bff",
    accent2: "#4b2fb3",
    ink: "#0d0820",
    border: "rgba(169,139,255,0.24)",
  },
  hero: "stack",
  marquee: ["Cocktails signature", "Soirées & events", "Carte nocturne", "Réservez votre table"],
  spotlight: true,
  grain: false,
  radius: "16px",
  uppercaseDisplay: true,
};

export const TERROIR: PmVariant = {
  id: "terroir",
  capsule: "Cuisine du terroir",
  tagline: "Des produits de chez nous, une table généreuse, du soleil dans l'assiette.",
  fontsUrl:
    "https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,700&family=DM+Sans:wght@400;500;700&display=swap",
  display: "'Fraunces', Georgia, serif",
  body: "'DM Sans'",
  colors: {
    bg: "#f5ecdb",
    bg2: "#efe3cb",
    surface: "#fffaf0",
    text: "#2a1e12",
    muted: "#6f5f4b",
    accent: "#c85a32",
    accent2: "#8c3a1a",
    ink: "#ffffff",
    border: "rgba(42,30,18,0.16)",
  },
  hero: "collage",
  marquee: ["Fait maison", "Produits frais", "Recettes de famille", "Bonne humeur"],
  spotlight: false,
  grain: true,
  radius: "20px",
  uppercaseDisplay: false,
};
