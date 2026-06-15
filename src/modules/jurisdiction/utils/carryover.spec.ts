import {
  computeCompliance,
  CarryoverCertificate,
  CarryoverRules,
} from './carryover';

const UTAH: CarryoverRules = {
  totalCreditsRequired: 80,
  ethicsCreditsRequired: 4,
  reportingPeriodMonths: 24,
  maxCarryoverCredits: 40,
  ethicsCarryoverAllowed: false,
};

const ASOF = new Date('2026-06-03T00:00:00Z');

function cert(
  date: string,
  credits: number,
  isEthics = false,
): CarryoverCertificate {
  return { credits, dateIssued: new Date(`${date}T00:00:00Z`), isEthics };
}

describe('computeCompliance', () => {
  it('derives the current period from the anchor (current period 2025-2026)', () => {
    const r = computeCompliance({
      rules: UTAH,
      anchorDate: '2025-01-01',
      asOf: ASOF,
      certificates: [],
    });
    expect(r.periodStart).toBe('2025-01-01');
    expect(r.periodEnd).toBe('2026-12-31');
    expect(r.priorPeriodStart).toBe('2023-01-01');
    // Inclusive last day of the prior period (day before current period start).
    expect(r.priorPeriodEnd).toBe('2024-12-31');
  });

  it('steps forward from an older anchor to the current period', () => {
    const r = computeCompliance({
      rules: UTAH,
      anchorDate: '2021-01-01',
      asOf: ASOF,
      certificates: [],
    });
    expect(r.periodStart).toBe('2025-01-01');
    expect(r.periodEnd).toBe('2026-12-31');
  });

  it('reports the full requirement when nothing is earned', () => {
    const r = computeCompliance({
      rules: UTAH,
      anchorDate: '2025-01-01',
      asOf: ASOF,
      certificates: [],
    });
    expect(r.earnedThisPeriod).toBe(0);
    expect(r.carriedIn).toBe(0);
    expect(r.remainingCredits).toBe(80);
    expect(r.ethicsRemaining).toBe(4);
    expect(r.projectedCarryOut).toBe(0);
  });

  it('only counts credits earned within the current period', () => {
    const r = computeCompliance({
      rules: UTAH,
      anchorDate: '2025-01-01',
      asOf: ASOF,
      certificates: [
        cert('2025-03-01', 20), // current
        cert('2026-02-01', 10), // current
        cert('2024-06-01', 50), // prior period — must not count as current
      ],
    });
    expect(r.earnedThisPeriod).toBe(30);
    expect(r.remainingCredits).toBe(50);
  });

  it('carries excess from the prior period, capped at maxCarryoverCredits', () => {
    // Prior earned 130 → excess 50 → capped to 40.
    const r = computeCompliance({
      rules: UTAH,
      anchorDate: '2025-01-01',
      asOf: ASOF,
      certificates: [cert('2024-06-01', 130)],
    });
    expect(r.priorPeriodEarned).toBe(130);
    expect(r.carriedIn).toBe(40);
    expect(r.effectiveCredits).toBe(40);
    expect(r.remainingCredits).toBe(40);
  });

  it('carries the exact excess when under the cap', () => {
    const r = computeCompliance({
      rules: UTAH,
      anchorDate: '2025-01-01',
      asOf: ASOF,
      certificates: [cert('2024-06-01', 100)],
    });
    expect(r.carriedIn).toBe(20);
    expect(r.remainingCredits).toBe(60);
  });

  it('does not carry ethics into the ethics requirement when not allowed (Utah)', () => {
    // Prior: 80 general + 10 ethics = 90 total → general excess 10 carries.
    // Ethics requirement must still be met in the current period.
    const r = computeCompliance({
      rules: UTAH,
      anchorDate: '2025-01-01',
      asOf: ASOF,
      certificates: [cert('2024-06-01', 80), cert('2024-07-01', 10, true)],
    });
    expect(r.carriedIn).toBe(10); // ethics still counts toward the TOTAL excess
    expect(r.ethicsRemaining).toBe(4); // but ethics itself does not carry
  });

  it('carries ethics toward the ethics requirement when allowed', () => {
    const rules: CarryoverRules = { ...UTAH, ethicsCarryoverAllowed: true };
    const r = computeCompliance({
      rules,
      anchorDate: '2025-01-01',
      asOf: ASOF,
      certificates: [cert('2024-07-01', 8, true)], // prior ethics 8, req 4 → 4 carries
    });
    expect(r.ethicsRemaining).toBe(0);
  });

  it('projects carry-out from current-period credits, capped', () => {
    const r = computeCompliance({
      rules: UTAH,
      anchorDate: '2025-01-01',
      asOf: ASOF,
      certificates: [cert('2025-05-01', 130)], // earned this period
    });
    expect(r.earnedThisPeriod).toBe(130);
    expect(r.remainingCredits).toBe(0);
    expect(r.projectedCarryOut).toBe(40); // min(40, 130-80)
  });

  it('counts a cert issued on the first day of the current period', () => {
    // Boundary: range is start-inclusive, so 2025-01-01 must count.
    const r = computeCompliance({
      rules: UTAH,
      anchorDate: '2025-01-01',
      asOf: ASOF,
      certificates: [cert('2025-01-01', 10)],
    });
    expect(r.earnedThisPeriod).toBe(10);
  });

  it('excludes a cert issued on the first day of the next period (end-exclusive)', () => {
    // Boundary: range is end-exclusive, so the period-end day (2027-01-01,
    // the next period's start) must NOT count toward this period.
    const r = computeCompliance({
      rules: UTAH,
      anchorDate: '2025-01-01',
      asOf: ASOF,
      certificates: [cert('2027-01-01', 10)],
    });
    expect(r.earnedThisPeriod).toBe(0);
  });

  it('counts a cert on the prior period start but not on the current period start as prior', () => {
    // Prior period is [2023-01-01, 2025-01-01): the boundary day 2025-01-01
    // belongs to the current period, not the prior one.
    const r = computeCompliance({
      rules: UTAH,
      anchorDate: '2025-01-01',
      asOf: ASOF,
      certificates: [cert('2023-01-01', 100), cert('2025-01-01', 5)],
    });
    expect(r.priorPeriodEarned).toBe(100);
    expect(r.earnedThisPeriod).toBe(5);
  });

  it('throws on a malformed anchor date instead of returning garbage', () => {
    expect(() =>
      computeCompliance({
        rules: UTAH,
        anchorDate: 'not-a-date',
        asOf: ASOF,
        certificates: [],
      }),
    ).toThrow(/Invalid date/);
  });

  it('throws on an out-of-range anchor date', () => {
    expect(() =>
      computeCompliance({
        rules: UTAH,
        anchorDate: '2025-02-30',
        asOf: ASOF,
        certificates: [],
      }),
    ).toThrow(/Invalid date/);
  });

  it('honors a per-CPA period-start override', () => {
    // Override starts mid-2025; asOf still inside that 24-mo window.
    const r = computeCompliance({
      rules: UTAH,
      anchorDate: '2025-07-01',
      asOf: ASOF,
      certificates: [],
    });
    expect(r.periodStart).toBe('2025-07-01');
    expect(r.periodEnd).toBe('2027-06-30');
  });
});
