-- №108 и №109. На VPS после резервной копии и прогона с ROLLBACK:
-- sudo -u postgres psql -X -v ON_ERROR_STOP=1 -d smartplate_db < migrate-recipes-108-109-green-lentils.sql
-- _filled_from_input: названия, время, сложность, порции, КБЖУ, клетчатка, теги,
-- зелёная чечевица, состав, шаги, цитаты. Категории и правки согласованы.
-- ID из названий, №108 и №109 — номера в исходнике. Фото будут позже.
-- _needs_clarification: []
-- _not_provided: эмодзи, видео, заметки, добавки, отдельные диетические флаги.

BEGIN;
SET LOCAL lock_timeout = '5s';
LOCK TABLE recipes IN SHARE ROW EXCLUSIVE MODE;

DO $guard$
BEGIN
  IF EXISTS (SELECT FROM recipes WHERE id IN ('spread-green-lentil-pate', 'toast-green-lentil-pate')
    OR name IN ('Паштет из зелёной чечевицы с грецкими орехами и вялеными томатами',
                'Тост с паштетом из зелёной чечевицы с грецкими орехами и вялеными томатами')) THEN
    RAISE EXCEPTION 'Recipe already exists';
  END IF;
  IF (SELECT count(*) FROM categories WHERE id IN ('spreads', 'breakfasts')) <> 2 THEN
    RAISE EXCEPTION 'Missing category';
  END IF;
END $guard$;

INSERT INTO recipes (
  id, cat, name, emoji,
  time_min, time_label, difficulty, servings, is_free, access_level,
  kcal, protein, fat, carbs, fiber, tags, photo, quote, note,
  ingredients, steps,
  vk_video, yt_video, dzen_video,
  add_protein, add_fat, add_carbs, add_fiber,
  portion_grams, is_published, sort_order, auto_addons, is_soup, main_ingredients
) VALUES (
  'spread-green-lentil-pate', 'spreads', 'Паштет из зелёной чечевицы с грецкими орехами и вялеными томатами', NULL,
  25, '25 минут (без учёта замачивания)', 'easy', 8, false, 'pro',
  113, 5, 5, 13, 3, ARRAY['растительное', 'без сои', 'бобовые', 'без глютена'], NULL,
  'Если бы я сама не готовила этот паштет, то, пожалуй, и не догадалась бы, что в его основе чечевица! Грецкие орехи, сладковатый обжаренный лук и вяленые томаты с лёгкой кислинкой настолько гармонично сочетаются, что вкус самой чечевицы практически не ощущается. Получается нежный, кремовый паштет с насыщенным вкусом и приятным ореховым послевкусием.', NULL,
  '[
    {"name":"Зелёная чечевица, сырая: 120 г","swap":null},
    {"name":"Вода: 400 мл","swap":null},
    {"name":"Репчатый лук: 1 средний","swap":null},
    {"name":"Грецкие орехи: 40 г","swap":null},
    {"name":"Вяленые томаты в масле: 40 г","swap":null},
    {"name":"Масло из банки с вялеными томатами: 1 ч. л.","swap":null},
    {"name":"Лимонный сок: 1 ст. л.","swap":null},
    {"name":"Сушёный чеснок: ½ ч. л.","swap":null},
    {"name":"Сушёный базилик: ½ ч. л.","swap":null},
    {"name":"Отвар чечевицы: 40 мл","swap":null},
    {"name":"Соль — по вкусу","swap":null}
  ]'::jsonb,
  '[
    {"text":"Промойте чечевицу, залейте холодной водой и оставьте на ночь.","photo":true},
    {"text":"Слейте воду, промойте чечевицу и залейте 400 мл свежей воды. Варите на слабом огне до полной мягкости, около 15 минут.","photo":true},
    {"text":"Слейте воду, сохранив 40 мл отвара.","photo":true},
    {"text":"Грецкие орехи подсушите на сухой сковороде в течение 3 минут.","photo":true},
    {"text":"Лук нарежьте небольшими кубиками и обжарьте на масле из банки с вялеными томатами на умеренном огне около 10 минут до мягкости и лёгкого золотистого оттенка.","photo":true},
    {"text":"Добавьте нарезанные вяленые томаты, сушёный чеснок и базилик. Прогрейте всё вместе ещё 1 минуту.","photo":true},
    {"text":"Переложите в чашу блендера чечевицу, грецкие орехи, лук с томатами и специями. Добавьте чечевичный отвар. Пробейте до однородной кремовой консистенции.","photo":true},
    {"text":"Добавьте лимонный сок и соль по вкусу.","photo":true},
    {"text":"Уберите паштет в холодильник на 1 час. После охлаждения он станет немного гуще.","photo":true},
    {"text":"Подавайте с подрумяненным хлебом, хлебцами или свежими овощами.","photo":true}
  ]'::jsonb,
  NULL, NULL, NULL, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb,
  50, false, 0, '{}'::jsonb, false, ARRAY['green-lentils']
), (
  'toast-green-lentil-pate', 'breakfasts', 'Тост с паштетом из зелёной чечевицы с грецкими орехами и вялеными томатами', NULL,
  5, NULL, 'easy', 1, false, 'pro',
  178, 8, 6, 25, 4, ARRAY['растительное', 'без сои', 'бобовые'], NULL,
  'Хрустящий цельнозерновой хлеб, нежный паштет с ореховыми нотками и насыщенным вкусом вяленых томатов — очень рекомендую попробовать именно это сочетание! Приготовьте паштет заранее, на несколько дней, и тогда на такой тост уйдёт всего несколько минут. Отличный вариант для завтрака или перекуса.', NULL,
  '[
    {"name":"Цельнозерновой хлеб: 25 г","swap":null},
    {"name":"[Паштет из зелёной чечевицы](spread-green-lentil-pate): 50 г","swap":null},
    {"name":"Чёрный перец","swap":"Можно без него"}
  ]'::jsonb,
  '[
    {"text":"Слегка подрумяньте хлеб в тостере или на сухой сковороде.","photo":true},
    {"text":"Намажьте на хлеб паштет из зелёной чечевицы.","photo":true},
    {"text":"По желанию посыпьте тост чёрным свежемолотым перцем.","photo":true}
  ]'::jsonb,
  NULL, NULL, NULL, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb,
  75, false, 0, '{}'::jsonb, false, ARRAY['green-lentils']
);

INSERT INTO recipe_categories (recipe_id, category_id)
VALUES ('spread-green-lentil-pate', 'spreads'), ('toast-green-lentil-pate', 'breakfasts')
ON CONFLICT (recipe_id, category_id) DO NOTHING;

DO $check$
BEGIN
  IF (SELECT count(*) FROM recipes r JOIN recipe_categories c ON c.recipe_id=r.id AND c.category_id=r.cat
      WHERE r.id IN ('spread-green-lentil-pate','toast-green-lentil-pate')
        AND NOT r.is_published AND NOT r.is_free AND r.photo IS NULL
        AND r.main_ingredients=ARRAY['green-lentils']
        AND ((r.cat='spreads' AND jsonb_array_length(r.steps)=10 AND jsonb_array_length(r.ingredients)=11)
          OR (r.cat='breakfasts' AND jsonb_array_length(r.steps)=3 AND jsonb_array_length(r.ingredients)=3
              AND r.ingredients->1->>'name' LIKE '%(spread-green-lentil-pate): 50 г'))) <> 2 THEN
    RAISE EXCEPTION 'Draft verification failed';
  END IF;
END $check$;
COMMIT;
