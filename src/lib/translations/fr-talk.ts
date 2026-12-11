// Phrases spoken aloud by the talking app (src/lib/talkBack.ts).
export const frTalk: Record<string, string> = {
  talkBack: "Nuse vous parle",
  talkBackDesc: "Nuse dit à voix haute ce que vous venez de faire : vente, dépense, dette payée…",
  talkBackTest: "Écouter un exemple",
  talkBackUnsupported: "Ce téléphone ne sait pas lire à voix haute.",
  talkWelcome: "Bonjour{name}, bienvenue sur Nuse. Touchez Enregistrer pour noter votre première vente.",
  talkWelcomeActive: "Bonjour{name}. Aujourd'hui, vous avez déjà fait entrer {in} francs. Continuez !",
  talkSale: "Vente enregistrée : {amount} francs. Bravo !",
  talkExpense: "Dépense enregistrée : {amount} francs.",
  talkSavedOffline: "{amount} francs gardés sur le téléphone. Ils seront envoyés dès qu'il y a internet.",
  talkCreditSale: "Vente à crédit enregistrée : {name} vous doit {amount} francs.",
  talkDebtAdded: "C'est noté : {name} vous doit {amount} francs.",
  talkRepaid: "{name} a payé {amount} francs. Il reste {left} francs.",
  talkRepaidAll: "{name} a payé {amount} francs. Tout est réglé, merci !",
  talkSaving: "{amount} francs mis de côté pour votre santé. Très bien !",
  talkStockLeft: "Il reste {n} {name} en stock.",
  talkSaveFailed: "Désolé, ce n'est pas enregistré. Réessayez.",
};
