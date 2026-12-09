-- Рецепт № 107 «Сочная куриная грудка в маринаде с лимоном и паприкой».
-- Применение на VPS после контрольной копии и пробного прогона:
-- sudo -u postgres psql -X -P pager=off -v ON_ERROR_STOP=1 -d smartplate_db -f migrate-recipe-chicken-breast-lemon-paprika.sql
--
-- _filled_from_input:
--   ID выведен из названия, категория mains — горячее основное блюдо,
--   ключ chicken — из названия и ингредиента «Куриное филе».
--   30 минут без учёта маринования, лёгкая сложность, 4 порции по 95 г.
--   На порцию: 196 ккал, Б 28 г, Ж 8 г, У 0 г, клетчатка 0 г.
--   Теги «без глютена» и «без сои», вступление, 7 ингредиентов, 8 шагов и цитата.
--   Статус «черновик» подтверждён. № 107 — исходный номер, порядок в каталоге задаётся отдельно.
-- _needs_clarification: []
-- _not_provided: эмодзи, фото, видео, диетические флаги редактора, добавки к блюду.

BEGIN;

LOCK TABLE recipes IN SHARE ROW EXCLUSIVE MODE;

DO $guard$
BEGIN
  IF EXISTS (
    SELECT 1 FROM recipes
    WHERE id = 'chicken-breast-lemon-paprika'
       OR name = 'Сочная куриная грудка в маринаде с лимоном и паприкой'
  ) THEN
    RAISE EXCEPTION 'Chicken breast recipe already exists; refusing to overwrite it';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM categories WHERE id = 'mains') THEN
    RAISE EXCEPTION 'Category mains is required';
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
  'chicken-breast-lemon-paprika', 'mains', 'Сочная куриная грудка в маринаде с лимоном и паприкой', NULL,
  30, '30 минут без учета времени маринования', 'easy', 4, false, 'pro',
  196, 28, 8, 0, 0, ARRAY['без глютена', 'без сои'], NULL,
  'Можно взять как куриную грудку, так и грудку индейки. Приготовьте сразу несколько порций - филе можно заморозить сырым прямо в маринаде или уже после приготовления. Потом останется только добавить гарнир и овощи — и полноценная тарелка собирается за несколько минут',
  'Сочное куриное филе с лёгким ароматом лимона и копчёной паприки.',
  '[
    {"name": "Куриное филе: 500 г (4 порционных куска)", "swap": null},
    {"name": "Оливковое масло: 1,5 ст. л.", "swap": null},
    {"name": "Цедра: ½ лимона", "swap": null},
    {"name": "Сок: ¼ лимона", "swap": null},
    {"name": "Копчёная паприка: 1 ч. л.", "swap": null},
    {"name": "Сушёный чеснок: 1 ч. л.", "swap": null},
    {"name": "Соль: ½ ч. л. без горки", "swap": null}
  ]'::jsonb,
  '[
    {"text": "Обсушите куриное филе бумажным полотенцем."},
    {"text": "Снимите цедру с половины лимона мелкой тёркой."},
    {"text": "Смешайте оливковое масло, цедру, лимонный сок, копчёную паприку, сушёный чеснок и соль."},
    {"text": "Натрите филе маринадом со всех сторон и оставьте в холодильнике минимум на 30 минут. При желании можно мариновать несколько часов или ночь (в этом случае уберите филе в холодильник)."},
    {"text": "Обжарьте филе на хорошо разогретой сковороде без масла по 2 минуты с каждой стороны до румяной корочки."},
    {"text": "Переложите филе на противень, застеленный фольгой."},
    {"text": "Запекайте в духовке, разогретой до 180 °C около 20 минут, в зависимости от толщины кусков (если у вас есть термометр-щуп, воспользуйтесь им, температура внутри мяса должна быть 75 градусов)"},
    {"text": "Достаньте из духовки и дайте мясу отдохнуть 10 минут перед подачей."}
  ]'::jsonb,
  NULL, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb,
  95, false, 0, '{}'::jsonb, false,
  ARRAY['chicken']
);

INSERT INTO recipe_categories (recipe_id, category_id)
VALUES ('chicken-breast-lemon-paprika', 'mains')
ON CONFLICT (recipe_id, category_id) DO NOTHING;

SELECT r.id, r.name, r.is_published, r.access_level, r.time_min, r.time_label,
       r.servings, r.portion_grams, r.kcal, r.protein, r.fat, r.carbs, r.fiber,
       jsonb_array_length(r.ingredients) AS ingredients_count,
       jsonb_array_length(r.steps) AS steps_count,
       ARRAY(SELECT category_id FROM recipe_categories WHERE recipe_id = r.id ORDER BY category_id) AS categories
FROM recipes r
WHERE r.id = 'chicken-breast-lemon-paprika';

COMMIT;
