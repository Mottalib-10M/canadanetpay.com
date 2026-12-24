import { describe, it, expect } from 'vitest';
import { contributions2027 } from '../data/payroll-2027';

// Official 2027 maximums: CRA (CPP 4,209.00), ESDC (EI 1,161.12), CPP2 (87,400 − 76,700) × 4 % = 428.
describe('payroll contributions 2027 (outside Quebec)', () => {
  it('reaches the official maximums at high salaries', () => {
    const c = contributions2027(150000);
    expect(c.cpp).toBe(4209);
    expect(c.cpp2).toBe(428);
    expect(c.ei).toBe(1161.12);
    expect(c.total).toBe(5798.12);
  });
  it('applies the $3,500 exemption and the 5.75 % rate below the ceiling', () => {
    const c = contributions2027(50000);
    expect(c.cpp).toBe(2673.75);
    expect(c.cpp2).toBe(0);
    expect(c.ei).toBe(820);
  });
  it('pays nothing on a zero salary', () => {
    expect(contributions2027(0).total).toBe(0);
  });
});

/* Calculator year 2027 (T4127 124th edition, Finances Québec 2027). Ontario, $60,000, worked by hand:
 * CPP (60,000 - 3,500) x 5.75% = 3,248.75, base part 56,500 x 4.75% = 2,683.75, first additional 565.00 deducted;
 * EI 60,000 x 1.64% = 984.00; net income 59,435.
 * Federal: 59,435 x 14% = 8,320.90 - (16,879 + 2,683.75 + 984 + 1,540) x 14% = 3,092.15 -> 5,228.75.
 * Ontario: 55,023 x 5.05% + 4,412 x 9.15% = 3,182.36 - (13,261 + 2,683.75 + 984) x 5.05% = 854.90 -> 2,327.46,
 * no surtax (under 5,940), no reduction (2 x 306 < tax); health premium 600. Net 60,000 - 12,388.96 = 47,611.04. */
import { calculateTakeHome as TH } from './tax-engine-ca';
describe('salary calculator, year 2027', () => {
  it('Ontario $60,000 matches the hand calculation', () => {
    const r = TH({ grossAnnual: 60000, provinceCode: 'ON', payFrequency: 'annual', year: 2027 });
    expect(r.cpp).toBe(3248.75);
    expect(r.ei).toBe(984);
    expect(r.federalIncomeTax).toBe(5228.75);
    expect(r.provincialTax).toBe(2327.46);
    expect(r.ontarioHealthPremium).toBe(600);
    expect(r.netAnnual).toBe(47611.04);
  });
  it('2026 stays the default and differs from 2027', () => {
    const a = TH({ grossAnnual: 60000, provinceCode: 'ON', payFrequency: 'annual' });
    const b = TH({ grossAnnual: 60000, provinceCode: 'ON', payFrequency: 'annual', year: 2026 });
    expect(a.netAnnual).toBe(b.netAnnual);
    expect(a.netAnnual).not.toBe(47611.04);
  });
});

import { defaultTaxYear } from './tax-engine-ca';
describe('default tax year switches on January 1, 2027', () => {
  it('2026 until December 31, 2026, 2027 from January 1, 2027', () => {
    expect(defaultTaxYear(new Date(2026, 11, 31, 23, 59))).toBe(2026);
    expect(defaultTaxYear(new Date(2027, 0, 1, 0, 0))).toBe(2027);
  });
});
