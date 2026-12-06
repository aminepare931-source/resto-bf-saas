import type { TourStep } from "./GuidedTour";

type Opts = {
  restaurantName?: string;
  hasSite: boolean;
  /** Pages réellement visibles dans le menu (et non bloquées par le forfait). */
  available: (route: string) => boolean;
};

/** Étapes de la visite guidée du propriétaire. Les pages indisponibles sont omises. */
export function buildOwnerTour({ restaurantName, hasSite, available }: Opts): TourStep[] {
  const all: Array<TourStep & { route?: string }> = [
    {
      id: "welcome",
      title: `Bienvenue${restaurantName ? ` chez ${restaurantName}` : ""}`,
      body: "Cette visite de 2 minutes vous montre où se trouve chaque chose et dans quel ordre vous lancer. Utilisez Suivant, ou les flèches du clavier.",
    },
    {
      id: "menu",
      route: "/dashboard/menu",
      target: "/dashboard/menu",
      title: "1. Commencez par votre menu",
      body: "Ajoutez vos plats avec photo, prix et catégorie. C'est ce que vos clients verront sur votre site et dans leur panier.",
    },
    {
      id: "templates",
      route: "/dashboard/templates",
      target: "/dashboard/templates",
      title: "2. Choisissez le style de votre site",
      body: "Chaque template change entièrement l'apparence de votre site public. Vous pouvez en changer à tout moment sans perdre vos plats.",
    },
    {
      id: "site",
      target: hasSite ? "site-link" : undefined,
      title: "3. Voici l'adresse de votre site",
      body: hasSite
        ? "C'est le lien à partager sur WhatsApp, Facebook ou TikTok. Copiez-le ici, et ouvrez-le pour voir ce que voit un client."
        : "Une fois votre site prêt, son adresse apparaîtra sur cette page pour la copier et la partager.",
    },
    {
      id: "qr",
      route: "/dashboard/qr-code",
      target: "/dashboard/qr-code",
      title: "4. Imprimez vos QR codes",
      body: "Un QR code par table : le client le scanne, voit le menu et commande depuis son téléphone. Collez-le sur chaque table.",
    },
    {
      id: "orders",
      route: "/dashboard/commandes",
      target: "/dashboard/commandes",
      title: "5. Les commandes arrivent ici, en direct",
      body: "Chaque commande s'affiche avec un son et une annonce vocale. Vous la passez en cuisine, la marquez servie, puis encaissée.",
    },
    {
      id: "kitchen",
      route: "/dashboard/cuisine",
      target: "/dashboard/cuisine",
      title: "6. L'écran de la cuisine",
      body: "Un écran simple pour vos cuisiniers : à préparer, en cours, prêt. Ouvrez-le sur une tablette en cuisine.",
    },
    {
      id: "staff",
      route: "/dashboard/staff",
      target: "/dashboard/staff",
      title: "7. Créez les comptes de votre équipe",
      body: "Chaque employé reçoit un code PIN à 4 chiffres. Il se connecte avec son nom et voit seulement ce qui concerne son rôle (cuisine, service, gestion).",
    },
    {
      id: "compta",
      route: "/dashboard/comptabilite",
      target: "/dashboard/comptabilite",
      title: "8. Suivez votre argent",
      body: "Vos ventes sont comptées automatiquement. Notez vos dépenses (stock, loyer, salaires) pour voir votre bénéfice ou votre perte.",
    },
    {
      id: "news",
      route: "/dashboard/actualites",
      target: "/dashboard/actualites",
      title: "9. Publiez vos actualités",
      body: "Photos de vos plats, événements, promotions : un petit blog qui apparaît sur votre site et se partage en un clic.",
    },
    {
      id: "content",
      route: "/dashboard/contenu",
      target: "/dashboard/contenu",
      title: "10. Logo, textes et réseaux sociaux",
      body: "Ajoutez votre logo, vos textes et les liens de vos réseaux. Vos clients pourront vous suivre directement depuis votre site.",
    },
    {
      id: "plan",
      route: "/dashboard/abonnement",
      target: "/dashboard/abonnement",
      title: "11. Votre forfait",
      body: "Vous voyez ici votre forfait, sa date de fin et vos paiements. Vous pouvez passer à un forfait supérieur quand vous le souhaitez.",
    },
    {
      id: "end",
      title: "C'est parti",
      body: "Suivez la liste « Premiers pas » sur cette page pour avancer étape par étape. Vous pouvez relancer cette visite à tout moment avec le bouton Visite guidée du menu.",
    },
  ];
  return all.filter((s) => !s.route || available(s.route)).map(({ route: _r, ...s }) => s);
}
