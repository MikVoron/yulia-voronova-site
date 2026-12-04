BEGIN;

ALTER TABLE users ADD COLUMN IF NOT EXISTS profile_name_pending boolean NOT NULL DEFAULT false;
ALTER TABLE users ALTER COLUMN profile_name_pending SET DEFAULT true;

COMMIT;
