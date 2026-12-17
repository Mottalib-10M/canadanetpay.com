/**
 * Canadian Provincial / Territorial Tax Data for 2026
 * Sources: CRA T4127, 122nd edition (effective January 1, 2026) and 123rd edition (effective July 1, 2026),
 * Tables 8.1 and 8.2, read 2026-10-31; Finances Québec / Revenu Québec for Quebec.
 * Annual amounts are used (the July edition prorates mid-year changes for payroll only).
 */

export interface TaxBracket {
  min: number;
  max: number;
  rate: number;
}

export interface ProvinceConfig {
  name: string;
  abbreviation: string;
  slug: string;
  brackets: TaxBracket[];
  basicPersonalAmount: number;
  /** Surtax config (Ontario-style) */
  surtax?: { threshold1: number; rate1: number; threshold2: number; rate2: number };
  /** Quebec uses QPP instead of CPP, plus QPIP, and gets federal abatement */
  isQuebec?: boolean;
  /** Additional health premium (Ontario) */
  healthPremium?: boolean;
  /** Low-income tax reduction (BC style): max amount, phased out at `rate` above `threshold` of net income */
  lowIncomeReduction?: { max: number; threshold: number; rate: number };
  /** Ontario tax reduction: basic amount (S2), reduction = 2 x S2 - provincial tax, capped at the tax */
  ontarioTaxReduction?: number;
  /** Territorial Canada employment amount credit (Yukon) */
  employmentAmount?: number;
  notes?: string;
}

export const PROVINCES: Record<string, ProvinceConfig> = {
  AB: {
    name: 'Alberta',
    abbreviation: 'AB',
    slug: 'alberta',
    brackets: [
      { min: 0, max: 61200, rate: 0.08 },
      { min: 61200, max: 154259, rate: 0.1 },
      { min: 154259, max: 185111, rate: 0.12 },
      { min: 185111, max: 246813, rate: 0.13 },
      { min: 246813, max: 370220, rate: 0.14 },
      { min: 370220, max: Infinity, rate: 0.15 },
    ],
    basicPersonalAmount: 22769,
    notes: 'Alberta has no provincial sales tax (PST). Only GST applies.',
  },
  BC: {
    name: 'British Columbia',
    abbreviation: 'BC',
    slug: 'british-columbia',
    brackets: [
      // 2026 annual rate 5.60% (BC Budget 2026); T4127 123rd ed. prorates 6.14% for July-December payrolls
      { min: 0, max: 50363, rate: 0.056 },
      { min: 50363, max: 100728, rate: 0.077 },
      { min: 100728, max: 115648, rate: 0.105 },
      { min: 115648, max: 140430, rate: 0.1229 },
      { min: 140430, max: 190405, rate: 0.147 },
      { min: 190405, max: 265545, rate: 0.168 },
      { min: 265545, max: Infinity, rate: 0.205 },
    ],
    basicPersonalAmount: 13216,
    // BC tax reduction 2026: $690 annual (T4127 123rd ed., Option 2), phased out at 3.56% above $25,570
    lowIncomeReduction: { max: 690, threshold: 25570, rate: 0.0356 },
  },
  MB: {
    name: 'Manitoba',
    abbreviation: 'MB',
    slug: 'manitoba',
    brackets: [
      { min: 0, max: 47000, rate: 0.108 },
      { min: 47000, max: 100000, rate: 0.1275 },
      { min: 100000, max: Infinity, rate: 0.174 },
    ],
    basicPersonalAmount: 15780,
  },
  NB: {
    name: 'New Brunswick',
    abbreviation: 'NB',
    slug: 'new-brunswick',
    brackets: [
      { min: 0, max: 52333, rate: 0.094 },
      { min: 52333, max: 104666, rate: 0.14 },
      { min: 104666, max: 193861, rate: 0.16 },
      { min: 193861, max: Infinity, rate: 0.195 },
    ],
    basicPersonalAmount: 13664,
  },
  NL: {
    name: 'Newfoundland and Labrador',
    abbreviation: 'NL',
    slug: 'newfoundland-and-labrador',
    brackets: [
      { min: 0, max: 44678, rate: 0.087 },
      { min: 44678, max: 89354, rate: 0.145 },
      { min: 89354, max: 159528, rate: 0.158 },
      { min: 159528, max: 223340, rate: 0.178 },
      { min: 223340, max: 285319, rate: 0.198 },
      { min: 285319, max: 570638, rate: 0.208 },
      { min: 570638, max: 1141275, rate: 0.213 },
      { min: 1141275, max: Infinity, rate: 0.218 },
    ],
    // BPA raised to $13,094 effective January 1, 2026 (announced April 29, 2026; T4127 123rd ed.)
    basicPersonalAmount: 13094,
  },
  NS: {
    name: 'Nova Scotia',
    abbreviation: 'NS',
    slug: 'nova-scotia',
    brackets: [
      { min: 0, max: 30995, rate: 0.0879 },
      { min: 30995, max: 61991, rate: 0.1495 },
      { min: 61991, max: 97417, rate: 0.1667 },
      { min: 97417, max: 157124, rate: 0.175 },
      { min: 157124, max: Infinity, rate: 0.21 },
    ],
    basicPersonalAmount: 11932,
  },
  NT: {
    name: 'Northwest Territories',
    abbreviation: 'NT',
    slug: 'northwest-territories',
    brackets: [
      { min: 0, max: 53003, rate: 0.059 },
      { min: 53003, max: 106009, rate: 0.086 },
      { min: 106009, max: 172346, rate: 0.122 },
      { min: 172346, max: Infinity, rate: 0.1405 },
    ],
    basicPersonalAmount: 18198,
  },
  NU: {
    name: 'Nunavut',
    abbreviation: 'NU',
    slug: 'nunavut',
    brackets: [
      { min: 0, max: 55801, rate: 0.04 },
      { min: 55801, max: 111602, rate: 0.07 },
      { min: 111602, max: 181439, rate: 0.09 },
      { min: 181439, max: Infinity, rate: 0.115 },
    ],
    basicPersonalAmount: 19659,
  },
  ON: {
    name: 'Ontario',
    abbreviation: 'ON',
    slug: 'ontario',
    brackets: [
      { min: 0, max: 53891, rate: 0.0505 },
      { min: 53891, max: 107785, rate: 0.0915 },
      { min: 107785, max: 150000, rate: 0.1116 },
      { min: 150000, max: 220000, rate: 0.1216 },
      { min: 220000, max: Infinity, rate: 0.1316 },
    ],
    basicPersonalAmount: 12989,
    surtax: { threshold1: 5818, rate1: 0.20, threshold2: 7446, rate2: 0.36 },
    healthPremium: true,
    // Ontario tax reduction basic amount 2026 (T4127 Table 8.2, S2)
    ontarioTaxReduction: 300,
    notes: 'Ontario levies an additional Health Premium on incomes above $20,000 and a surtax on provincial tax above certain thresholds.',
  },
  PE: {
    name: 'Prince Edward Island',
    abbreviation: 'PE',
    slug: 'prince-edward-island',
    brackets: [
      { min: 0, max: 33928, rate: 0.095 },
      { min: 33928, max: 65820, rate: 0.1347 },
      { min: 65820, max: 106890, rate: 0.166 },
      { min: 106890, max: 142520, rate: 0.1762 },
      { min: 142520, max: 200000, rate: 0.19 },
      // New bracket for 2026 (announced April 14, 2026; T4127 123rd ed.): 20% above $200,000
      { min: 200000, max: Infinity, rate: 0.20 },
    ],
    basicPersonalAmount: 15000,
  },
  QC: {
    name: 'Quebec',
    abbreviation: 'QC',
    slug: 'quebec',
    brackets: [
      { min: 0, max: 54345, rate: 0.14 },
      { min: 54345, max: 108680, rate: 0.19 },
      { min: 108680, max: 132245, rate: 0.24 },
      { min: 132245, max: Infinity, rate: 0.2575 },
    ],
    basicPersonalAmount: 18952,
    isQuebec: true,
    notes: 'Quebec residents pay QPP instead of CPP, contribute to QPIP, and receive a 16.5% federal tax abatement. Quebec also files a separate provincial tax return.',
  },
  SK: {
    name: 'Saskatchewan',
    abbreviation: 'SK',
    slug: 'saskatchewan',
    brackets: [
      { min: 0, max: 54532, rate: 0.105 },
      { min: 54532, max: 155805, rate: 0.125 },
      { min: 155805, max: Infinity, rate: 0.145 },
    ],
    basicPersonalAmount: 20381,
  },
  YT: {
    name: 'Yukon',
    abbreviation: 'YT',
    slug: 'yukon',
    brackets: [
      { min: 0, max: 58523, rate: 0.064 },
      { min: 58523, max: 117045, rate: 0.09 },
      { min: 117045, max: 181440, rate: 0.109 },
      { min: 181440, max: 500000, rate: 0.128 },
      { min: 500000, max: Infinity, rate: 0.15 },
    ],
    basicPersonalAmount: 16452,
    employmentAmount: 1501,
  },
};

/**
 * 2027 (calculator year selector): CRA T4127 124th edition, effective January 1, 2027, Tables 8.1 and 8.2, read 2026-12-17
 * (each threshold checked against the KP constants of Table 8.1); Quebec: Finances Québec, Paramètres du régime
 * d'imposition des particuliers pour l'année d'imposition 2027 (December 2026), table 3. British Columbia and Prince
 * Edward Island keep their 2026 brackets and amounts; Ontario's health premium schedule is unchanged.
 */
const B = (a: number[], v: number[]): TaxBracket[] => a.map((min, i) => ({ min, max: a[i + 1] ?? Infinity, rate: v[i] }));
const Y27: Record<string, Partial<ProvinceConfig>> = {
  AB: { brackets: B([0, 62424, 157344, 188813, 251750, 377625], [0.08, 0.1, 0.12, 0.13, 0.14, 0.15]), basicPersonalAmount: 23225 },
  MB: { brackets: B([0, 47000, 100000], [0.108, 0.1275, 0.174]), basicPersonalAmount: 15780 },
  NB: { brackets: B([0, 53693, 107388, 198902], [0.094, 0.14, 0.16, 0.195]), basicPersonalAmount: 14019 },
  NL: { brackets: B([0, 46152, 92303, 164792, 230710, 294734, 589469, 1178938], [0.087, 0.145, 0.158, 0.178, 0.198, 0.208, 0.213, 0.218]), basicPersonalAmount: 15495 },
  NS: { brackets: B([0, 32080, 64160, 100827, 162624], [0.0879, 0.1495, 0.1667, 0.175, 0.21]), basicPersonalAmount: 12350 },
  NT: { brackets: B([0, 54381, 108765, 176827], [0.059, 0.086, 0.122, 0.1405]), basicPersonalAmount: 18672 },
  NU: { brackets: B([0, 57252, 114503, 186156], [0.04, 0.07, 0.09, 0.115]), basicPersonalAmount: 20170 },
  ON: { brackets: B([0, 55023, 110049, 150000, 220000], [0.0505, 0.0915, 0.1116, 0.1216, 0.1316]), basicPersonalAmount: 13261, surtax: { threshold1: 5940, rate1: 0.2, threshold2: 7603, rate2: 0.36 }, ontarioTaxReduction: 306 },
  QC: { brackets: B([0, 56055, 112105, 136410], [0.14, 0.19, 0.24, 0.2575]), basicPersonalAmount: 19549 },
  SK: { brackets: B([0, 55950, 159856], [0.105, 0.125, 0.145]), basicPersonalAmount: 21411 },
  YT: { brackets: B([0, 60044, 120088, 186157, 500000], [0.064, 0.09, 0.109, 0.128, 0.15]), basicPersonalAmount: 16879, employmentAmount: 1540 },
};
export const PROVINCES_2027: Record<string, ProvinceConfig> = Object.fromEntries(
  Object.entries(PROVINCES).map(([k, v]) => [k, { ...v, ...(Y27[k] ?? {}) }]),
);

/** All province codes sorted alphabetically by name */
export const ALL_PROVINCES = Object.keys(PROVINCES).sort((a, b) =>
  PROVINCES[a].name.localeCompare(PROVINCES[b].name)
);

/** Get province by slug */
export function getProvinceBySlug(slug: string): ProvinceConfig | undefined {
  return Object.values(PROVINCES).find((p) => p.slug === slug);
}
