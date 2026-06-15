/**
 * Pure CPE carryover / compliance math. No DB or framework deps so it can be
 * unit-tested in isolation.
 *
 * Model (MVP, validated against Utah):
 *  - A reporting period is `reportingPeriodMonths` long, anchored at a start
 *    date (jurisdiction default or per-CPA override). The "current" period is
 *    the one containing `asOf`.
 *  - Carryover = credits earned in the immediately prior completed period that
 *    exceed `totalCreditsRequired`, capped at `maxCarryoverCredits`. Carried-in
 *    credits count only toward the next period's TOTAL requirement.
 *  - Ethics is tracked separately and must be earned within the period unless
 *    `ethicsCarryoverAllowed` is true (Utah = false, so ethics never carries).
 *  - `projectedCarryOut` is based on credits earned in the current period only
 *    (carried-in credits don't re-carry), capped at `maxCarryoverCredits`.
 */

export interface CarryoverRules {
  totalCreditsRequired: number;
  ethicsCreditsRequired: number;
  reportingPeriodMonths: number;
  maxCarryoverCredits: number;
  ethicsCarryoverAllowed: boolean;
}

export interface CarryoverCertificate {
  credits: number;
  dateIssued: Date;
  isEthics: boolean;
}

export interface ComplianceResult {
  periodStart: string; // inclusive, YYYY-MM-DD
  periodEnd: string; // inclusive last day, YYYY-MM-DD
  totalCreditsRequired: number;
  earnedThisPeriod: number;
  carriedIn: number;
  effectiveCredits: number; // earnedThisPeriod + carriedIn
  remainingCredits: number;
  ethicsRequired: number;
  ethicsEarnedThisPeriod: number;
  ethicsRemaining: number;
  projectedCarryOut: number;
  priorPeriodStart: string;
  priorPeriodEnd: string;
  priorPeriodEarned: number;
}

/** Add months in UTC, clamping day-of-month overflow (e.g. Jan 31 + 1mo). */
function addMonths(date: Date, months: number): Date {
  const d = new Date(date.getTime());
  // targetMonth may be negative or >11; Date.UTC intentionally rolls the year
  // over to the correct value (e.g. month -1 → December of the prior year).
  const targetMonth = d.getUTCMonth() + months;
  const result = new Date(
    Date.UTC(d.getUTCFullYear(), targetMonth, 1, 0, 0, 0, 0),
  );
  // Clamp to the last valid day of the target month.
  const lastDay = new Date(
    Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0),
  ).getUTCDate();
  result.setUTCDate(Math.min(d.getUTCDate(), lastDay));
  return result;
}

/**
 * Parse a YYYY-MM-DD (or Date) into a UTC midnight Date. Throws on a malformed
 * or out-of-range value so a bad anchor surfaces loudly instead of silently
 * producing NaN-based date arithmetic and garbage compliance results.
 */
export function toUtcDate(value: string | Date): Date {
  let result: Date;
  if (value instanceof Date) {
    result = new Date(
      Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()),
    );
  } else {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!match) {
      throw new Error(`Invalid date "${value}": expected YYYY-MM-DD`);
    }
    const [, y, m, d] = match;
    const yy = Number(y);
    const mm = Number(m);
    const dd = Number(d);
    result = new Date(Date.UTC(yy, mm - 1, dd));
    // Date.UTC rolls out-of-range days over (Feb 30 → Mar 2); reject those by
    // checking the constructed date reads back to the same components.
    if (
      result.getUTCFullYear() !== yy ||
      result.getUTCMonth() !== mm - 1 ||
      result.getUTCDate() !== dd
    ) {
      throw new Error(`Invalid date "${value}": out of range`);
    }
  }
  if (Number.isNaN(result.getTime())) {
    throw new Error(`Invalid date "${String(value)}"`);
  }
  return result;
}

function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Find the period [start, end) that contains `asOf`, stepping from `anchor`. */
function findCurrentPeriodStart(
  anchor: Date,
  months: number,
  asOf: Date,
): Date {
  let start = new Date(anchor.getTime());
  // Step forward while the period ends on/before asOf.
  while (addMonths(start, months).getTime() <= asOf.getTime()) {
    start = addMonths(start, months);
  }
  // Step backward if anchor is in the future relative to asOf.
  while (start.getTime() > asOf.getTime()) {
    start = addMonths(start, -months);
  }
  return start;
}

function sumInRange(
  certs: CarryoverCertificate[],
  start: Date,
  endExclusive: Date,
  onlyEthics = false,
): number {
  return certs.reduce((sum, c) => {
    const t = toUtcDate(c.dateIssued).getTime();
    const inRange = t >= start.getTime() && t < endExclusive.getTime();
    if (!inRange) return sum;
    if (onlyEthics && !c.isEthics) return sum;
    return sum + Number(c.credits);
  }, 0);
}

export function computeCompliance(params: {
  rules: CarryoverRules;
  anchorDate: string | Date;
  asOf?: Date;
  certificates: CarryoverCertificate[];
}): ComplianceResult {
  const { rules, certificates } = params;
  const months = rules.reportingPeriodMonths;
  const totalRequired = Number(rules.totalCreditsRequired);
  const ethicsRequired = Number(rules.ethicsCreditsRequired);
  const maxCarryover = Number(rules.maxCarryoverCredits);

  const anchor = toUtcDate(params.anchorDate);
  const asOf = params.asOf ? toUtcDate(params.asOf) : toUtcDate(new Date());

  const periodStart = findCurrentPeriodStart(anchor, months, asOf);
  const periodEndExclusive = addMonths(periodStart, months);
  const priorStart = addMonths(periodStart, -months);

  // Prior completed period → carryover into the current period.
  const priorEarned = sumInRange(certificates, priorStart, periodStart);
  const priorExcess = Math.max(0, priorEarned - totalRequired);
  const carriedIn = Math.min(priorExcess, maxCarryover);

  // Current period.
  const earnedThisPeriod = sumInRange(
    certificates,
    periodStart,
    periodEndExclusive,
  );
  const ethicsEarnedThisPeriod = sumInRange(
    certificates,
    periodStart,
    periodEndExclusive,
    true,
  );

  // Ethics carry-in only when the jurisdiction allows it.
  let ethicsCarriedIn = 0;
  if (rules.ethicsCarryoverAllowed) {
    const priorEthicsEarned = sumInRange(
      certificates,
      priorStart,
      periodStart,
      true,
    );
    ethicsCarriedIn = Math.max(0, priorEthicsEarned - ethicsRequired);
  }

  const effectiveCredits = earnedThisPeriod + carriedIn;
  const remainingCredits = Math.max(0, totalRequired - effectiveCredits);
  const ethicsRemaining = Math.max(
    0,
    ethicsRequired - (ethicsEarnedThisPeriod + ethicsCarriedIn),
  );

  const projectedCarryOut = Math.min(
    maxCarryover,
    Math.max(0, earnedThisPeriod - totalRequired),
  );

  // Inclusive last day of the current period (end-exclusive minus one day).
  const periodEndInclusive = new Date(
    periodEndExclusive.getTime() - 24 * 60 * 60 * 1000,
  );

  return {
    periodStart: isoDate(periodStart),
    periodEnd: isoDate(periodEndInclusive),
    totalCreditsRequired: totalRequired,
    earnedThisPeriod,
    carriedIn,
    effectiveCredits,
    remainingCredits,
    ethicsRequired,
    ethicsEarnedThisPeriod,
    ethicsRemaining,
    projectedCarryOut,
    priorPeriodStart: isoDate(priorStart),
    // Inclusive last day of the prior period (the day before the current
    // period starts), matching the inclusive convention used by periodEnd.
    priorPeriodEnd: isoDate(
      new Date(periodStart.getTime() - 24 * 60 * 60 * 1000),
    ),
    priorPeriodEarned: priorEarned,
  };
}
