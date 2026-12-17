-- Run via psql -X -v ON_ERROR_STOP=1 -d smartplate_db after checkpoint and rollback rehearsal.
BEGIN;
SET LOCAL lock_timeout='5s';
DO $publish$
DECLARE
  target text;
  r recipes%ROWTYPE;
  result recipes%ROWTYPE;
  prefix text;
  names jsonb;
  texts jsonb;
  flags text[];
  numbered int[];
  parts jsonb;
  steps_new jsonb;
  item jsonb;
  i int;
  flag text;
  path text;
BEGIN
  FOREACH target IN ARRAY ARRAY['spread-green-lentil-pate','toast-green-lentil-pate'] LOOP
    SELECT * INTO STRICT r FROM recipes WHERE id=target FOR UPDATE;
    prefix := 'images/recipes/' || target || '/' || target || '-';
    IF target='spread-green-lentil-pate' THEN
      flags := ARRAY['nuts'];
      numbered := ARRAY[2,4,5,6,7,8];
      names := '["Зелёная чечевица, сырая: 120 г","Вода: 400 мл","Репчатый лук: 1 средний","Грецкие орехи: 40 г","Вяленые томаты в масле: 40 г","Масло из банки с вялеными томатами: 1 ч. л.","Лимонный сок: 1 ст. л.","Сушёный чеснок: ½ ч. л.","Сушёный базилик: ½ ч. л.","Отвар чечевицы: 40 мл","Соль — по вкусу"]';
      texts := '["Промойте чечевицу, залейте холодной водой и оставьте на ночь.","Слейте воду, промойте чечевицу и залейте 400 мл свежей воды. Варите на слабом огне до полной мягкости, около 15 минут.","Слейте воду, сохранив 40 мл отвара.","Грецкие орехи подсушите на сухой сковороде в течение 3 минут.","Лук нарежьте небольшими кубиками и обжарьте на масле из банки с вялеными томатами на умеренном огне около 10 минут до мягкости и лёгкого золотистого оттенка.","Добавьте нарезанные вяленые томаты, сушёный чеснок и базилик. Прогрейте всё вместе ещё 1 минуту.","Переложите в чашу блендера чечевицу, грецкие орехи, лук с томатами и специями. Добавьте чечевичный отвар. Пробейте до однородной кремовой консистенции.","Добавьте лимонный сок и соль по вкусу.","Уберите паштет в холодильник на 1 час. После охлаждения он станет немного гуще.","Подавайте с подрумяненным хлебом, хлебцами или свежими овощами."]';
    ELSE
      flags := ARRAY['nuts','gluten'];
      numbered := ARRAY[]::int[];
      names := '["Цельнозерновой хлеб: 25 г","[Паштет из зелёной чечевицы](spread-green-lentil-pate): 50 г","Чёрный перец"]';
      texts := '["Слегка подрумяньте хлеб в тостере или на сухой сковороде.","Намажьте на хлеб паштет из зелёной чечевицы.","По желанию посыпьте тост чёрным свежемолотым перцем."]';
    END IF;
    IF r.is_published IS DISTINCT FROM false OR coalesce(r.photo,'') NOT IN ('',prefix||'cover.webp')
       OR NOT (r.dietary_flags <@ flags)
       OR (SELECT jsonb_agg(v->>'name' ORDER BY n) FROM jsonb_array_elements(r.ingredients) WITH ORDINALITY AS x(v,n)) IS DISTINCT FROM names
       OR (SELECT jsonb_agg(v->>'text' ORDER BY n) FROM jsonb_array_elements(r.steps) WITH ORDINALITY AS x(v,n)) IS DISTINCT FROM texts THEN
      RAISE EXCEPTION 'Unexpected draft or changed content: %',target;
    END IF;
    parts := r.ingredients;
    FOR i IN 0..jsonb_array_length(parts)-1 LOOP
      item := parts->i;
      flag := CASE WHEN target='spread-green-lentil-pate' AND i=3 THEN 'nuts'
                   WHEN target='toast-green-lentil-pate' AND i=0 THEN 'gluten'
                   WHEN target='toast-green-lentil-pate' AND i=1 THEN 'nuts' END;
      IF coalesce(item->'dietary_flags','[]') NOT IN ('[]'::jsonb, jsonb_build_array(flag))
         OR coalesce(item->'swap_options','[]') <> '[]'::jsonb THEN
        RAISE EXCEPTION 'Unexpected ingredient flags or swaps: %, %',target,i;
      END IF;
      IF flag IS NOT NULL THEN
        parts := jsonb_set(parts, ARRAY[i::text,'dietary_flags'], jsonb_build_array(flag));
      END IF;
    END LOOP;
    steps_new := r.steps;
    FOR i IN 1..jsonb_array_length(steps_new) LOOP
      item := steps_new->(i-1);
      path := CASE WHEN i=ANY(numbered) THEN prefix||i||'.webp' END;
      IF coalesce(item->'photo','null') NOT IN ('null','true','""') AND item->>'photo' IS DISTINCT FROM path THEN
        RAISE EXCEPTION 'Unexpected photo: %, %',target,i;
      END IF;
      item := item - 'photo';
      IF path IS NOT NULL THEN item := item || jsonb_build_object('photo',path); END IF;
      steps_new := jsonb_set(steps_new,ARRAY[(i-1)::text],item);
    END LOOP;
    UPDATE recipes SET photo=prefix||'cover.webp',steps=steps_new,ingredients=parts,
      dietary_flags=flags,dietary_verified=true,is_published=true,updated_at=now()
      WHERE id=target;
    SELECT * INTO STRICT result FROM recipes WHERE id=target;
    IF result.is_published IS NOT TRUE OR result.dietary_verified IS NOT TRUE
       OR result.steps IS DISTINCT FROM steps_new OR result.ingredients IS DISTINCT FROM parts
       OR result.dietary_flags IS DISTINCT FROM flags OR result.photo IS DISTINCT FROM prefix||'cover.webp' THEN
      RAISE EXCEPTION 'Verification failed: %',target;
    END IF;
  END LOOP;
END $publish$;
COMMIT;
