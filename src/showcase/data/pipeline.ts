// Pre-qualified entrepreneurs not yet in the portfolio.
export type PipelineEntry = {
  id: string;
  name: string;
  business: string;
  sector: string;
  location: string;
  daysTracked: number;
  nuseScore: number;
  requestedAmount: number;
  monthlyRevenue: number;
  growthTrend: number;
  spark: number[];
  readiness: 'ready' | 'almost' | 'building';
};

const s = (base: number, drift: number) =>
  Array.from({ length: 10 }, (_, i) => Math.round(base + Math.sin(i) * 6 + drift * i));

export const PIPELINE: PipelineEntry[] = [
  { id: 'p1', name: 'Afia Owusu',     business: 'Afia Organic Soaps',    sector: 'Beauty & Wellness',     location: 'Accra',     daysTracked: 142, nuseScore: 742, requestedAmount: 85000,  monthlyRevenue: 18500, growthTrend: 22, spark: s(60, 2.5), readiness: 'ready' },
  { id: 'p2', name: 'Naa Adjeley',    business: 'Coastal Catch Fisheries',sector: 'Agro-processing',      location: 'Tema',      daysTracked: 128, nuseScore: 718, requestedAmount: 120000, monthlyRevenue: 24000, growthTrend: 18, spark: s(55, 2.1), readiness: 'ready' },
  { id: 'p3', name: 'Maame Yaa',      business: 'Yaa Tailoring Studio',   sector: 'Garment & Textiles',   location: 'Kumasi',    daysTracked: 118, nuseScore: 695, requestedAmount: 60000,  monthlyRevenue: 14000, growthTrend: 14, spark: s(45, 1.6), readiness: 'ready' },
  { id: 'p4', name: 'Akua Frimpong',  business: 'Frimpong Poultry',       sector: 'Agriculture',          location: 'Sunyani',   daysTracked: 109, nuseScore: 680, requestedAmount: 95000,  monthlyRevenue: 21000, growthTrend: 12, spark: s(48, 1.4), readiness: 'ready' },
  { id: 'p5', name: 'Akosua Donkor',  business: 'Donkor Solar Kiosk',     sector: 'Energy',               location: 'Tamale',    daysTracked: 96,  nuseScore: 660, requestedAmount: 75000,  monthlyRevenue: 12500, growthTrend: 10, spark: s(40, 1.1), readiness: 'almost' },
  { id: 'p6', name: 'Hawa Issaka',    business: 'Hawa Shea Cooperative',  sector: 'Circular Economy',     location: 'Wa',        daysTracked: 92,  nuseScore: 645, requestedAmount: 110000, monthlyRevenue: 19500, growthTrend: 9,  spark: s(42, 0.9), readiness: 'almost' },
  { id: 'p7', name: 'Adjoa Tetteh',   business: 'Tetteh Mobile Money',    sector: 'Financial Services',   location: 'Ho',        daysTracked: 78,  nuseScore: 612, requestedAmount: 45000,  monthlyRevenue: 9800,  growthTrend: 7,  spark: s(34, 0.6), readiness: 'almost' },
  { id: 'p8', name: 'Esinam Komla',   business: 'Komla Eco Crafts',       sector: 'Circular Economy',     location: 'Cape Coast',daysTracked: 64,  nuseScore: 580, requestedAmount: 55000,  monthlyRevenue: 8200,  growthTrend: 5,  spark: s(28, 0.4), readiness: 'building' },
];
