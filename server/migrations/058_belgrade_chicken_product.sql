BEGIN;

ALTER TABLE belgrade_shop_products
    ADD COLUMN IF NOT EXISTS published boolean NOT NULL DEFAULT true,
    ADD COLUMN IF NOT EXISTS pickup_allowed boolean NOT NULL DEFAULT true,
    ADD COLUMN IF NOT EXISTS delivery_allowed boolean NOT NULL DEFAULT true,
    ADD COLUMN IF NOT EXISTS details jsonb,
    ADD COLUMN IF NOT EXISTS revision integer NOT NULL DEFAULT 1;

ALTER TABLE belgrade_shop_order_lines ADD COLUMN IF NOT EXISTS product_names jsonb;

INSERT INTO belgrade_shop_products (id, unit_price_rsd, published, orderable, delivery_allowed, details) VALUES
('cutlets-chicken-red-lentils', 590, false, false, false,
  '{
    "photo":"/images/recipes/cutlets-chicken-red-lentils/cutlets-chicken-red-lentils-cover.webp",
    "pieces":4,"weightGrams":360,
    "texts":{
      "ru":{"name":"Куриные котлеты с красной чечевицей","description":"Домашние котлеты из куриного филе с добавлением красной чечевицы. Заморожены сырыми — остаётся приготовить дома.","ingredients":"Куриное филе, красная чечевица, репчатый лук, чеснок, соль, паприка."},
      "sr-Latn":{"name":"Pileće pljeskavice sa crvenim sočivom","description":"Domaće pljeskavice od pilećeg filea sa crvenim sočivom. Zamrznute su sirove i spremne za pripremu kod kuće.","ingredients":"Pileći file, crveno sočivo, crni luk, beli luk, so, mlevena paprika."},
      "en":{"name":"Chicken Patties with Red Lentils","description":"Homemade chicken breast patties with red lentils. Frozen raw, ready to cook at home.","ingredients":"Chicken breast, red lentils, onion, garlic, salt, paprika."}
    }
  }'::jsonb)
ON CONFLICT (id) DO NOTHING;

COMMIT;
