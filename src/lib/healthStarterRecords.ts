// Source-tracked starter drafts. Loaded into the database by an admin (Admin → Santé).
// Every record is a private draft until an authorized person confirms and publishes it.
const INAM = 'https://www.inam.tg/liste-prestataires-conventionnes/';
const AMU_DESKS = 'https://www.republiquetogolaise.tg/sante/1409-12276-amu-de-nouveaux-bureaux-de-proximite-ouverts-a-lome';

export const HEALTH_STARTER_RECORDS = [
  {
    name: 'CHU Sylvanus Olympio', category: 'emergency',
    address: "198 Rue de l'Hôpital, BP 57, Lomé", neighborhood: 'Tokoin-Hôpital',
    amu_note: 'Listed by INAM — confirm before publication',
    source_url: 'https://service-public.gouv.tg/single-administration/61bb073266dc3337885b8d65',
    source_note: `Adresse : service-public.gouv.tg. AMU : ${INAM}`,
  },
  {
    name: 'CHU Campus', category: 'emergency',
    amu_note: 'Listed by INAM — confirm before publication',
    services_note: 'Cardiologie interventionnelle, imagerie (IRM, mammographie), réanimation, néphrologie et dialyse, imagerie stomatologique (rapport officiel, septembre 2026)',
    source_url: 'https://www.republiquetogolaise.tg/sante/0409-12244-sante-de-nouvelles-prestations-desormais-disponibles-au-chu-campus-de-lome',
    source_note: `AMU : ${INAM}`,
  },
  ...['CMS Adétikopé', 'CMS Agoè', 'CMS Ségbé', 'CMS Adidogomé', 'CMS Djidjolé', 'CMS Agoè Démakpoè', 'CMS Baguida'].map(name => ({
    name, category: 'clinic',
    amu_note: "Bureau d'information AMU signalé dans ce centre (ne prouve pas une convention AMU)",
    source_url: AMU_DESKS,
  })),
].map(r => ({ ...r, status: 'draft', accepts_amu: false }));
