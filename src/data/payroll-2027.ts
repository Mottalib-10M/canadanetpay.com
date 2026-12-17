/**
 * Payroll contributions 2027, outside Quebec (official figures only).
 * CPP: CRA, "CPP contribution rates, maximums and exemptions", 2027 row (page modified 2026-11-09).
 * CPP2: YAMPE = 1.14 × YMPE rounded down to the hundred (CPP s. 18.1) = 87,400; rate 4% unchanged.
 * EI: ESDC, Summary of the 2027 Actuarial Report on the EI Premium Rate (2026-09-17).
 * Federal brackets, basic personal amount and Canada employment amount: CRA, "Indexation adjustment for personal
 * income tax and benefit amounts" (2.6% for 2027, page modified 2026-11-26), and T4127 124th edition, Table 8.1.
 * QPP and QPIP: T4127 124th edition (effective 2027-01-01, page of 2026-11-30), Tables 8.3 and 8.8.
 * Base CPP rate 4.75% of 5.75% (T4127 124th ed., factor K2: "C × (0.0475/0.0575)"), read 2026-12-17.
 * Quebec deduction for workers, maximum $1,495 in 2027: Finances Québec, Paramètres du régime d'imposition des
 * particuliers pour l'année d'imposition 2027 (December 2026), table 3, read 2026-12-17.
 */
export const CPP_2027 = { rate: 0.0575, baseRate: 0.0475, exemption: 3500, ympe: 76700, max: 4209.0 };
export const CPP2_2027 = { rate: 0.04, yampe: 87400, max: 428.0 };
export const EI_2027 = { rate: 0.0164, mie: 70800, max: 1161.12, rateQuebec: 0.0129, maxQuebec: 913.32 };
export const QPP_2027 = { rate: 0.063, baseRate: 0.053, ympe: 76700, max: 4611.6 };
/** QPP2: same second ceiling and 4% rate as CPP2 (T4127 124th ed.). */
export const QPP2_2027 = { rate: 0.04, yampe: 87400, max: 428.0 };
export const QC_WORKER_DEDUCTION_MAX_2027 = 1495;
export const QPIP_2027 = { rate: 0.0043, mie: 106000, max: 455.8 };
/** Federal 2027: thresholds where each rate starts; BPA falls from bpaMax to bpaMin between the 29% and 33% thresholds. */
export const FEDERAL_2027 = {
  brackets: [
    { from: 0, rate: 0.14 },
    { from: 60044, rate: 0.205 },
    { from: 120088, rate: 0.26 },
    { from: 186157, rate: 0.29 },
    { from: 265203, rate: 0.33 },
  ],
  bpaMax: 16879,
  bpaMin: 15214,
  canadaEmploymentAmount: 1540,
};

const r2 = (x: number) => Math.round(x * 100) / 100;

export function contributions2027(gross: number) {
  const g = Math.max(0, gross);
  const cpp = Math.min(r2(Math.max(0, Math.min(g, CPP_2027.ympe) - CPP_2027.exemption) * CPP_2027.rate), CPP_2027.max);
  const cpp2 = Math.min(r2(Math.max(0, Math.min(g, CPP2_2027.yampe) - CPP_2027.ympe) * CPP2_2027.rate), CPP2_2027.max);
  const ei = Math.min(r2(Math.min(g, EI_2027.mie) * EI_2027.rate), EI_2027.max);
  return { cpp, cpp2, ei, total: r2(cpp + cpp2 + ei) };
}
