-- Public profile sharing: opt-in, unguessable share token on the user.
-- Null = sharing disabled. (Postgres treats NULLs as distinct, so the unique
-- constraint still allows many users with no token.)

ALTER TABLE "user"
  ADD COLUMN IF NOT EXISTS "publicShareToken" varchar;

CREATE UNIQUE INDEX IF NOT EXISTS "UQ_user_publicShareToken"
  ON "user" ("publicShareToken")
  WHERE "publicShareToken" IS NOT NULL;
