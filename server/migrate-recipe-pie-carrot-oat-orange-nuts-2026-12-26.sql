-- Морковно-овсяный пирог с апельсином и орехами. Черновик Pro.
-- sudo -u postgres psql -X -v ON_ERROR_STOP=1 -d smartplate_db -f /tmp/migrate-recipe-pie-carrot-oat-orange-nuts-2026-12-26.sql
--
-- _filled_from_input:
--   id: pie-carrot-oat-orange-nuts (тип блюда и название); cat: sweets.
--   time_min: 15; time_label: 15 минут (без учёта выпекания); difficulty: easy.
--   servings: 8; portion_grams: 100; выход: 850 г в заметке.
--   tags: растительное, без глютена; main_ingredients: oats, carrot.
--   note: вступление, выход и все 6 вариантов КБЖУ на 100 г; quote: полная цитата.
--   ingredients: 12; steps: 11, в том числе 60 мл воды и 180 °C, верх-низ.
--   Основа: лён и соевое молоко. Для сиропа отдельного расчёта нет.
--   swap_nutrition хранит поправки на 100 г.
--   Для овсяного молока поправка углеводов +1,8 г — середина между
--   +1,7 г с льном и +1,9 г с яйцом. Карточка складывает поправки.
--   Для каждого показателя вычитается общий минимум, чтобы обе части
--   разности были неотрицательными. Это не КБЖУ отдельных продуктов.
-- _needs_clarification: []
-- _not_provided: фото, эмодзи, видео, отдельная диетическая разметка, добавки.
-- sort_order=0, порядок назначается при публикации.
-- Откат до COMMIT: ROLLBACK. При совпадении ID или названия вставка отменяется.

BEGIN;

LOCK TABLE recipes IN SHARE ROW EXCLUSIVE MODE;

DO $guard$
BEGIN
  IF EXISTS (
    SELECT 1 FROM recipes
    WHERE id = 'pie-carrot-oat-orange-nuts'
       OR name = 'Морковно-овсяный пирог с апельсином и орехами'
  ) THEN
    RAISE EXCEPTION 'Рецепт с таким ID или названием уже существует';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM categories WHERE id = 'sweets' AND name = 'Сладкое') THEN
    RAISE EXCEPTION 'Требуется категория sweets / Сладкое';
  END IF;

  IF EXISTS (
    SELECT 1 FROM ingredient_catalog
    WHERE (id = 'oats' AND (name <> 'Овсянка' OR group_id <> 'grains'))
       OR (id = 'carrot' AND (name <> 'Морковь' OR group_id <> 'vegetables'))
  ) THEN
    RAISE EXCEPTION 'Проверьте привязки овсянки и моркови в каталоге';
  END IF;
END $guard$;

INSERT INTO recipes (
  id, cat, name, emoji, time_min, time_label, difficulty, servings, portion_grams,
  is_free, access_level, is_published, sort_order, kcal, protein, fat, carbs, fiber,
  tags, main_ingredients, photo, quote, note, ingredients, steps,
  vk_video, yt_video, dzen_video, add_protein, add_fat, add_carbs, add_fiber,
  auto_addons, is_soup, dietary_flags, dietary_verified
) VALUES (
  'pie-carrot-oat-orange-nuts', 'sweets',
  'Морковно-овсяный пирог с апельсином и орехами', NULL,
  15, '15 минут (без учёта выпекания)', 'easy', 8, 100,
  false, 'pro', false, 0, 196, 5.8, 8.2, 23.1, 4.3,
  ARRAY['растительное', 'без глютена'], ARRAY['oats', 'carrot'], NULL,
  'Очень люблю такую выпечку, когда из самых обычных овсяных хлопьев получается настоящий ароматный пирог! Морковь придаёт ему сочность, изюм — дополнительную сладость, а сочетание апельсиновой цедры, корицы и орехов напоминает классический морковный торт. Внутри пирог получается мягким, слегка влажным, с приятными хрустящими кусочками орехов. Особенно хорош на следующий день, когда все ароматы успевают раскрыться.',
  $note$Сочный морковно-овсяный пирог с нежным ароматом апельсина и корицы, сладким изюмом и хрустящими орехами — прекрасный вариант для завтрака или семейного чаепития.

Выход — 850 г. Один кусочек — 100 г.

КБЖУ и клетчатка на 100 г

С молотыми семенами льна
Соевое молоко — 196 ккал | Б 5,8 г | Ж 8,2 г | У 23,1 г | Клетчатка 4,3 г
Овсяное молоко — 199 ккал | Б 5,1 г | Ж 8,1 г | У 24,8 г | Клетчатка 4,3 г
Коровье молоко 2,5% — 201 ккал | Б 5,7 г | Ж 8,4 г | У 24,4 г | Клетчатка 4,1 г

С яйцом
Соевое молоко — 196 ккал | Б 6,3 г | Ж 8,1 г | У 23,1 г | Клетчатка 3,9 г
Овсяное молоко — 199 ккал | Б 5,6 г | Ж 8 г | У 25 г | Клетчатка 3,9 г
Коровье молоко 2,5% — 202 ккал | Б 6,2 г | Ж 8,3 г | У 24,5 г | Клетчатка 3,7 г$note$,
  '[
    {"name": "Овсяные хлопья: 160 г", "swap": null},
    {"name": "Морковь: 180 г", "swap": null},
    {
      "name": "Молотые семена льна: 2 ст. л.",
      "swap": "Яйцо: 1 шт.",
      "swap_nutrition": {
        "original": {"kcal": 0, "protein": 0, "fat": 0.1, "carbs": 0, "fiber": 0.4},
        "replacement": {"kcal": 0, "protein": 0.5, "fat": 0, "carbs": 0, "fiber": 0}
      }
    },
    {
      "name": "Соевое молоко: 230 мл",
      "swap": "Овсяное молоко; Коровье молоко 2,5%",
      "swap_nutrition": {
        "original": {"kcal": 0, "protein": 0.7, "fat": 0.1, "carbs": 0, "fiber": 0.2},
        "replacement": {"kcal": 3, "protein": 0, "fat": 0, "carbs": 1.8, "fiber": 0.2},
        "replacements": [
          {"name": "Овсяное молоко", "nutrition": {"kcal": 3, "protein": 0, "fat": 0, "carbs": 1.8, "fiber": 0.2}},
          {"name": "Коровье молоко 2,5%", "nutrition": {"kcal": 5, "protein": 0.6, "fat": 0.3, "carbs": 1.3, "fiber": 0}}
        ]
      }
    },
    {"name": "Арахисовая паста: 30 г", "swap": null},
    {"name": "Мёд: 50 г", "swap": "Сироп"},
    {"name": "Орехи: 50 г (грецкие, миндаль, кешью или смесь орехов)", "swap": null},
    {"name": "Изюм: 50 г", "swap": null},
    {"name": "Цедра: 1 апельсина", "swap": null},
    {"name": "Разрыхлитель: 1,5 ч. л.", "swap": null},
    {"name": "Молотая корица: 1,5 ч. л.", "swap": null},
    {"name": "Молотый имбирь: ½ ч. л.", "swap": null}
  ]'::jsonb,
  '[
    {"text": "Смешайте молотые семена льна с 60 мл тёплой воды и оставьте на 10 минут до загустения. Если используете яйцо, пропустите этот шаг."},
    {"text": "Слегка измельчите овсяные хлопья, но не до состояния муки."},
    {"text": "Морковь натрите на мелкой тёрке, орехи и изюм слегка порубите ножом или в комбайне. Снимите с апельсина цедру, не затрагивая белую часть кожуры."},
    {"text": "В большой миске смешайте подготовленные семена льна (или яйцо), молоко, арахисовую пасту и мёд до однородности."},
    {"text": "Добавьте овсянку, разрыхлитель, корицу и имбирь. Перемешайте."},
    {"text": "Добавьте морковь, апельсиновую цедру, орехи и изюм. Ещё раз хорошо перемешайте."},
    {"text": "Оставьте тесто на 10 минут, чтобы овсяные хлопья впитали часть жидкости."},
    {"text": "Переложите тесто в форму и разровняйте поверхность."},
    {"text": "Выпекайте при температуре 180 °C в режиме «верх-низ» около 50 минут до золотистой корочки. Деревянная шпажка должна выходить без следов сырого теста, но может оставаться слегка влажной."},
    {"text": "Оставьте пирог в форме на 15 минут, затем переложите на решётку и полностью остудите перед нарезкой."},
    {"text": "При желании смажьте пирог натуральным йогуртом и украсьте орешками."}
  ]'::jsonb,
  NULL, NULL, NULL, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb,
  '{}'::jsonb, false, ARRAY[]::text[], false
);

INSERT INTO recipe_categories (recipe_id, category_id)
VALUES ('pie-carrot-oat-orange-nuts', 'sweets')
ON CONFLICT (recipe_id, category_id) DO NOTHING;

DO $verify$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM recipes r
    JOIN recipe_categories rc ON rc.recipe_id = r.id AND rc.category_id = r.cat
    WHERE r.id = 'pie-carrot-oat-orange-nuts' AND r.cat = 'sweets'
      AND NOT r.is_published AND r.access_level = 'pro' AND NOT r.is_free
      AND r.servings = 8 AND r.portion_grams = 100 AND r.note LIKE '%850 г%'
      AND (r.kcal, r.protein::numeric, r.fat::numeric, r.carbs::numeric, r.fiber::numeric)
        = (196, 5.8, 8.2, 23.1, 4.3)
      AND jsonb_array_length(r.ingredients) = 12 AND jsonb_array_length(r.steps) = 11
      AND r.steps->0->>'text' LIKE '%60 мл%' AND r.steps->8->>'text' LIKE '%180 °C%'
      AND r.main_ingredients = ARRAY['oats', 'carrot']
      AND r.photo IS NULL AND r.emoji IS NULL
  ) THEN
    RAISE EXCEPTION 'Проверка черновика не пройдена, транзакция отменена';
  END IF;
END $verify$;

COMMIT;

SELECT id, cat, access_level, is_published, servings, portion_grams, main_ingredients,
       kcal, protein, fat, carbs, fiber, jsonb_array_length(ingredients) AS ingredients,
       jsonb_array_length(steps) AS steps
FROM recipes WHERE id = 'pie-carrot-oat-orange-nuts';
