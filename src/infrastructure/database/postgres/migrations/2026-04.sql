-- Optional UACPA/society email used for transcript sync when it differs from
-- the account email. Falls back to the account email when null.

ALTER TABLE "user"
  ADD COLUMN IF NOT EXISTS "societyEmail" varchar(254);
