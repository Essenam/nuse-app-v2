// Phrases spoken aloud by the talking app (src/lib/talkBack.ts).
export const enTalk: Record<string, string> = {
  talkBack: "Nuse talks to you",
  talkBackDesc: "Nuse says out loud what you just did: sale, expense, debt paid…",
  talkBackTest: "Hear an example",
  talkBackUnsupported: "This phone cannot read aloud.",
  talkWelcome: "Hello{name}, welcome to Nuse. Tap Record to note your first sale.",
  talkWelcomeActive: "Hello{name}. Today you already brought in {in} francs. Keep going!",
  talkSale: "Sale saved: {amount} francs. Well done!",
  talkExpense: "Expense saved: {amount} francs.",
  talkSavedOffline: "{amount} francs kept on the phone. They will be sent as soon as there is internet.",
  talkCreditSale: "Credit sale saved: {name} owes you {amount} francs.",
  talkDebtAdded: "Noted: {name} owes you {amount} francs.",
  talkRepaid: "{name} paid {amount} francs. {left} francs are still owed.",
  talkRepaidAll: "{name} paid {amount} francs. All settled, thank you!",
  talkSaving: "{amount} francs put aside for your health. Very good!",
  talkStockLeft: "{n} {name} left in stock.",
  talkSaveFailed: "Sorry, this was not saved. Please try again.",
};
