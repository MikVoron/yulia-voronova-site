BEGIN;
CREATE TABLE IF NOT EXISTS belgrade_promo_phrases (
  phrase_key text PRIMARY KEY,
  phrase text NOT NULL,
  label text NOT NULL,
  percent integer NOT NULL CHECK (percent BETWEEN 1 AND 100),
  enabled boolean NOT NULL DEFAULT true
);
INSERT INTO belgrade_promo_phrases (phrase_key, phrase, label, percent)
VALUES ('привет, мы из тредс', 'Привет, мы из Тредс!', 'Скидка из Threads', 10)
ON CONFLICT DO NOTHING;
GRANT SELECT, INSERT, UPDATE ON belgrade_promo_phrases TO smartplate;
ALTER TABLE belgrade_shop_orders ADD COLUMN IF NOT EXISTS promo_label text;
COMMIT;
