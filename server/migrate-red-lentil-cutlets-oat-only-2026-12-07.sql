-- Keep oat flour as the sole chickpea-flour substitute in red lentil patties.
BEGIN;
SET LOCAL lock_timeout = '10s';

DO $$
DECLARE
  current_ingredients jsonb;
  flour jsonb;
  flour_position integer;
  replacement jsonb;
BEGIN
  SELECT ingredients INTO STRICT current_ingredients
  FROM recipes WHERE id = 'red-lentil-cutlets' FOR UPDATE;

  SELECT ingredient, (position - 1)::integer INTO STRICT flour, flour_position
  FROM jsonb_array_elements(current_ingredients) WITH ORDINALITY AS i(ingredient, position)
  WHERE ingredient->>'name' ~* '^(нутовая[[:space:]]+мука|мука[[:space:]]+нутовая)([[:space:]:—–-]|$)';

  replacement := jsonb_set(flour, '{swap}', to_jsonb('Овсяная мука'::text));
  IF jsonb_typeof(flour->'swap_options') = 'array' THEN
    SELECT jsonb_set(replacement, '{swap_options}', coalesce(jsonb_agg(option ORDER BY position), '[]'::jsonb))
    INTO replacement
    FROM jsonb_array_elements(flour->'swap_options') WITH ORDINALITY AS o(option, position)
    WHERE option->>'name' ~* '^(овсяная[[:space:]]+мука|мука[[:space:]]+овсяная)([[:space:]:—–-]|$)';
  END IF;

  IF replacement IS DISTINCT FROM flour THEN
    UPDATE recipes
    SET ingredients = jsonb_set(current_ingredients, ARRAY[flour_position::text], replacement),
        updated_at = now()
    WHERE id = 'red-lentil-cutlets';
  END IF;
END $$;

SELECT ingredient->>'name' AS ingredient, ingredient->>'swap' AS substitute
FROM recipes CROSS JOIN LATERAL jsonb_array_elements(ingredients) AS i(ingredient)
WHERE id = 'red-lentil-cutlets'
  AND ingredient->>'name' ~* '^(нутовая[[:space:]]+мука|мука[[:space:]]+нутовая)([[:space:]:—–-]|$)';

COMMIT;
