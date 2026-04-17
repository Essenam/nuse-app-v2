// French lesson scripts derived from src/lib/i18n.ts
// Each lesson: title card → 3 key points → takeaway

export interface KeyPoint {
  emoji: string;
  title: string;
  detail: string;
  number?: string;
  numberLabel?: string;
}

export interface Lesson {
  id: string;
  emoji: string;
  title: string;
  subtitle: string;
  points: KeyPoint[];
  takeaway: string;
}

export const lessons: Record<string, Lesson> = {
  "1": {
    id: "1",
    emoji: "📊",
    title: "Pourquoi suivre votre argent ?",
    subtitle: "Connaître vos chiffres, c'est diriger votre business.",
    points: [
      {
        emoji: "👁️",
        title: "Voir clair",
        detail: "Vous savez où va chaque franc CFA.",
      },
      {
        emoji: "💡",
        title: "Mieux décider",
        detail: "Vos chiffres guident vos choix.",
      },
      {
        emoji: "🌱",
        title: "Faire grandir",
        detail: "Suivre = épargner, investir, prospérer.",
      },
    ],
    takeaway: "Notez chaque jour. Petit à petit, vous prenez le contrôle.",
  },
  "2": {
    id: "2",
    emoji: "👜",
    title: "Séparer pro et perso",
    subtitle: "L'argent du business n'est pas l'argent de la maison.",
    points: [
      {
        emoji: "💼",
        title: "Deux poches",
        detail: "Une pour le business, une pour vous.",
      },
      {
        emoji: "🚫",
        title: "Pas de mélange",
        detail: "Évitez de payer le marché avec la caisse.",
      },
      {
        emoji: "📒",
        title: "Vrais bénéfices",
        detail: "Vous voyez enfin ce que gagne le business.",
      },
    ],
    takeaway: "Payez-vous un salaire fixe. Le reste reste au business.",
  },
  "3": {
    id: "3",
    emoji: "📈",
    title: "Comprendre la marge",
    subtitle: "La marge, c'est ce qui vous reste vraiment.",
    points: [
      {
        emoji: "💰",
        title: "Vente",
        detail: "1 000 CFA",
        number: "1 000",
        numberLabel: "CFA",
      },
      {
        emoji: "📦",
        title: "Coût",
        detail: "600 CFA",
        number: "600",
        numberLabel: "CFA",
      },
      {
        emoji: "✨",
        title: "Marge",
        detail: "400 CFA = 40%",
        number: "40%",
        numberLabel: "de marge",
      },
    ],
    takeaway: "Visez 30% minimum. Sinon, ajustez vos prix ou vos coûts.",
  },
  "4": {
    id: "4",
    emoji: "🏦",
    title: "Épargner pour grandir",
    subtitle: "Mettre de côté, c'est préparer demain.",
    points: [
      {
        emoji: "🎯",
        title: "Un objectif",
        detail: "Stock, machine, boutique...",
      },
      {
        emoji: "💵",
        title: "Un peu chaque jour",
        detail: "500 CFA / jour = 15 000 / mois.",
        number: "15 000",
        numberLabel: "CFA / mois",
      },
      {
        emoji: "🔒",
        title: "Une caisse à part",
        detail: "Ne touchez pas avant l'objectif.",
      },
    ],
    takeaway: "Épargnez d'abord, dépensez ensuite. Toujours.",
  },
  "5": {
    id: "5",
    emoji: "🤝",
    title: "Accéder aux prêts",
    subtitle: "Un bon historique ouvre les portes.",
    points: [
      {
        emoji: "📚",
        title: "Tenir vos comptes",
        detail: "90 jours d'historique = preuve.",
        number: "90",
        numberLabel: "jours",
      },
      {
        emoji: "✅",
        title: "Montrer la régularité",
        detail: "Revenus stables = confiance.",
      },
      {
        emoji: "🚀",
        title: "Emprunter pour investir",
        detail: "Jamais pour les dépenses courantes.",
      },
    ],
    takeaway: "Suivez vos ventes 3 mois. Le prêt suivra.",
  },
  "6": {
    id: "6",
    emoji: "🏷️",
    title: "Fixer vos prix",
    subtitle: "Un bon prix couvre les coûts ET fait du profit.",
    points: [
      {
        emoji: "🧮",
        title: "Calculez vos coûts",
        detail: "Matières + temps + transport.",
      },
      {
        emoji: "➕",
        title: "Ajoutez la marge",
        detail: "Coût × 1,4 minimum.",
        number: "× 1,4",
        numberLabel: "minimum",
      },
      {
        emoji: "👀",
        title: "Regardez le marché",
        detail: "Restez juste, mais profitable.",
      },
    ],
    takeaway: "Vendre à perte tue le business. Connaissez vos coûts.",
  },
};
