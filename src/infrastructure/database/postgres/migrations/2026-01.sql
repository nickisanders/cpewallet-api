-- Carryover support: reporting-period anchoring.
-- Jurisdiction gets a reference period-start used to derive the current
-- reporting period; UserJurisdiction gets an optional per-CPA override.

ALTER TABLE jurisdiction
  ADD COLUMN IF NOT EXISTS "periodAnchorDate" date;

ALTER TABLE user_jurisdiction
  ADD COLUMN IF NOT EXISTS "periodStartDate" date;

-- Seed Utah's current biennium anchor (period 2025-01-01 .. 2026-12-31).
UPDATE jurisdiction
  SET "periodAnchorDate" = '2025-01-01'
  WHERE code = 'UT' AND "periodAnchorDate" IS NULL;
