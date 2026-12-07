-- Add oat flour to «Чем заменить» for chickpea flour in the cutlets category.
-- Run with psql -X -v ON_ERROR_STOP=1 -v dry_run=on to inspect without committing.

BEGIN;
SET LOCAL lock_timeout = '10s';

-- Keep recipe edits and category changes from racing the ingredient update.
LOCK TABLE recipes, recipe_categories IN SHARE ROW EXCLUSIVE MODE;

CREATE TEMP TABLE cutlet_flour_swaps ON COMMIT DROP AS
SELECT r.id, r.name, r.is_published, i.position, i.ingredient,
       display.name AS ingredient_name, display.swap AS previous_swap,
       CASE
         -- Older recipes stored the opt-out action in the swap field.
         WHEN display.swap ~* '^[[:space:]]*можно[[:space:]]+без[[:space:]]+(него|неё|нее|них)([[:space:].,!;:—-]|$)'
           THEN i.ingredient || jsonb_build_object(
             'omit', coalesce(nullif(i.ingredient->>'omit', ''), display.swap),
             'swap', 'Овсяная мука'
           )
         WHEN display.swap ~* 'овсяная[[:space:]]+мука|мука[[:space:]]+овсяная'
           THEN i.ingredient
         WHEN jsonb_typeof(i.ingredient) = 'string'
           THEN jsonb_build_object('name', display.name, 'swap', 'Овсяная мука')
         ELSE i.ingredient || jsonb_build_object(
           'swap', concat_ws('; ', NULLIF(btrim(display.swap), ''), 'Овсяная мука')
         )
       END AS replacement
FROM recipes r
CROSS JOIN LATERAL jsonb_array_elements(r.ingredients) WITH ORDINALITY AS i(ingredient, position)
CROSS JOIN LATERAL (
  SELECT CASE jsonb_typeof(i.ingredient)
           WHEN 'string' THEN i.ingredient #>> '{}'
           WHEN 'object' THEN i.ingredient->>'name'
         END AS name,
         i.ingredient->>'swap' AS swap
) display
WHERE (
  r.cat = 'cutlets'
  OR EXISTS (
    SELECT 1 FROM recipe_categories rc
    WHERE rc.recipe_id = r.id AND rc.category_id = 'cutlets'
  )
)
AND btrim(display.name) ~* '^(нутовая[[:space:]]+мука|мука[[:space:]]+нутовая)([[:space:]]|[:—–-]|$)';

WITH updated_ingredients AS (
  SELECT r.id, jsonb_agg(coalesce(s.replacement, i.ingredient) ORDER BY i.position) AS ingredients
  FROM recipes r
  CROSS JOIN LATERAL jsonb_array_elements(r.ingredients) WITH ORDINALITY AS i(ingredient, position)
  LEFT JOIN cutlet_flour_swaps s ON s.id = r.id AND s.position = i.position
  WHERE r.id IN (SELECT id FROM cutlet_flour_swaps WHERE replacement IS DISTINCT FROM ingredient)
  GROUP BY r.id
)
UPDATE recipes r
SET ingredients = u.ingredients, updated_at = now()
FROM updated_ingredients u
WHERE r.id = u.id;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM cutlet_flour_swaps) THEN
    RAISE EXCEPTION 'No cutlet recipes with chickpea flour found';
  END IF;
  IF EXISTS (
    SELECT 1 FROM cutlet_flour_swaps s JOIN recipes r ON r.id = s.id
    WHERE (r.ingredients -> (s.position::integer - 1)) IS DISTINCT FROM s.replacement
  ) THEN
    RAISE EXCEPTION 'Ingredient readback differs from the planned oat flour substitutions';
  END IF;
END $$;

SELECT id, name, is_published, ingredient_name, previous_swap, replacement->>'swap' AS swap,
       replacement IS DISTINCT FROM ingredient AS changed
FROM cutlet_flour_swaps
ORDER BY id, position;

\if :{?dry_run}
  \if :dry_run
    ROLLBACK;
  \else
    COMMIT;
  \endif
\else
  COMMIT;
\endif
