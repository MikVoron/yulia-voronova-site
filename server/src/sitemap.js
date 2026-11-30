const fs = require('node:fs/promises');
const fsSync = require('node:fs');
const path = require('node:path');
const { listStaticIngredients } = require('./ingredient-seo');

const ORIGIN = 'https://plate.voronova.online';
const LOCAL_SITEMAP_PATH = path.resolve(__dirname, '..', '..', 'platform', 'sitemap.xml');
const DEPLOYED_SITEMAP_PATH = path.resolve(__dirname, '..', '..', 'smartplate-platform', 'sitemap.xml');

function defaultSitemapPath() {
  return fsSync.existsSync(path.dirname(DEPLOYED_SITEMAP_PATH))
    ? DEPLOYED_SITEMAP_PATH
    : LOCAL_SITEMAP_PATH;
}

function xmlEscape(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function urlEntry(url) {
  return `  <url>\n    <loc>${xmlEscape(url)}</loc>\n  </url>`;
}

function buildSitemap({ recipes, categories, ingredients }) {
  const urls = [
    `${ORIGIN}/`,
    `${ORIGIN}/belgrade/`,
    `${ORIGIN}/harvard-plate.html`,
    `${ORIGIN}/category.html`,
    ...(recipes.some(recipe => recipe?.is_guest_accessible === true) ? [`${ORIGIN}/category.html?free=1`] : []),
    `${ORIGIN}/how-subscription-works.html`,
    `${ORIGIN}/personal-data-processing-policy.html`,
    ...categories.filter(item => item && item.id).map(item => `${ORIGIN}/category.html?cat=${encodeURIComponent(item.id)}`),
    ...ingredients.filter(item => item && item.id).map(item => `${ORIGIN}/ingredient.html?id=${encodeURIComponent(item.id)}`),
    ...recipes.filter(item => item && item.id).map(item => `${ORIGIN}/recipe.html?id=${encodeURIComponent(item.id)}`),
  ];
  const uniqueUrls = [...new Set(urls)];
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...uniqueUrls.map(urlEntry),
    '</urlset>',
    '',
  ].join('\n');
}

function selectIndexableIngredients(usedIngredients, catalogIngredients, staticIngredients) {
  const knownIds = new Set([...catalogIngredients, ...staticIngredients]
    .filter(item => item && item.id)
    .map(item => item.id));
  return [...new Map(usedIngredients
    .filter(item => item && knownIds.has(item.id))
    .map(item => [item.id, { id: item.id }])).values()];
}

async function refreshSitemap(db, options = {}) {
  // Route tests use lightweight DB stubs; never let a test request overwrite
  // the checked-in sitemap with fixture data.
  if (process.env.VITEST && !options.output) return { skipped: true, urlCount: 0 };
  const { xml, urlCount } = await generateSitemap(db);
  const output = options.output || process.env.SMARTPLATE_SITEMAP_PATH || defaultSitemapPath();
  const temporaryOutput = `${output}.${process.pid}.tmp`;
  await fs.writeFile(temporaryOutput, xml, 'utf8');
  await fs.rename(temporaryOutput, output);
  return { output, urlCount };
}

async function generateSitemap(db) {
  const [recipesResult, categoriesResult, catalogResult, usedIngredientsResult, staticIngredients] = await Promise.all([
    db.query(`SELECT id,
                     COALESCE(NULLIF(access_level, ''), CASE WHEN is_free THEN 'free' ELSE 'pro' END) = 'free' AS is_guest_accessible
                FROM recipes WHERE is_published = true ORDER BY sort_order, created_at`),
    db.query('SELECT id FROM categories ORDER BY sort_order, id'),
    db.query('SELECT id FROM ingredient_catalog ORDER BY group_id, sort_order, id'),
    db.query(`SELECT DISTINCT unnest(main_ingredients) AS id
                FROM recipes
               WHERE is_published = true
               ORDER BY id`),
    listStaticIngredients(),
  ]);
  const xml = buildSitemap({
    recipes: recipesResult.rows,
    categories: categoriesResult.rows,
    ingredients: selectIndexableIngredients(usedIngredientsResult.rows, catalogResult.rows, staticIngredients),
  });
  return { xml, urlCount: (xml.match(/<loc>/g) || []).length };
}

async function refreshSitemapSafely(db, log) {
  try {
    const result = await generateSitemap(db);
    log.info({ sitemap: { dynamic: true, urlCount: result.urlCount } }, 'SmartPlate dynamic sitemap validated');
  } catch (error) {
    // Sitemap is derived SEO data. Do not roll back a successfully saved recipe
    // if generation is temporarily unavailable.
    log.error({ err: error }, 'SmartPlate sitemap validation failed');
  }
}

module.exports = { buildSitemap, generateSitemap, refreshSitemap, refreshSitemapSafely, selectIndexableIngredients };
