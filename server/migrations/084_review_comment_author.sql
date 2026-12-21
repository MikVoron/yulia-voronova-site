BEGIN;
-- NULL preserves the historical automatic attribution of Yulia's account.
ALTER TABLE review_comments ADD COLUMN IF NOT EXISTS as_author BOOLEAN;
COMMIT;
