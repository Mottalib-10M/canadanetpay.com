/**
 * Canadian Tax Engine, Pure calculation functions for federal + provincial taxes
 *
 * All functions are pure, side-effect-free, and operate on annual figures.
 * Sources: CRA, Revenu Québec, provincial finance ministries.
 */

import {
  FEDERAL_BRACKETS,
  FEDERAL_LOWEST_RATE,
  BASIC_PERSONAL_AMOUNT,
  BPA_CLAWBACK_THRESHOLD,
  BPA_CLAWBACK_FULL,
  BPA_MINIMUM,
  CPP_RATE,
  CPP_EXEMPTION,
  CPP_MAX_PENSIONABLE_EARNINGS,
  CPP_MAX_CONTRIBUTION,
  CPP2_RATE,
  CPP2_MAX_PENSIONABLE_EARNINGS,
  CPP2_MAX_CONTRIBUTION,
  EI_RATE,
  EI_MAX_INSURABLE_EARNINGS,
  EI_MAX_CONTRIBUTION,
  QPP_RATE,
  QPP_EXEMPTION,
  QPP_MAX_PENSIONABLE_EARNINGS,
  QPP_MAX_CONTRIBUTION,
  QPP2_RATE,
  QPP2_MAX_PENSIONABLE_EARNINGS,
  QPP2_MAX_CONTRIBUTION,
  QPIP_RATE,
  QPIP_MAX_INSURABLE_EARNINGS,
  QPIP_MAX_CONTRIBUTION,
  EI_RATE_QUEBEC,
  EI_MAX_CONTRIBUTION_QUEBEC,
  QUEBEC_ABATEMENT,
  CANADA_EMPLOYMENT_AMOUNT,
  CPP_BASE_RATE,
  QPP_BASE_RATE,
  QC_WORKER_DEDUCTION_RATE,
  QC_WORKER_DEDUCTION_MAX,
  PAY_PERIODS,
  type PayFrequency,
  type TaxBracket,
} from '../data/federal-tax-2025';

import { PROVINCES, PROVINCES_2027, type ProvinceConfig } from '../data/provinces';
import { CPP_2027, CPP2_2027, EI_2027, QPP_2027, QPP2_2027, QPIP_2027, FEDERAL_2027, QC_WORKER_DEDUCTION_MAX_2027 } from '../data/payroll-2027';

// ─── Tax year ───────────────────────────────────────────────────────────────
// 2026 is the default everywhere; 2027 is chosen in the salary calculator (official 2027 figures, see payroll-2027.ts
// and PROVINCES_2027). One parameter set per year, same formulas.

export type TaxYear = 2026 | 2027;
export const TAX_YEARS: TaxYear[] = [2026, 2027];
/** Year a calculator opens on: 2027 from January 1, 2027 (visitor's clock), all 2027 tables being official. */
export const defaultTaxYear = (now: Date = new Date()): TaxYear => (now.getFullYear() >= 2027 ? 2027 : 2026);
const fb = FEDERAL_2027.brackets;
const PARAMS = {
  2026: {
    fed: FEDERAL_BRACKETS, bpa: BASIC_PERSONAL_AMOUNT, bpaFrom: BPA_CLAWBACK_THRESHOLD, bpaTo: BPA_CLAWBACK_FULL, bpaMin: BPA_MINIMUM, cea: CANADA_EMPLOYMENT_AMOUNT,
    cpp: { rate: CPP_RATE, base: CPP_BASE_RATE, exemption: CPP_EXEMPTION, ympe: CPP_MAX_PENSIONABLE_EARNINGS, max: CPP_MAX_CONTRIBUTION },
    cpp2: { rate: CPP2_RATE, yampe: CPP2_MAX_PENSIONABLE_EARNINGS, max: CPP2_MAX_CONTRIBUTION },
    qpp: { rate: QPP_RATE, base: QPP_BASE_RATE, exemption: QPP_EXEMPTION, ympe: QPP_MAX_PENSIONABLE_EARNINGS, max: QPP_MAX_CONTRIBUTION },
    qpp2: { rate: QPP2_RATE, yampe: QPP2_MAX_PENSIONABLE_EARNINGS, max: QPP2_MAX_CONTRIBUTION },
    ei: { rate: EI_RATE, mie: EI_MAX_INSURABLE_EARNINGS, max: EI_MAX_CONTRIBUTION, rateQc: EI_RATE_QUEBEC, maxQc: EI_MAX_CONTRIBUTION_QUEBEC },
    qpip: { rate: QPIP_RATE, mie: QPIP_MAX_INSURABLE_EARNINGS, max: QPIP_MAX_CONTRIBUTION },
    qcWorkerMax: QC_WORKER_DEDUCTION_MAX, prov: PROVINCES,
  },
  2027: {
    fed: fb.map((b, i) => ({ min: b.from, max: fb[i + 1]?.from ?? Infinity, rate: b.rate })), bpa: FEDERAL_2027.bpaMax, bpaFrom: fb[3].from, bpaTo: fb[4].from, bpaMin: FEDERAL_2027.bpaMin, cea: FEDERAL_2027.canadaEmploymentAmount,
    cpp: { rate: CPP_2027.rate, base: CPP_2027.baseRate, exemption: CPP_2027.exemption, ympe: CPP_2027.ympe, max: CPP_2027.max },
    cpp2: { rate: CPP2_2027.rate, yampe: CPP2_2027.yampe, max: CPP2_2027.max },
    qpp: { rate: QPP_2027.rate, base: QPP_2027.baseRate, exemption: CPP_2027.exemption, ympe: QPP_2027.ympe, max: QPP_2027.max },
    qpp2: { rate: QPP2_2027.rate, yampe: QPP2_2027.yampe, max: QPP2_2027.max },
    ei: { rate: EI_2027.rate, mie: EI_2027.mie, max: EI_2027.max, rateQc: EI_2027.rateQuebec, maxQc: EI_2027.maxQuebec },
    qpip: { rate: QPIP_2027.rate, mie: QPIP_2027.mie, max: QPIP_2027.max },
    qcWorkerMax: QC_WORKER_DEDUCTION_MAX_2027, prov: PROVINCES_2027,
  },
} as const;
const P = (year: TaxYear = 2026) => PARAMS[year];

// ─── Types ──────────────────────────────────────────────────────────────────

export interface CalculatorInput {
  grossAnnual: number;
  provinceCode: string;
  payFrequency: PayFrequency;
  rrspContribution?: number;
  _skipMarginal?: boolean;
  /** Tax year, 2026 by default. */
  year?: TaxYear;
}

export interface TaxBandBreakdown {
  name: string;
  rate: number;
  taxableAmount: number;
  tax: number;
}

export interface CalculationResult {
  grossAnnual: number;
  federalTaxableIncome: number;
  federalIncomeTax: number;
  federalBands: TaxBandBreakdown[];
  cpp: number;
  cpp2: number;
  ei: number;
  qpip: number;
  provincialTax: number;
  provinceName: string;
  ontarioHealthPremium: number;
  totalDeductions: number;
  netAnnual: number;
  netMonthly: number;
  netBiWeekly: number;
  netWeekly: number;
  effectiveTaxRate: number;
  marginalTaxRate: number;
  payPerPeriod: number;
  payFrequency: PayFrequency;
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function calcBrackets(taxableIncome: number, brackets: TaxBracket[]): { total: number; bands: TaxBandBreakdown[] } {
  let total = 0;
  const bands: TaxBandBreakdown[] = [];

  for (const bracket of brackets) {
    if (taxableIncome <= bracket.min) break;
    const taxableInBracket = Math.min(taxableIncome, bracket.max) - bracket.min;
    const tax = taxableInBracket * bracket.rate;
    if (taxableInBracket > 0) {
      bands.push({
        name: '',
        rate: bracket.rate,
        taxableAmount: round2(taxableInBracket),
        tax: round2(tax),
      });
      total += tax;
    }
  }

  return { total: round2(total), bands };
}

// ─── Net income (line 23600) ─────────────────────────────────────────────────
// Gross minus RRSP, minus the additional CPP/QPP contributions (first additional part and
// CPP2/QPP2), which are deducted from income rather than credited (T4127, factor F5).
// Correction 2026-10-31 (audit of 2026-10-28): these were not deducted.

function contributionSplit(grossAnnual: number, isQuebec: boolean, year: TaxYear = 2026) {
  const pension = calculateCPPContribution(grossAnnual, isQuebec, year);
  const pp = isQuebec ? P(year).qpp : P(year).cpp;
  const fullRate = pp.rate;
  const baseRate = pp.base;
  const base = round2(pension.cpp * (baseRate / fullRate));
  const enhanced = round2(pension.cpp - base + pension.cpp2);
  const ei = calculateEIContribution(grossAnnual, isQuebec, year);
  return { base, enhanced, ei: ei.ei, qpip: ei.qpip };
}

export function netIncome(grossAnnual: number, provinceCode: string, rrspContribution: number = 0, year: TaxYear = 2026): number {
  const isQuebec = PROVINCES[provinceCode]?.isQuebec ?? false;
  return round2(Math.max(0, grossAnnual - rrspContribution - contributionSplit(grossAnnual, isQuebec, year).enhanced));
}

// ─── Basic Personal Amount (with high-income clawback) ──────────────────────

function getEffectiveBPA(netInc: number, year: TaxYear = 2026): number {
  const p = P(year);
  if (netInc <= p.bpaFrom) return p.bpa;
  if (netInc >= p.bpaTo) return p.bpaMin;
  const reduction = ((netInc - p.bpaFrom) / (p.bpaTo - p.bpaFrom)) * (p.bpa - p.bpaMin);
  return round2(p.bpa - reduction);
}

// ─── Federal Income Tax ─────────────────────────────────────────────────────

export function calculateFederalTax(
  grossAnnual: number,
  provinceCode: string,
  rrspContribution: number = 0,
  year: TaxYear = 2026,
): { total: number; taxableIncome: number; bands: TaxBandBreakdown[] } {
  const province = PROVINCES[provinceCode];
  const isQuebec = province?.isQuebec ?? false;
  const split = contributionSplit(grossAnnual, isQuebec, year);
  const taxableIncome = netIncome(grossAnnual, provinceCode, rrspContribution, year);
  const { total: grossTax, bands } = calcBrackets(taxableIncome, P(year).fed);

  // Non-refundable credits at the lowest federal rate (14% in 2026):
  // basic personal amount, base CPP/QPP, EI and QPIP premiums, Canada employment amount
  const credits =
    getEffectiveBPA(taxableIncome, year) +
    split.base + split.ei + split.qpip +
    Math.min(grossAnnual, P(year).cea);
  let federalTax = Math.max(0, grossTax - round2(credits * FEDERAL_LOWEST_RATE));

  // Quebec abatement
  if (isQuebec) {
    federalTax = round2(federalTax * (1 - QUEBEC_ABATEMENT));
  }

  return { total: round2(federalTax), taxableIncome: round2(taxableIncome), bands };
}

// ─── CPP / QPP ──────────────────────────────────────────────────────────────

export function calculateCPPContribution(grossAnnual: number, isQuebec: boolean = false, year: TaxYear = 2026): { cpp: number; cpp2: number; total: number } {
  const p = P(year);
  if (isQuebec) {
    // QPP
    const qppEarnings = Math.min(grossAnnual, p.qpp.ympe) - p.qpp.exemption;
    const qpp = qppEarnings > 0 ? Math.min(round2(qppEarnings * p.qpp.rate), p.qpp.max) : 0;

    // QPP2
    const qpp2Earnings = Math.min(grossAnnual, p.qpp2.yampe) - p.qpp.ympe;
    const qpp2 = qpp2Earnings > 0 ? Math.min(round2(qpp2Earnings * p.qpp2.rate), p.qpp2.max) : 0;

    return { cpp: qpp, cpp2: qpp2, total: round2(qpp + qpp2) };
  }

  // CPP
  const cppEarnings = Math.min(grossAnnual, p.cpp.ympe) - p.cpp.exemption;
  const cpp = cppEarnings > 0 ? Math.min(round2(cppEarnings * p.cpp.rate), p.cpp.max) : 0;

  // CPP2
  const cpp2Earnings = Math.min(grossAnnual, p.cpp2.yampe) - p.cpp.ympe;
  const cpp2 = cpp2Earnings > 0 ? Math.min(round2(cpp2Earnings * p.cpp2.rate), p.cpp2.max) : 0;

  return { cpp, cpp2, total: round2(cpp + cpp2) };
}

// ─── EI / QPIP ─────────────────────────────────────────────────────────────

export function calculateEIContribution(grossAnnual: number, isQuebec: boolean = false, year: TaxYear = 2026): { ei: number; qpip: number; total: number } {
  const p = P(year);
  if (isQuebec) {
    const eiEarnings = Math.min(grossAnnual, p.ei.mie);
    const ei = Math.min(round2(eiEarnings * p.ei.rateQc), p.ei.maxQc);

    const qpipEarnings = Math.min(grossAnnual, p.qpip.mie);
    const qpip = Math.min(round2(qpipEarnings * p.qpip.rate), p.qpip.max);

    return { ei, qpip, total: round2(ei + qpip) };
  }

  const eiEarnings = Math.min(grossAnnual, p.ei.mie);
  const ei = Math.min(round2(eiEarnings * p.ei.rate), p.ei.max);

  return { ei, qpip: 0, total: ei };
}

// ─── Provincial Income Tax ──────────────────────────────────────────────────

export function calculateProvincialTax(grossAnnual: number, provinceCode: string, rrspContribution: number = 0, year: TaxYear = 2026): number {
  const province = P(year).prov[provinceCode];
  if (!province) return 0;
  const isQuebec = province.isQuebec ?? false;
  const split = contributionSplit(grossAnnual, isQuebec, year);
  const lowestRate = province.brackets[0].rate;

  if (isQuebec) {
    // Quebec: deduction for workers (6%, max $1,450 in 2026) and additional QPP deducted from income;
    // basic personal amount credited at 14%. No credit for QPP, EI or QPIP in Quebec.
    const workerDeduction = Math.min(grossAnnual * QC_WORKER_DEDUCTION_RATE, P(year).qcWorkerMax);
    const taxable = Math.max(0, netIncome(grossAnnual, provinceCode, rrspContribution, year) - workerDeduction);
    const { total } = calcBrackets(taxable, province.brackets);
    return round2(Math.max(0, total - province.basicPersonalAmount * lowestRate));
  }

  const taxableIncome = netIncome(grossAnnual, provinceCode, rrspContribution, year);
  const { total: grossProvTax } = calcBrackets(taxableIncome, province.brackets);

  // Credits at the lowest provincial rate: basic personal amount, base CPP and EI (T4127 K1P, K2P),
  // territorial employment amount where it exists (Yukon)
  const credits =
    province.basicPersonalAmount + split.base + split.ei +
    (province.employmentAmount ? Math.min(grossAnnual, province.employmentAmount) : 0);
  let provTax = Math.max(0, grossProvTax - round2(credits * lowestRate));

  // Ontario surtax
  if (province.surtax) {
    const { threshold1, rate1, threshold2, rate2 } = province.surtax;
    let surtax = 0;
    if (provTax > threshold1) {
      surtax += (provTax - threshold1) * rate1;
    }
    if (provTax > threshold2 && rate2 > 0) {
      surtax += (provTax - threshold2) * rate2;
    }
    provTax = round2(provTax + surtax);
  }

  // Ontario tax reduction: lesser of the tax and (2 x basic amount - tax)
  if (province.ontarioTaxReduction) {
    const reduction = Math.max(0, Math.min(provTax, 2 * province.ontarioTaxReduction - provTax));
    provTax = round2(provTax - reduction);
  }

  // BC-style low-income tax reduction, phased out above a net-income threshold
  if (province.lowIncomeReduction) {
    const { max, threshold, rate } = province.lowIncomeReduction;
    const reduction = Math.max(0, max - Math.max(0, taxableIncome - threshold) * rate);
    provTax = round2(Math.max(0, provTax - reduction));
  }

  return round2(provTax);
}

// ─── Ontario Health Premium ─────────────────────────────────────────────────

export function calculateOntarioHealthPremium(grossAnnual: number): number {
  if (grossAnnual <= 20000) return 0;
  if (grossAnnual <= 25000) return round2((grossAnnual - 20000) * 0.06);
  if (grossAnnual <= 36000) return 300;
  if (grossAnnual <= 38500) return round2(300 + (grossAnnual - 36000) * 0.06);
  if (grossAnnual <= 48000) return 450;
  if (grossAnnual <= 48600) return round2(450 + (grossAnnual - 48000) * 0.25);
  if (grossAnnual <= 72000) return 600;
  if (grossAnnual <= 72600) return round2(600 + (grossAnnual - 72000) * 0.25);
  if (grossAnnual <= 200000) return 750;
  if (grossAnnual <= 200600) return round2(750 + (grossAnnual - 200000) * 0.25);
  return 900;
}

// ─── Main Calculator ────────────────────────────────────────────────────────

export function calculateTakeHome(input: CalculatorInput): CalculationResult {
  const {
    grossAnnual,
    provinceCode,
    payFrequency,
    rrspContribution = 0,
    year = 2026,
  } = input;

  const province = PROVINCES[provinceCode];
  const isQuebec = province?.isQuebec ?? false;

  // Federal income tax
  const federal = calculateFederalTax(grossAnnual, provinceCode, rrspContribution, year);

  // CPP/QPP
  const cppResult = calculateCPPContribution(grossAnnual, isQuebec, year);

  // EI/QPIP
  const eiResult = calculateEIContribution(grossAnnual, isQuebec, year);

  // Provincial tax
  const provincialTax = calculateProvincialTax(grossAnnual, provinceCode, rrspContribution, year);

  // Ontario Health Premium
  const ontarioHP = province?.healthPremium ? calculateOntarioHealthPremium(federal.taxableIncome) : 0;

  // Total deductions
  const totalDeductions = round2(
    federal.total + cppResult.total + eiResult.total + provincialTax + ontarioHP + rrspContribution
  );

  // Net
  const netAnnual = round2(grossAnnual - totalDeductions);
  const netMonthly = round2(netAnnual / 12);
  const netBiWeekly = round2(netAnnual / 26);
  const netWeekly = round2(netAnnual / 52);

  const periods = PAY_PERIODS[payFrequency].periods;
  const payPerPeriod = round2(netAnnual / periods);

  // Effective rate (taxes only, not RRSP)
  const totalTax = federal.total + cppResult.total + eiResult.total + provincialTax + ontarioHP;
  const effectiveTaxRate = grossAnnual > 0 ? round2((totalTax / grossAnnual) * 100) : 0;

  // Marginal rate
  const marginalTaxRate = input._skipMarginal
    ? 0
    : calculateMarginalRate(grossAnnual, provinceCode, payFrequency, rrspContribution, year);

  return {
    grossAnnual,
    federalTaxableIncome: federal.taxableIncome,
    federalIncomeTax: federal.total,
    federalBands: federal.bands,
    cpp: cppResult.cpp,
    cpp2: cppResult.cpp2,
    ei: eiResult.ei,
    qpip: eiResult.qpip,
    provincialTax,
    provinceName: province?.name ?? 'Unknown',
    ontarioHealthPremium: ontarioHP,
    totalDeductions,
    netAnnual,
    netMonthly,
    netBiWeekly,
    netWeekly,
    effectiveTaxRate,
    marginalTaxRate,
    payPerPeriod,
    payFrequency,
  };
}

// ─── Marginal Rate ──────────────────────────────────────────────────────────

function calculateMarginalRate(
  grossAnnual: number,
  provinceCode: string,
  payFrequency: PayFrequency,
  rrspContribution: number,
  year: TaxYear = 2026,
): number {
  const r1 = calculateTakeHome({
    grossAnnual, provinceCode, payFrequency, rrspContribution, _skipMarginal: true, year,
  });
  const r2 = calculateTakeHome({
    grossAnnual: grossAnnual + 1, provinceCode, payFrequency, rrspContribution, _skipMarginal: true, year,
  });

  const additionalTax =
    (r2.federalIncomeTax + r2.cpp + r2.cpp2 + r2.ei + r2.qpip + r2.provincialTax + r2.ontarioHealthPremium) -
    (r1.federalIncomeTax + r1.cpp + r1.cpp2 + r1.ei + r1.qpip + r1.provincialTax + r1.ontarioHealthPremium);

  return round2(additionalTax * 100);
}

// ─── Reverse Calculator (Net → Gross) ────────────────────────────────────────

export function calculateRequiredGross(
  targetNet: number,
  provinceCode: string,
  payFrequency: PayFrequency = 'annual',
  rrspContribution: number = 0,
): number {
  let low = targetNet;
  let high = targetNet * 3;
  const tolerance = 0.50;

  for (let i = 0; i < 100; i++) {
    const mid = (low + high) / 2;
    const result = calculateTakeHome({
      grossAnnual: mid, provinceCode, payFrequency, rrspContribution,
    });

    if (Math.abs(result.netAnnual - targetNet) < tolerance) {
      return Math.ceil(mid);
    }

    if (result.netAnnual < targetNet) {
      low = mid;
    } else {
      high = mid;
    }
  }

  return Math.ceil((low + high) / 2);
}

// ─── Bonus Calculator ───────────────────────────────────────────────────────

export interface BonusResult {
  bonusGross: number;
  bonusFederalTax: number;
  bonusCPP: number;
  bonusEI: number;
  bonusProvincialTax: number;
  bonusNet: number;
}

export function calculateBonus(
  salary: number,
  bonus: number,
  provinceCode: string,
): BonusResult {
  const totalComp = salary + bonus;
  const province = PROVINCES[provinceCode];
  const isQuebec = province?.isQuebec ?? false;

  // Federal marginal tax on bonus
  const fedOnTotal = calculateFederalTax(totalComp, provinceCode).total;
  const fedOnSalary = calculateFederalTax(salary, provinceCode).total;
  const bonusFederalTax = round2(fedOnTotal - fedOnSalary);

  // CPP on bonus
  const cppOnTotal = calculateCPPContribution(totalComp, isQuebec).total;
  const cppOnSalary = calculateCPPContribution(salary, isQuebec).total;
  const bonusCPP = round2(cppOnTotal - cppOnSalary);

  // EI on bonus
  const eiOnTotal = calculateEIContribution(totalComp, isQuebec).total;
  const eiOnSalary = calculateEIContribution(salary, isQuebec).total;
  const bonusEI = round2(eiOnTotal - eiOnSalary);

  // Provincial tax on bonus
  const provOnTotal = calculateProvincialTax(totalComp, provinceCode);
  const provOnSalary = calculateProvincialTax(salary, provinceCode);
  const bonusProvincialTax = round2(provOnTotal - provOnSalary);

  const bonusNet = round2(bonus - bonusFederalTax - bonusCPP - bonusEI - bonusProvincialTax);

  return { bonusGross: bonus, bonusFederalTax, bonusCPP, bonusEI, bonusProvincialTax, bonusNet };
}

// ─── Hourly / Salary Conversions ─────────────────────────────────────────────

export function hourlyToAnnual(hourly: number, hoursPerWeek: number = 40): number {
  return round2(hourly * hoursPerWeek * 52);
}

export function annualToHourly(annual: number, hoursPerWeek: number = 40): number {
  return round2(annual / (hoursPerWeek * 52));
}
