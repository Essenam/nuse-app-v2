/**
 * Partner-portal translations (MFI officer facing).
 * Kept separate from the user-facing i18n to avoid bloat.
 */

const P: Record<'fr' | 'en', Record<string, string>> = {
  en: {
    // Layout
    mfiPartner: 'MFI Partner',
    logOut: 'Log out',
    // Nav
    dashboard: 'Dashboard',
    clients: 'Clients',
    payments: 'Payments',
    loans: 'Loans',
    reports: 'Reports',
    alerts: 'Alerts',
    settings: 'Settings',
    help: 'Help',
    // Dashboard
    totalClients: 'Total clients',
    activeLoans: 'Active loans',
    overduePayments: 'Overdue payments',
    avgNuseScore: 'Avg NUSE Score',
    comingSoon: 'Coming soon',
    recentActivity: 'Recent activity',
    noClients: 'No clients yet. Go to Clients to add your first borrower.',
    portfolioSummary: '{n} client(s) in your portfolio. Per-client activity will appear here once loan tracking is live.',
    runInquiryToSee: 'Run score inquiries to see',
    // Clients
    clientsSponsored: '{n} client(s) sponsored',
    addClient: 'Add client',
    linkByPhone: 'Link by phone — only when your MFI is paying for this client.',
    linkButton: 'Link',
    searchPlaceholder: 'Search by name or phone…',
    noClientsYet: 'No clients yet. Add a client below to link a borrower you sponsor.',
    noSearchResults: 'No clients match your search.',
    // Client detail
    backToClients: 'Back to clients',
    loans_section: 'Loans',
    noLoansYet: 'No loans yet for this client.',
    recentTransactions: 'Recent transactions',
    noTransactions: 'No transactions logged.',
    totalEntries: '{n} total entries',
    accessDenied: 'Access denied. This client is not managed by your organisation.',
    colDate: 'Date',
    colType: 'Type',
    colAmount: 'Amount (CFA)',
    txSale: 'Sale',
    txSavings: 'Savings',
    txExpense: 'Expense',
    // Settings
    organization: 'Organization',
    orgName: 'Name',
    orgSlug: 'Slug',
    contactEmail: 'Contact email',
    contactPhone: 'Contact phone',
    team: 'Team',
    staffComingSoon: 'Staff invites coming soon. Contact a Nuse super admin to add officers.',
    // Help
    helpTitle: 'Help',
    helpDesc: 'Guides and support',
    helpScoreTitle: 'Estimated vs Verified scores',
    helpScoreBody: 'Every client\'s Nuse Score starts as Estimated, calculated from their in-app transactions. Run a Score Inquiry from the client detail page to verify documentation. Verifications are valid for 90 days.',
    helpContact: 'Need more help? Contact your Nuse account manager.',
    // Stubs
    alertsComingSoon: 'Alerts coming soon',
    alertsDesc: 'You\'ll receive alerts here when clients miss entries, have overdue payments, or need follow-up.',
    paymentsComingSoon: 'Payment tracking coming soon',
    paymentsDesc: 'Once your clients have active loans, repayment schedules and overdue amounts will appear here.',
    reportsComingSoon: 'Portfolio reports coming soon',
    reportsDesc: 'Charts, trends, and CSV/Excel exports of your portfolio performance will be available here.',
    // Toasts
    clientLinked: 'Client linked',
    alreadyLinkedSame: 'Already linked to your org',
    alreadyLinkedOther: 'Linked to another MFI. Ask them to unlink first.',
    noProfileFound: 'No NUSE account found for that phone. Ask the client to sign up first.',
  },
  fr: {
    // Layout
    mfiPartner: 'Partenaire IMF',
    logOut: 'Déconnexion',
    // Nav
    dashboard: 'Tableau de bord',
    clients: 'Clients',
    payments: 'Paiements',
    loans: 'Prêts',
    reports: 'Rapports',
    alerts: 'Alertes',
    settings: 'Paramètres',
    help: 'Aide',
    // Dashboard
    totalClients: 'Total clients',
    activeLoans: 'Prêts actifs',
    overduePayments: 'Paiements en retard',
    avgNuseScore: 'Score NUSE moyen',
    comingSoon: 'Bientôt disponible',
    recentActivity: 'Activité récente',
    noClients: 'Pas encore de clients. Allez dans Clients pour ajouter votre premier emprunteur.',
    portfolioSummary: '{n} client(s) dans votre portefeuille. L\'activité par client apparaîtra ici une fois le suivi des prêts activé.',
    runInquiryToSee: 'Lancez des enquêtes de score pour voir',
    // Clients
    clientsSponsored: '{n} client(s) sponsorisé(s)',
    addClient: 'Ajouter un client',
    linkByPhone: 'Lier par téléphone — uniquement si votre IMF finance ce client.',
    linkButton: 'Lier',
    searchPlaceholder: 'Rechercher par nom ou téléphone…',
    noClientsYet: 'Pas encore de clients. Ajoutez un client pour lier un emprunteur que vous sponsorisez.',
    noSearchResults: 'Aucun client ne correspond à votre recherche.',
    // Client detail
    backToClients: 'Retour aux clients',
    loans_section: 'Prêts',
    noLoansYet: 'Aucun prêt pour ce client.',
    recentTransactions: 'Transactions récentes',
    noTransactions: 'Aucune transaction enregistrée.',
    totalEntries: '{n} entrées au total',
    accessDenied: 'Accès refusé. Ce client n\'est pas géré par votre organisation.',
    colDate: 'Date',
    colType: 'Type',
    colAmount: 'Montant (CFA)',
    txSale: 'Vente',
    txSavings: 'Épargne',
    txExpense: 'Dépense',
    // Settings
    organization: 'Organisation',
    orgName: 'Nom',
    orgSlug: 'Identifiant',
    contactEmail: 'Email de contact',
    contactPhone: 'Téléphone de contact',
    team: 'Équipe',
    staffComingSoon: 'Invitations d\'agents bientôt disponibles. Contactez un super-admin Nuse pour ajouter des agents.',
    // Help
    helpTitle: 'Aide',
    helpDesc: 'Guides et support',
    helpScoreTitle: 'Scores Estimés vs Vérifiés',
    helpScoreBody: 'Le score NUSE de chaque client commence comme Estimé, calculé à partir de leurs transactions in-app. Lancez une Enquête de Score depuis la fiche client pour vérifier les documents. Les vérifications sont valides 90 jours.',
    helpContact: 'Besoin d\'aide ? Contactez votre responsable de compte Nuse.',
    // Stubs
    alertsComingSoon: 'Alertes bientôt disponibles',
    alertsDesc: 'Vous recevrez des alertes ici lorsque des clients manquent des entrées, ont des paiements en retard ou nécessitent un suivi.',
    paymentsComingSoon: 'Suivi des paiements bientôt disponible',
    paymentsDesc: 'Une fois vos clients avec des prêts actifs, les échéanciers et montants en retard apparaîtront ici.',
    reportsComingSoon: 'Rapports de portefeuille bientôt disponibles',
    reportsDesc: 'Graphiques, tendances et exports CSV/Excel de vos performances de portefeuille seront disponibles ici.',
    // Toasts
    clientLinked: 'Client lié',
    alreadyLinkedSame: 'Déjà lié à votre organisation',
    alreadyLinkedOther: 'Lié à une autre IMF. Demandez-leur de délier d\'abord.',
    noProfileFound: 'Aucun compte NUSE trouvé pour ce téléphone. Demandez au client de s\'inscrire d\'abord.',
  },
};

let _lang: 'fr' | 'en' = 'fr';

export function getPartnerLang(): 'fr' | 'en' {
  const saved = localStorage.getItem('nuse_lang');
  if (saved === 'en') return 'en';
  return 'fr';
}

export function pt(key: string, vars?: Record<string, string | number>): string {
  const lang = getPartnerLang();
  let str = P[lang][key] ?? P['en'][key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      str = str.replace(`{${k}}`, String(v));
    }
  }
  return str;
}
