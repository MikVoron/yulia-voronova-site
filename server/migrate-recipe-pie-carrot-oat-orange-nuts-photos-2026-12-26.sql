-- Морковно-овсяный пирог с апельсином и орехами. Фото черновика Pro.
-- Обложка в recipes.photo. Кадры start и final выводятся автоматически.
-- 10 кадров для 9 шагов. Шаг 3 — галерея. Шаги 9 и 11 без фото.
-- sudo -u postgres psql -X -v ON_ERROR_STOP=1 -d smartplate_db -f migrate-recipe-pie-carrot-oat-orange-nuts-photos-2026-12-26.sql

BEGIN;
SET LOCAL lock_timeout = '10s';

CREATE TEMP TABLE pie_photos (
  step_no integer PRIMARY KEY,
  step_text text NOT NULL,
  photo jsonb
) ON COMMIT DROP;

INSERT INTO pie_photos (step_no, step_text, photo) VALUES
  (1, 'Смешайте молотые семена льна с 60 мл тёплой воды и оставьте на 10 минут до загустения. Если используете яйцо, пропустите этот шаг.', '"images/recipes/pie-carrot-oat-orange-nuts/pie-carrot-oat-orange-nuts-1.webp"'::jsonb),
  (2, 'Слегка измельчите овсяные хлопья, но не до состояния муки.', '"images/recipes/pie-carrot-oat-orange-nuts/pie-carrot-oat-orange-nuts-2.webp"'::jsonb),
  (3, 'Морковь натрите на мелкой тёрке, орехи и изюм слегка порубите ножом или в комбайне. Снимите с апельсина цедру, не затрагивая белую часть кожуры.', '["images/recipes/pie-carrot-oat-orange-nuts/pie-carrot-oat-orange-nuts-3.1.webp","images/recipes/pie-carrot-oat-orange-nuts/pie-carrot-oat-orange-nuts-3.2.webp"]'::jsonb),
  (4, 'В большой миске смешайте подготовленные семена льна (или яйцо), молоко, арахисовую пасту и мёд до однородности.', '"images/recipes/pie-carrot-oat-orange-nuts/pie-carrot-oat-orange-nuts-4.webp"'::jsonb),
  (5, 'Добавьте овсянку, разрыхлитель, корицу и имбирь. Перемешайте.', '"images/recipes/pie-carrot-oat-orange-nuts/pie-carrot-oat-orange-nuts-5.webp"'::jsonb),
  (6, 'Добавьте морковь, апельсиновую цедру, орехи и изюм. Ещё раз хорошо перемешайте.', '"images/recipes/pie-carrot-oat-orange-nuts/pie-carrot-oat-orange-nuts-6.webp"'::jsonb),
  (7, 'Оставьте тесто на 10 минут, чтобы овсяные хлопья впитали часть жидкости.', '"images/recipes/pie-carrot-oat-orange-nuts/pie-carrot-oat-orange-nuts-7.webp"'::jsonb),
  (8, 'Переложите тесто в форму и разровняйте поверхность.', '"images/recipes/pie-carrot-oat-orange-nuts/pie-carrot-oat-orange-nuts-8.webp"'::jsonb),
  (9, 'Выпекайте при температуре 180 °C в режиме «верх-низ» около 50 минут до золотистой корочки. Деревянная шпажка должна выходить без следов сырого теста, но может оставаться слегка влажной.', NULL),
  (10, 'Оставьте пирог в форме на 15 минут, затем переложите на решётку и полностью остудите перед нарезкой.', '"images/recipes/pie-carrot-oat-orange-nuts/pie-carrot-oat-orange-nuts-10.webp"'::jsonb),
  (11, 'При желании смажьте пирог натуральным йогуртом и украсьте орешками.', NULL);

DO $attach$
DECLARE
  original recipes%ROWTYPE;
  saved recipes%ROWTYPE;
  mapped_steps jsonb;
  cover constant text := 'images/recipes/pie-carrot-oat-orange-nuts/pie-carrot-oat-orange-nuts-cover.webp';
BEGIN
  SELECT * INTO STRICT original FROM recipes
  WHERE id = 'pie-carrot-oat-orange-nuts' FOR UPDATE;

  IF original.name IS DISTINCT FROM 'Морковно-овсяный пирог с апельсином и орехами'
     OR original.cat IS DISTINCT FROM 'sweets'
     OR original.access_level IS DISTINCT FROM 'pro'
     OR original.is_published IS DISTINCT FROM false
     OR original.photo IS NOT NULL AND original.photo <> cover THEN
    RAISE EXCEPTION 'Проверьте черновик, категорию, доступ и обложку';
  END IF;

  IF jsonb_array_length(original.steps) IS DISTINCT FROM 11 OR EXISTS (
    SELECT 1
    FROM jsonb_array_elements(original.steps) WITH ORDINALITY AS src(step, n)
    JOIN pie_photos p ON p.step_no = src.n
    WHERE (CASE WHEN jsonb_typeof(src.step) = 'string' THEN src.step #>> '{}'
                ELSE src.step->>'text' END) IS DISTINCT FROM p.step_text
       OR (src.step->'photo' NOT IN ('null'::jsonb, 'true'::jsonb, '""'::jsonb)
           AND src.step->'photo' IS DISTINCT FROM p.photo)
  ) THEN
    RAISE EXCEPTION 'Изменились шаги или у рецепта уже есть другие фото';
  END IF;

  SELECT jsonb_agg(
    CASE WHEN p.photo IS NULL THEN
           CASE WHEN src.step->'photo' = 'true'::jsonb THEN src.step - 'photo' ELSE src.step END
         WHEN jsonb_typeof(src.step) = 'string' THEN
           jsonb_build_object('text', p.step_text, 'photo', p.photo)
         ELSE jsonb_set(src.step, '{photo}', p.photo)
    END ORDER BY src.n)
  INTO mapped_steps
  FROM jsonb_array_elements(original.steps) WITH ORDINALITY AS src(step, n)
  JOIN pie_photos p ON p.step_no = src.n;

  IF original.photo IS DISTINCT FROM cover OR original.steps IS DISTINCT FROM mapped_steps THEN
    UPDATE recipes SET photo = cover, steps = mapped_steps, updated_at = now()
    WHERE id = original.id;
  END IF;

  SELECT * INTO STRICT saved FROM recipes WHERE id = original.id;
  IF saved.photo IS DISTINCT FROM cover OR saved.steps IS DISTINCT FROM mapped_steps
     OR jsonb_array_length(saved.steps) <> 11
     OR (to_jsonb(saved) - 'photo' - 'steps' - 'updated_at')
         IS DISTINCT FROM (to_jsonb(original) - 'photo' - 'steps' - 'updated_at')
     OR EXISTS (
       SELECT 1 FROM pie_photos p
       WHERE NULLIF(saved.steps->(p.step_no - 1)->'photo', 'null'::jsonb)
         IS DISTINCT FROM p.photo
     ) THEN
    RAISE EXCEPTION 'Проверка привязок не пройдена';
  END IF;
END $attach$;

SELECT id, photo, is_published, access_level, steps->2->'photo' AS gallery,
       (SELECT count(*) FROM jsonb_array_elements(steps) AS s(step)
        WHERE jsonb_typeof(step->'photo') IN ('array','string')) AS illustrated_steps
FROM recipes WHERE id = 'pie-carrot-oat-orange-nuts';

COMMIT;
