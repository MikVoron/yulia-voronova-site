-- Attach the reviewed photos and publish recipe 107 after all eight WebPs are served.
BEGIN;

DO $publish$
DECLARE
  target_id constant text := 'chicken-breast-lemon-paprika';
  prefix constant text := 'images/recipes/' || target_id || '/' || target_id || '-';
  recipe_before recipes%ROWTYPE;
  recipe_after recipes%ROWTYPE;
  position integer;
  entry jsonb;
  normalized_entry jsonb;
  mapped_steps jsonb;
  expected_photos jsonb;
  expected_text constant text[] := ARRAY[
    'Смешайте оливковое масло, цедру, лимонный сок, копчёную паприку, сушёный чеснок и соль.',
    'Натрите филе маринадом со всех сторон и оставьте в холодильнике минимум на 30 минут. При желании можно мариновать несколько часов или ночь (в этом случае уберите филе в холодильник).',
    'Обжарьте филе на хорошо разогретой сковороде без масла по 2 минуты с каждой стороны до румяной корочки.',
    'Переложите филе на противень, застеленный фольгой.'
  ];
BEGIN
  SELECT * INTO recipe_before FROM recipes WHERE id = target_id FOR UPDATE;
  IF NOT FOUND OR recipe_before.is_published IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'Expected recipe 107 to be an existing draft';
  END IF;
  IF jsonb_typeof(recipe_before.steps) IS DISTINCT FROM 'array'
    OR jsonb_array_length(recipe_before.steps) <> 8 THEN
    RAISE EXCEPTION 'Expected eight preparation steps for recipe 107';
  END IF;
  IF NULLIF(recipe_before.photo, '') IS NOT NULL AND recipe_before.photo <> prefix || 'cover.webp' THEN
    RAISE EXCEPTION 'Existing cover differs from the reviewed cover';
  END IF;

  mapped_steps := recipe_before.steps;
  FOR position IN 3..6 LOOP
    entry := recipe_before.steps->(position - 1);
    normalized_entry := CASE jsonb_typeof(entry)
      WHEN 'string' THEN jsonb_build_object('text', entry)
      ELSE entry
    END;
    IF normalized_entry->>'text' IS DISTINCT FROM expected_text[position - 2] THEN
      RAISE EXCEPTION 'Preparation step % differs from the reviewed text', position;
    END IF;
    expected_photos := CASE position
      WHEN 5 THEN jsonb_build_array(prefix || '5.1.webp', prefix || '5.2.webp')
      ELSE to_jsonb(prefix || position::text || '.webp')
    END;
    IF normalized_entry->'photo' IS NOT NULL
      AND normalized_entry->'photo' NOT IN ('null'::jsonb, 'true'::jsonb, '""'::jsonb)
      AND normalized_entry->'photo' IS DISTINCT FROM expected_photos THEN
      RAISE EXCEPTION 'Existing photo assignment differs for step %', position;
    END IF;
    mapped_steps := jsonb_set(mapped_steps, ARRAY[(position - 1)::text],
      jsonb_set(normalized_entry, '{photo}', expected_photos));
  END LOOP;

  UPDATE recipes SET photo = prefix || 'cover.webp', steps = mapped_steps,
    is_published = true, updated_at = now()
  WHERE id = target_id;
  SELECT * INTO STRICT recipe_after FROM recipes WHERE id = target_id;

  IF (to_jsonb(recipe_before) - ARRAY['photo', 'steps', 'is_published', 'updated_at'])
    IS DISTINCT FROM (to_jsonb(recipe_after) - ARRAY['photo', 'steps', 'is_published', 'updated_at'])
    OR recipe_after.photo IS DISTINCT FROM prefix || 'cover.webp'
    OR recipe_after.is_published IS DISTINCT FROM true
    OR recipe_after.steps IS DISTINCT FROM mapped_steps THEN
    RAISE EXCEPTION 'Unexpected change to the recipe or its preparation steps';
  END IF;
END $publish$;

SELECT id, is_published, photo, steps->2->'photo' AS step_3, steps->3->'photo' AS step_4,
  steps->4->'photo' AS step_5, steps->5->'photo' AS step_6
FROM recipes WHERE id = 'chicken-breast-lemon-paprika';

COMMIT;
