SET LOCAL lock_timeout = '5s';
ALTER TABLE public.recipes ADD COLUMN IF NOT EXISTS seo_description text;
