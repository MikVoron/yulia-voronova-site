-- Attach the seven reviewed images to the existing draft.
BEGIN;

DO $attach$
DECLARE
  recipe_id constant text := 'side-green-buckwheat-vegetable-prep';
  prefix constant text := 'images/recipes/' || recipe_id || '/' || recipe_id || '-';
  current_recipe recipes%ROWTYPE;
  mapped_steps jsonb;
  expected_text constant jsonb := $text$[
    "Положите замороженный овощной кубик в сотейник или глубокую сковороду, добавьте 50 мл воды, накройте крышкой и прогрейте на маленьком огне до полного размораживания.",
    "Хорошо промойте зелёную гречку, добавьте к овощам и перемешайте.",
    "Добавьте томаты, если используете их.",
    "Влейте оставшиеся 250 мл воды, посолите, доведите до слабого кипения, накройте крышкой и готовьте на минимальном огне около 15 минут.",
    "Если жидкость уже впиталась, а гречка ещё твердая, добавьте 50–100 мл горячей воды и готовьте до мягкости гречки.",
    "Снимите с огня и оставьте под крышкой ещё на 10 минут."
  ]$text$::jsonb;
BEGIN
  SELECT * INTO current_recipe FROM recipes WHERE id = recipe_id FOR UPDATE;
  IF NOT FOUND OR current_recipe.is_published IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'Expected the existing green buckwheat draft';
  END IF;

  IF jsonb_typeof(current_recipe.steps) IS DISTINCT FROM 'array' OR (
    SELECT jsonb_agg(CASE jsonb_typeof(step)
      WHEN 'string' THEN step ELSE step->'text' END ORDER BY position)
    FROM jsonb_array_elements(current_recipe.steps) WITH ORDINALITY AS entries(step, position)
  ) IS DISTINCT FROM expected_text THEN
    RAISE EXCEPTION 'Current step text or order differs from the reviewed draft';
  END IF;

  SELECT jsonb_agg(
    CASE WHEN photo_paths IS NULL THEN step ELSE jsonb_set(step, '{photo}', photo_paths) END
    ORDER BY position
  ) INTO mapped_steps
  FROM (
    SELECT position,
           CASE jsonb_typeof(value) WHEN 'string' THEN jsonb_build_object('text', value) ELSE value END AS step,
           CASE position
             WHEN 1 THEN jsonb_build_array(prefix || '1.1.webp', prefix || '1.2.webp')
             WHEN 2 THEN to_jsonb(prefix || '2.webp')
             WHEN 3 THEN to_jsonb(prefix || '3.webp')
             WHEN 6 THEN to_jsonb(prefix || '6.webp')
           END AS photo_paths
    FROM jsonb_array_elements(current_recipe.steps) WITH ORDINALITY AS entries(value, position)
  ) AS mapping;

  IF (NULLIF(current_recipe.photo, '') IS NOT NULL AND current_recipe.photo <> prefix || 'cover.webp')
    OR EXISTS (
      SELECT 1
      FROM jsonb_array_elements(current_recipe.steps) WITH ORDINALITY AS entries(step, position)
      WHERE position IN (1, 2, 3, 6)
        AND NULLIF(step->'photo', 'null'::jsonb) IS NOT NULL
        AND step->'photo' IS DISTINCT FROM mapped_steps->((position - 1)::integer)->'photo'
    ) THEN
    RAISE EXCEPTION 'Existing photo assignments differ from the reviewed mapping';
  END IF;

  UPDATE recipes
  SET photo = prefix || 'cover.webp', steps = mapped_steps, updated_at = now()
  WHERE id = recipe_id AND (photo IS DISTINCT FROM prefix || 'cover.webp' OR steps IS DISTINCT FROM mapped_steps);
END $attach$;

SELECT id, is_published, access_level, photo,
       steps->0->'photo' AS step_1, steps->1->'photo' AS step_2,
       steps->2->'photo' AS step_3, steps->5->'photo' AS step_6
FROM recipes
WHERE id = 'side-green-buckwheat-vegetable-prep';

COMMIT;
