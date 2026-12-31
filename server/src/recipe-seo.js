const fs = require('node:fs/promises');
const fsSync = require('node:fs');
const path = require('node:path');

const ORIGIN = 'https://plate.voronova.online';
const SITE_ORIGIN = 'https://voronova.online';
const SOCIAL_IMAGE = `${ORIGIN}/images/smartplate-share-v2.jpg`;
const RECIPE_CATEGORY_NAMES = {
  breakfasts: 'Завтраки',
  soups: 'Супы',
  mains: 'Горячее',
  cutlets: 'Котлеты',
  salads: 'Салаты',
  sides: 'Гарниры',
  pancakes: 'Блины и оладьи',
  spreads: 'Намазки',
  sauces: 'Соусы',
  bases: 'Основа',
  breads: 'Выпечка',
  drinks: 'Напитки',
};
const DEPLOYED_PLATFORM_DIR = path.resolve(__dirname, '..', '..', 'smartplate-platform');
const LOCAL_PLATFORM_DIR = path.resolve(__dirname, '..', '..', 'platform');

function platformDir() {
  return fsSync.existsSync(DEPLOYED_PLATFORM_DIR) ? DEPLOYED_PLATFORM_DIR : LOCAL_PLATFORM_DIR;
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function cleanText(value) {
  return String(value || '').replace(/\s+/g, ' ').trim();
}

function summary(value, maxLength = 180) {
  const text = cleanText(value);
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength + 1).replace(/\s+\S*$/, '').replace(/[\s,;:—-]+$/, '') + '…';
}

function absoluteImage(value) {
  if (!value) return SOCIAL_IMAGE;
  if (/^https?:\/\//i.test(value)) return value;
  // Same recipe library as _fixPhotoStr in data-v2.js. Other assets stay on plate.
  if (/^(?:\.\.\/|\/)?images\/recipes\//.test(value)) {
    return new URL(value, SITE_ORIGIN + '/').href;
  }
  return `${ORIGIN}/${String(value).replace(/^\/+/, '')}`;
}

function upsertMeta(document, attribute, key, content) {
  const tag = `<meta ${attribute}="${escapeHtml(key)}" content="${escapeHtml(content)}">`;
  const pattern = new RegExp(`<meta\\s+${attribute}=["']${key.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')}["'][^>]*>`, 'i');
  if (pattern.test(document)) return document.replace(pattern, () => tag);
  return document.replace(/<\/head>/i, () => `${tag}\n</head>`);
}

function upsertCanonical(document, canonical) {
  const tag = `<link rel="canonical" href="${escapeHtml(canonical)}">`;
  const pattern = /<link\s+rel=["']canonical["'][^>]*>/i;
  if (pattern.test(document)) return document.replace(pattern, tag);
  return document.replace(/<\/head>/i, `${tag}\n</head>`);
}

function recipeUrl(id) {
  return `${ORIGIN}/recipe.html?id=${encodeURIComponent(id)}`;
}

function recipeDescription(recipe) {
  return summary(recipe.quote) || `${recipe.name} — рецепт с расчётом КБЖУ в сервисе «Умная тарелка».`;
}

function recipeContentDescription(recipe) {
  const isFree = (recipe.access_level ? recipe.access_level === 'free' : recipe.is_free === true);
  return (isFree && cleanText(recipe.quote)) || recipeDescription(recipe);
}

function ingredientName(item) {
  return cleanText(typeof item === 'string' ? item : item && item.name).replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
}

function stepText(step) {
  return cleanText(typeof step === 'string' ? step : step && step.text);
}

function stepImage(step) {
  if (!step || typeof step !== 'object') return '';
  const photo = Array.isArray(step.photo)
    ? step.photo.find(item => typeof item === 'string' && item)
    : step.photo;
  if (typeof photo !== 'string' || !photo) return '';
  if (/^https?:\/\//i.test(photo)) return photo;
  // Recipe step photos are served by the main site, as in the recipe UI.
  try { return new URL(photo, SITE_ORIGIN + '/').href; }
  catch (_) { return ''; }
}

function stepName(text, index) {
  const firstSentence = cleanText(text).match(/^.*?[.!?](?:\s|$)/);
  return summary(firstSentence ? firstSentence[0] : text, 90) || `Шаг ${index + 1}`;
}

function recipeCategories(recipe) {
  const ids = Array.isArray(recipe.categories) && recipe.categories.length
    ? recipe.categories
    : (recipe.cat ? [recipe.cat] : []);
  return ids.map(id => RECIPE_CATEGORY_NAMES[id]).filter(Boolean).join(', ');
}

function buildSchema(recipe) {
  const isFree = (recipe.access_level ? recipe.access_level === 'free' : recipe.is_free === true);
  const schema = {
    '@context': 'https://schema.org',
    '@type': isFree ? 'Recipe' : 'WebPage',
    name: recipe.name,
    description: cleanText(recipe.seo_description) || recipeContentDescription(recipe),
    url: recipeUrl(recipe.id),
    image: [absoluteImage(recipe.photo)],
    author: { '@type': 'Person', name: 'Юлия Воронова', url: `${SITE_ORIGIN}/about.html` },
    isAccessibleForFree: isFree,
  };
  if (!isFree) return schema;

  const ingredients = (recipe.ingredients || []).map(ingredientName).filter(Boolean);
  const instructions = (recipe.steps || []).map((step, index) => {
    const text = stepText(step);
    if (!text) return null;
    const instruction = {
      '@type': 'HowToStep',
      name: stepName(text, index),
      text,
      url: `${recipeUrl(recipe.id)}#recipe-step-${index + 1}`,
    };
    const image = stepImage(step);
    if (image) instruction.image = image;
    return instruction;
  }).filter(Boolean);
  const category = recipeCategories(recipe);
  const keywords = (recipe.tags || []).map(cleanText).filter(Boolean);
  if (recipe.servings) schema.recipeYield = `${recipe.servings} порций`;
  if (Number(recipe.time_min) > 0) schema.totalTime = `PT${Number(recipe.time_min)}M`;
  if (ingredients.length) schema.recipeIngredient = ingredients;
  if (instructions.length) schema.recipeInstructions = instructions;
  if (category) schema.recipeCategory = category;
  if (keywords.length) schema.keywords = keywords.join(', ');
  schema.nutrition = {
    '@type': 'NutritionInformation',
    calories: `${Number(recipe.kcal || 0)} ккал`,
    proteinContent: `${Number(recipe.protein || 0)} г`,
    fatContent: `${Number(recipe.fat || 0)} г`,
    carbohydrateContent: `${Number(recipe.carbs || 0)} г`,
    fiberContent: `${Number(recipe.fiber || 0)} г`,
  };
  return schema;
}

const kitchenRecipes = new Set([
  'cutlets-chickpea-mushroom-dill', 'chickpea-sweet-potato-cutlets',
  'red-lentil-cutlets', 'cutlets-green-lentils-rice',
  'red-lentil-falafel', 'cutlets-chicken-red-lentils',
]);

function kitchenLink(recipe) {
  if (process.env.BELGRADE_ORDERS_ENABLED !== 'true' || !recipe.kitchen_available || !kitchenRecipes.has(recipe.id)) return '';
  const copy = recipe.id === 'red-lentil-falafel'
    ? 'Этот фалафель можно заказать замороженным.'
    : 'Эти котлеты можно заказать замороженными.';
  return `<a class="recipe-kitchen" href="/belgrade/#${recipe.id}">
    <img src="/belgrade/kitchen-logo.webp" width="66" height="66" alt="Кухня Юлии Вороновой">
    <span><strong>Живёте в Белграде?</strong>${copy}</span>
    <span class="recipe-kitchen-link">В меню Кухни →</span>
  </a>`;
}

// Preserve editorial choices first. Other published recipes are matched by category.
const relatedPicks = new Map([
  ['oatmeal', ['smoothie-oat-berries', 'side-tomato-oatmeal']],
  ['baked-oatmeal-apples-cinnamon', ['millet-pancakes-apple', 'pie-plums-wholegrain']],
  ['toast-sardines-roasted-tomatoes', ['toast-tuna-avocado', 'toast-chickpea-olives']],
  ['toast-tuna-avocado', ['toast-sardines-roasted-tomatoes']],
  ['toast-white-bean-spread', ['toast-red-bean-spread', 'toast-red-lentil-spread']],
  ['red-lentil-mushroom-soup', ['buckwheat-quinoa-soup']],
  ['toast-green-lentil-pate', ['toast-red-lentil-spread']],
  ['soup-lentil-carrot', ['soup-tomato-red-lentil-roasted-peppers-tahini', 'soup-roasted-pumpkin-sweet-potato']],
  ['soup-roasted-pumpkin-sweet-potato', ['soup-lentil-carrot', 'soup-tomato-red-lentil-roasted-peppers-tahini']],
  ['cabbage-rice-lentils-salmon', ['seabass-capers-pepper-salsa', 'salmon-ukha']],
  ['salmon-ukha', ['cabbage-rice-lentils-salmon', 'salmon-cauliflower-cutlets', 'seabass-capers-pepper-salsa']],
  ['side-bulgur', ['side-brown-rice', 'side-pasta-wholegrain', 'side-buckwheat-quinoa']],
  ['salad-seasonal-vegetables-soy-dressing', ['vegetable-plate']],
  ['lentil-mushroom-pilaf', ['stewed-chickpeas-tomato']],
  ['ww-crackers', ['lentil-crackers', 'oregano-croutons']],
  ['salmon-cauliflower-cutlets', ['cutlets-salmon-cod-broccoli', 'cutlets-cod-cauliflower', 'seabass-capers-pepper-salsa']],
  ['cutlets-cod-cauliflower', ['salmon-cauliflower-cutlets', 'cutlets-salmon-cod-broccoli', 'seabass-capers-pepper-salsa']],
  ['cutlets-salmon-cod-broccoli', ['cutlets-cod-cauliflower', 'salmon-cauliflower-cutlets', 'salmon-ukha']],
  ['nut-omelet', ['tofu-scramble', 'lentil-pancakes-gf', 'toast-chickpea-olives']],
  ['red-lentil-cutlets', ['cutlets-green-lentils-rice', 'cutlets-chickpea-mushroom-dill', 'red-lentil-falafel']],
  ['cutlets-green-lentils-rice', ['red-lentil-cutlets', 'cutlets-chickpea-mushroom-dill', 'chickpea-sweet-potato-cutlets']],
  ['smoothie-oat-berries', ['oatmeal', 'baked-oatmeal-apples-cinnamon', 'granola-pumpkin-puree']],
  ['pie-plums-wholegrain', ['baked-oatmeal-apples-cinnamon', 'millet-pancakes-apple', 'wholegrain-wheat-pancakes']],
]);

function relatedIds(id) {
  return relatedPicks.get(id) || [];
}

function relatedRecipes(recipe) {
  const picks = relatedIds(recipe.id);
  const ingredients = recipe.main_ingredients || [];
  const tags = ['растительное', 'рыбное', 'бобовые'].filter(tag => recipe.tags?.includes(tag));
  const firstWord = name => cleanText(name).split(' ')[0].toLowerCase();
  const score = item => {
    const index = picks.indexOf(item.id);
    if (index !== -1) return 1000 - index;
    const shared = (item.main_ingredients || []).filter(id => ingredients.includes(id)).length;
    const type = firstWord(item.name) === firstWord(recipe.name);
    return shared * 8 + (type ? 5 : 0) + tags.filter(tag => item.tags?.includes(tag)).length * 3;
  };
  const candidates = (recipe.related || [])
    .filter(item => item.id !== recipe.id && item.photo && item.name)
    .map(item => ({ item, score: score(item) }))
    .sort((a, b) => b.score - a.score || a.item.id.localeCompare(b.item.id));
  const cards = candidates.slice(0, 3).map(({ item }) => {
    const open = item.access_level ? item.access_level === 'free' : item.is_free;
    const time = cleanText(item.time_label).replace(/ минут$/, ' мин') || (item.time_min ? `${item.time_min} мин` : '');
    return `<a href="${escapeHtml(recipeUrl(item.id))}" data-related-id="${escapeHtml(item.id)}">
      <img src="${escapeHtml(absoluteImage(item.photo))}" alt="" loading="lazy" decoding="async">
      <span><small>${escapeHtml(time)}<em class="${open ? 'is-open' : ''}">${open ? 'Весь рецепт' : 'Превью'}</em></small><b>${escapeHtml(item.name)}</b></span>
    </a>`;
  });
  return cards.length ? `<section class="recipe-related" aria-labelledby="recipe-related-title">
    <h2 id="recipe-related-title">Похожие рецепты</h2>
    <div class="recipe-related-grid">${cards.join('')}</div>
  </section>` : '';
}

function buildArticle(recipe) {
  const isFree = (recipe.access_level ? recipe.access_level === 'free' : recipe.is_free === true);
  const previewIngredients = !isFree && Array.isArray(recipe.preview_ingredients)
    ? recipe.preview_ingredients.slice(0, 3).map(ingredientName).filter(Boolean)
    : [];
  const previewStep = previewIngredients.length && Array.isArray(recipe.preview_steps)
    ? stepText(recipe.preview_steps[0])
    : '';
  const tags = (recipe.tags || []).map(tag => `<li>${escapeHtml(tag)}</li>`).join('');
  const ingredients = isFree
    ? (recipe.ingredients || []).map(ingredientName).filter(Boolean).map(item => `<li>${escapeHtml(item)}</li>`).join('')
    : '';
  const steps = isFree
    ? (recipe.steps || []).map(stepText).map((item, index) => item ? `<li id="recipe-step-${index + 1}">${escapeHtml(item)}</li>` : '').join('')
    : '';
  return `
<article id="seo-recipe-content" class="seo-recipe-content" data-recipe-id="${escapeHtml(recipe.id)}">
  <div class="seo-recipe-inner">
    <p class="seo-recipe-kicker">Умная тарелка · рецепт · <a href="${SITE_ORIGIN}/about.html">Юлия Воронова</a></p>
    <h1>${escapeHtml(recipe.name)}</h1>
    ${ingredients && steps ? '<nav aria-label="К разделам рецепта"><a href="#recipe-ingredients">Ингредиенты</a> · <a href="#recipe-directions">Приготовление</a></nav>' : ''}
    <img src="${escapeHtml(absoluteImage(recipe.photo))}" alt="${escapeHtml(recipe.name)}" width="1200" height="630">
    ${kitchenLink(recipe)}
    <p class="seo-recipe-description">${escapeHtml(cleanText(recipe.quote) || recipeContentDescription(recipe))}</p>
    <dl class="seo-recipe-nutrition"><div><dt>Время</dt><dd>${Number(recipe.time_min || 0)} мин.</dd></div><div><dt>Калорийность</dt><dd>${Number(recipe.kcal || 0)} ккал</dd></div><div><dt>Белки</dt><dd>${Number(recipe.protein || 0)} г</dd></div><div><dt>Жиры</dt><dd>${Number(recipe.fat || 0)} г</dd></div><div><dt>Углеводы</dt><dd>${Number(recipe.carbs || 0)} г</dd></div></dl>
    ${tags ? `<ul class="seo-recipe-tags">${tags}</ul>` : ''}
    ${ingredients ? `<h2 id="recipe-ingredients">Ингредиенты</h2><ul>${ingredients}</ul>` : ''}
    ${steps ? `<h2 id="recipe-directions">Приготовление</h2><ol>${steps}</ol>` : ''}
    ${previewIngredients.length ? `<section class="seo-recipe-preview">
      <h2>Ингредиенты — превью</h2>
      ${recipe.servings ? `<p>Количество порций: ${Number(recipe.servings)}</p>` : ''}
      ${recipe.ingredient_count ? `<p>Всего ингредиентов: ${Number(recipe.ingredient_count)}</p>` : ''}
      <ul>${previewIngredients.map(name => `<li>${escapeHtml(name)}</li>`).join('')}</ul>
      ${previewStep ? `<h2>Приготовление — первый шаг</h2>
      ${recipe.step_count ? `<p>Всего шагов: ${Number(recipe.step_count)}</p>` : ''}
      <p>${escapeHtml(previewStep)}</p>` : ''}
    </section>` : ''}
    ${isFree ? '' : '<p>Полный список ингредиентов и пошаговое приготовление доступны участникам сервиса.</p>'}
    <p><a href="${escapeHtml(recipeUrl(recipe.id))}#recipe">Открыть рецепт в «Умной тарелке»</a></p>
    ${relatedRecipes(recipe)}
  </div>
</article>`;
}

function renderRecipeDocument(template, recipe) {
  const canonical = recipeUrl(recipe.id);
  const description = cleanText(recipe.seo_description) || recipeDescription(recipe);
  const title = `${recipe.name} — рецепт | Умная тарелка`;
  const schema = JSON.stringify(buildSchema(recipe)).replace(/</g, '\\u003c');
  const head = `
<script id="smartplate-page-schema" type="application/ld+json">${schema}</script>
<style>body{visibility:visible!important}.seo-recipe-content{max-width:1040px;margin:0 auto;padding:112px 24px 64px;background:#fff;color:#1f2720;font:16px/1.6 Montserrat,Arial,sans-serif}.seo-recipe-inner{max-width:760px}.seo-recipe-kicker{font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#8a481f}.seo-recipe-content h1,.seo-recipe-content h2{font-family:"Cormorant Garamond",Georgia,serif;line-height:1.05}.seo-recipe-content h1{font-size:clamp(42px,7vw,70px);margin:0 0 24px}.seo-recipe-content h2{font-size:32px;margin:36px 0 12px}.seo-recipe-content img{display:block;width:100%;height:auto;max-height:500px;object-fit:cover;margin:24px 0}.seo-recipe-description{font-size:19px}.seo-recipe-nutrition{display:flex;flex-wrap:wrap;gap:8px 24px;margin:24px 0}.seo-recipe-nutrition div{display:flex;gap:6px}.seo-recipe-nutrition dt{font-weight:700}.seo-recipe-nutrition dd{margin:0}.seo-recipe-tags{display:flex;flex-wrap:wrap;gap:8px;padding:0;list-style:none}.seo-recipe-tags li{padding:3px 8px;border:1px solid #d9c9bc;font-size:13px}.seo-recipe-content a{color:#7c3b1c;font-weight:700}</style>`;
  let document = template
    .replace(/<title>[^<]*<\/title>/i, `<title>${escapeHtml(title)}</title>`);
  document = upsertMeta(document, 'name', 'description', description);
  document = upsertCanonical(document, canonical);
  document = upsertMeta(document, 'property', 'og:title', title);
  document = upsertMeta(document, 'property', 'og:description', description);
  document = upsertMeta(document, 'property', 'og:url', canonical);
  document = upsertMeta(document, 'property', 'og:type', (recipe.access_level ? recipe.access_level === 'free' : recipe.is_free === true) ? 'article' : 'website');
  document = upsertMeta(document, 'property', 'og:image', SOCIAL_IMAGE);
  document = upsertMeta(document, 'property', 'og:image:url', SOCIAL_IMAGE);
  document = upsertMeta(document, 'property', 'og:image:secure_url', SOCIAL_IMAGE);
  document = upsertMeta(document, 'property', 'og:image:type', 'image/jpeg');
  document = upsertMeta(document, 'property', 'og:image:alt', recipe.name);
  document = upsertMeta(document, 'name', 'twitter:title', title);
  document = upsertMeta(document, 'name', 'twitter:description', description);
  document = upsertMeta(document, 'name', 'twitter:image', SOCIAL_IMAGE);
  document = upsertMeta(document, 'name', 'twitter:image:alt', recipe.name);
  return document
    .replace(/<\/head>/i, () => `${head}\n</head>`)
    .replace(/<body([^>]*)>/i, `<body$1>${buildArticle(recipe)}`);
}

async function readRecipeTemplate() {
  return fs.readFile(path.join(platformDir(), 'recipe.html'), 'utf8');
}

module.exports = { buildSchema, renderRecipeDocument, readRecipeTemplate, relatedIds };
