// Past coaching sessions per business + upcoming.
export type Session = {
  id: string;
  businessId: string;
  date: string; // ISO
  topic: string;
  coach: string;
  notes: string;
  status: 'completed' | 'upcoming';
};

export const SESSIONS: Session[] = [
  { id: 's1', businessId: 'ecopack',       date: '2026-05-12', topic: 'Pricing review',           coach: 'Ama K.',  notes: 'Raised retail price 8% - margin recovered.',        status: 'completed' },
  { id: 's2', businessId: 'ecopack',       date: '2026-06-08', topic: 'Growth planning',          coach: 'Ama K.',  notes: 'Discuss expansion into Kumasi market.',             status: 'upcoming' },
  { id: 's3', businessId: 'green-harvest', date: '2026-04-22', topic: 'Inventory planning',       coach: 'Kwame O.',notes: 'Adopted FIFO; spoilage down 22%.',                  status: 'completed' },
  { id: 's4', businessId: 'green-harvest', date: '2026-06-15', topic: 'Expansion financing',      coach: 'Kwame O.',notes: 'Prep follow-on financing case.',                    status: 'upcoming' },
  { id: 's5', businessId: 'solar-sisters', date: '2026-05-04', topic: 'Customer growth',          coach: 'Esi B.',  notes: 'Launched referral program - +18% new clients.',     status: 'completed' },
  { id: 's6', businessId: 'fresh-foods',   date: '2026-05-28', topic: 'Bookkeeping training',     coach: 'Ama K.',  notes: 'Daily entry routine re-established.',               status: 'completed' },
  { id: 's7', businessId: 'fresh-foods',   date: '2026-06-10', topic: 'Inventory optimization',   coach: 'Kwame O.',notes: 'Review weekly purchase plan.',                      status: 'upcoming' },
  { id: 's8', businessId: 'shebuild',      date: '2026-05-19', topic: 'Cash-flow coaching',       coach: 'Esi B.',  notes: 'Identified GHS 4,200 of cuttable overhead.',        status: 'completed' },
  { id: 's9', businessId: 'shebuild',      date: '2026-06-05', topic: 'Pricing review',           coach: 'Esi B.',  notes: 'Repricing 3 service lines.',                        status: 'upcoming' },
];

export const COACHES = ['Ama K.', 'Kwame O.', 'Esi B.'];
