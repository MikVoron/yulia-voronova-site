-- Рецепт № 106 «Зелёная гречка с овощной заготовкой».
-- Применение на VPS после checkpoint и проверки миграции:
-- sudo -u postgres psql -X -P pager=off -v ON_ERROR_STOP=1 -d smartplate_db -f migrate-recipe-side-green-buckwheat-vegetable-prep.sql
--
-- _filled_from_input:
--   id и cat выведены из названия и слова «гарнир» во вступлении;
--   25 минут, лёгкая сложность, 4 порции по 150 г;
--   КБЖУ и клетчатка на порцию: 150 ккал, 6/2/29 г, 4 г клетчатки;
--   теги «растительное» и «без сои», 5 ингредиентов, 6 шагов, цитата и вступление;
--   томаты необязательны; овощной кубик связан с опубликованной заготовкой для гарниров;
--   основной ингредиент «Гречка» взят из названия и сопоставлен с ключом buckwheat.
-- _needs_clarification: []
-- _not_provided: эмодзи, фото, видео, диетическая разметка редактора, ручные добавки.
-- № 106 — номер рецепта в исходном тексте. Порядок в каталоге назначается при публикации.

BEGIN;

LOCK TABLE recipes IN SHARE ROW EXCLUSIVE MODE;

DO $guard$
BEGIN
  IF EXISTS (
    SELECT 1 FROM recipes
    WHERE id = 'side-green-buckwheat-vegetable-prep'
       OR name IN ('Зелёная гречка с овощной заготовкой', 'Зеленая гречка с овощной заготовкой')
  ) THEN
    RAISE EXCEPTION 'Green buckwheat recipe already exists; refusing to overwrite it';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM categories WHERE id = 'sides') THEN
    RAISE EXCEPTION 'Category sides is required';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM recipes WHERE id = 'vegetable-prep-for-sides' AND is_published = true
  ) THEN
    RAISE EXCEPTION 'The linked vegetable prep recipe must be published';
  END IF;
END $guard$;

INSERT INTO recipes (
  id, cat, name, emoji,
  time_min, time_label, difficulty, servings, is_free, access_level,
  kcal, protein, fat, carbs, fiber, tags, photo, quote, note,
  ingredients, steps,
  vk_video, yt_video, dzen_video,
  add_protein, add_fat, add_carbs, add_fiber,
  portion_grams, is_published, sort_order, auto_addons, is_soup,
  main_ingredients
) VALUES (
  'side-green-buckwheat-vegetable-prep', 'sides', 'Зелёная гречка с овощной заготовкой', NULL,
  25, NULL, 'easy', 4, false, 'pro',
  150, 6, 2, 29, 4, ARRAY['растительное', 'без сои'], NULL,
  'Овощной кубик добавляет гречке сочность и делает её более ароматной, а томаты придают лёгкую кислинку. Это удобный способ разнообразить привычный гарнир и добавить немного овощей в рацион. Вам остается только выбрать белок и полноценный и сбалансированный прием пищи готов!',
  'Зелёная гречка с овощной заготовкой — простой и быстрый гарнир с мягкой текстурой и лёгким овощным вкусом.',
  '[
    {"name": "Зелёная гречка: 200 г", "swap": null},
    {"name": "[Замороженная овощная заготовка](vegetable-prep-for-sides): 1 кубик, 125 мл", "swap": null},
    {"name": "Консервированные томаты: 100 г", "swap": "Можно без них"},
    {"name": "Вода: 300 мл", "swap": null},
    {"name": "Соль — по вкусу", "swap": null}
  ]'::jsonb,
  '[
    {"text": "Положите замороженный овощной кубик в сотейник или глубокую сковороду, добавьте 50 мл воды, накройте крышкой и прогрейте на маленьком огне до полного размораживания."},
    {"text": "Хорошо промойте зелёную гречку, добавьте к овощам и перемешайте."},
    {"text": "Добавьте томаты, если используете их."},
    {"text": "Влейте оставшиеся 250 мл воды, посолите, доведите до слабого кипения, накройте крышкой и готовьте на минимальном огне около 15 минут."},
    {"text": "Если жидкость уже впиталась, а гречка ещё твердая, добавьте 50–100 мл горячей воды и готовьте до мягкости гречки."},
    {"text": "Снимите с огня и оставьте под крышкой ещё на 10 минут."}
  ]'::jsonb,
  NULL, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb,
  150, false, 0, '{}'::jsonb, false,
  ARRAY['buckwheat']
);

INSERT INTO recipe_categories (recipe_id, category_id)
VALUES ('side-green-buckwheat-vegetable-prep', 'sides')
ON CONFLICT (recipe_id, category_id) DO NOTHING;

SELECT r.id, r.name, r.is_published, r.access_level, r.servings, r.portion_grams,
       r.kcal, r.protein, r.fat, r.carbs, r.fiber,
       jsonb_array_length(r.ingredients) AS ingredients_count,
       jsonb_array_length(r.steps) AS steps_count,
       ARRAY(SELECT category_id FROM recipe_categories WHERE recipe_id = r.id ORDER BY category_id) AS categories
FROM recipes r
WHERE r.id = 'side-green-buckwheat-vegetable-prep';

COMMIT;
