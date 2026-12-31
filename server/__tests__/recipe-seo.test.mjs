import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import recipeSeo from '../src/recipe-seo.js';

const template = '<!doctype html><html><head><title>Recipe</title><meta name="description" content="old"><meta property="og:title" content="old title"><meta property="og:description" content="old description"><meta property="og:image" content="old.webp"><meta name="twitter:title" content="old title"></head><body><main id="page-content"></main></body></html>';
const productionTemplate = fs.readFileSync(path.resolve(import.meta.dirname, '../../platform/recipe.html'), 'utf8');

describe('related recipe cards', () => {
  const render = related => recipeSeo.renderRecipeDocument(template, {
    id: 'nut-omelet', name: 'Нутовый омлет', access_level: 'trial', related,
  });
  const dish = (id, fields = {}) => ({
    id, name: id, photo: 'images/' + id + '.webp', time_min: 20, access_level: 'trial', ...fields,
  });

  it('preserves editorial order and excludes the current dish and private fields', () => {
    const picks = recipeSeo.relatedIds('nut-omelet');
    const html = render([dish('nut-omelet'), dish('other'), ...picks.slice().reverse().map(id =>
      dish(id, { steps: ['secret-step'], ingredients: ['secret-ingredient'] }))]);
    expect([...html.matchAll(/data-related-id="([^"]+)"/g)].map(m => m[1])).toEqual(picks);
    expect(html).toContain('href="https://plate.voronova.online/recipe.html?id=tofu-scramble"');
    expect(html).not.toContain('secret-');
  });

  it('omits empty groups, escapes text and distinguishes guest access', () => {
    expect(render([dish('missing', { photo: null })])).not.toContain('Похожие рецепты');
    const html = render([dish('a', { name: '<b>test</b>', time_label: '40–50 минут', access_level: 'free' }), dish('b')]);
    expect(html).toContain('&lt;b&gt;test&lt;/b&gt;');
    expect(html).toContain('40–50 мин');
    expect(html).toContain('Весь рецепт');
    expect(html).toContain('Превью');
  });

  it('prefers a shared main ingredient over an unrelated category peer', () => {
    const html = recipeSeo.renderRecipeDocument(template, {
      id: 'example', name: 'Соус', main_ingredients: ['tomatoes'],
      related: [dish('a'), dish('b'), dish('c'), dish('z', { main_ingredients: ['tomatoes'] })],
    });
    expect(html.match(/data-related-id="([^"]+)"/)?.[1]).toBe('z');
  });
});

describe('server recipe SEO document', () => {
  it('links only available matching dishes without exposing locked instructions', () => {
    const render = (id, available = true) => recipeSeo.renderRecipeDocument(template, {
      id, name: 'Блюдо', access_level: 'premium', kitchen_available: available,
      steps: [{ text: 'Закрытый шаг' }],
    });
    try {
      vi.stubEnv('BELGRADE_ORDERS_ENABLED', 'true');
      for (const id of ['cutlets-chickpea-mushroom-dill', 'chickpea-sweet-potato-cutlets',
        'red-lentil-cutlets', 'cutlets-green-lentils-rice', 'red-lentil-falafel', 'cutlets-chicken-red-lentils']) {
        const html = render(id);
        expect(html).toContain(`href="/belgrade/#${id}"`);
        expect(html).toContain(id === 'red-lentil-falafel' ? 'Этот фалафель' : 'Эти котлеты');
        expect(html).not.toContain('Закрытый шаг');
        expect(render(id, false)).not.toContain('/belgrade/#');
      }
      expect(render('nut-omelet')).not.toContain('/belgrade/#');
      vi.stubEnv('BELGRADE_ORDERS_ENABLED', 'false');
      expect(render('red-lentil-cutlets')).not.toContain('/belgrade/#');
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it.each(['free', 'pro'])('keeps the author quote independent of %s metadata', access_level => {
    const recipe = { id: 'pasta', name: 'Паста', quote: 'Текст автора', access_level };
    const render = seo_description => recipeSeo.renderRecipeDocument(template, { ...recipe, seo_description });
    const html = render('Паста & "соус" $&');
    expect(html.split('content="Паста &amp; &quot;соус&quot; $&amp;"')).toHaveLength(4);
    expect(html).toContain('"description":"Паста & \\"соус\\" $&"');
    expect(html).toContain('<p class="seo-recipe-description">Текст автора</p>');
    expect(render('  ')).toContain('name="description" content="Текст автора"');
  });

  it('renders canonical metadata and public recipe content', () => {
    const html = recipeSeo.renderRecipeDocument(template, {
      id: 'free-pasta', name: 'Паста', quote: 'Описание рецепта', photo: 'images/pasta.webp',
      access_level: 'free', time_min: 25, kcal: 320, protein: 12, fat: 8, carbs: 50,
      ingredients: [{ name: 'Паста: 200 г' }],
      steps: [{ text: 'Сварите пасту.', photo: ['images/pasta-step.webp'] }],
      cat: 'mains', categories: ['mains'], tags: ['растительное'],
    });
    expect(html).toContain('<link rel="canonical" href="https://plate.voronova.online/recipe.html?id=free-pasta">');
    expect(html).toContain('<meta property="og:url" content="https://plate.voronova.online/recipe.html?id=free-pasta">');
    expect(html).toContain('<meta property="og:title" content="Паста — рецепт | Умная тарелка">');
    expect(html).toContain('<meta property="og:image" content="https://plate.voronova.online/images/smartplate-share-v2.jpg">');
    expect(html).toContain('<meta property="og:image:type" content="image/jpeg">');
    expect(html).toContain('<meta name="twitter:image" content="https://plate.voronova.online/images/smartplate-share-v2.jpg">');
    expect(html).toContain('<script id="smartplate-page-schema" type="application/ld+json">');
    expect(html).toContain('<h1>Паста</h1>');
    expect(html).toContain('<img src="https://plate.voronova.online/images/pasta.webp"');
    expect(html).toContain('"image":["https://plate.voronova.online/images/pasta.webp"]');
    expect(html).toContain('Паста: 200 г');
    expect(html).toContain('"@type":"Recipe"');
    expect(html).toContain('"url":"https://plate.voronova.online/recipe.html?id=free-pasta#recipe-step-1"');
    expect(html).toContain('"image":"https://voronova.online/images/pasta-step.webp"');
    expect(html).toContain('"recipeCategory":"Горячее"');
    expect(html).toContain('"keywords":"растительное"');
    expect(html).toContain('<li id="recipe-step-1">Сварите пасту.</li>');
    expect(html).toContain('body{visibility:visible!important}');
    expect(html.match(/property="og:title"/g)).toHaveLength(1);
    expect(html.match(/property="og:description"/g)).toHaveLength(1);
    expect(html.match(/property="og:image"/g)).toHaveLength(1);
  });

  it('uses only available step images and trustworthy category metadata', () => {
    const schema = recipeSeo.buildSchema({
      id: 'vegetable-side', name: 'Овощной гарнир', access_level: 'free',
      cat: 'sides', categories: ['sides', 'mains'], tags: ['растительное', 'без сои'],
      steps: [
        'Нарежьте овощи.',
        { text: 'Запеките до готовности.', photo: ['images/step-2-a.webp', 'images/step-2-b.webp'] },
      ],
    });

    expect(schema.recipeCategory).toBe('Гарниры, Горячее');
    expect(schema.keywords).toBe('растительное, без сои');
    expect(schema.recipeInstructions).toEqual([
      {
        '@type': 'HowToStep',
        name: 'Нарежьте овощи.',
        text: 'Нарежьте овощи.',
        url: 'https://plate.voronova.online/recipe.html?id=vegetable-side#recipe-step-1',
      },
      {
        '@type': 'HowToStep',
        name: 'Запеките до готовности.',
        text: 'Запеките до готовности.',
        url: 'https://plate.voronova.online/recipe.html?id=vegetable-side#recipe-step-2',
        image: 'https://voronova.online/images/step-2-a.webp',
      },
    ]);
    expect(schema).not.toHaveProperty('aggregateRating');
    expect(schema).not.toHaveProperty('recipeCuisine');
    expect(schema).not.toHaveProperty('video');
  });

  it('does not expose paid recipe instructions', () => {
    const html = recipeSeo.renderRecipeDocument(template, {
      id: 'paid-pasta', name: 'Платная паста', access_level: 'pro',
      ingredients: [{ name: 'Секретный ингредиент' }], steps: [{ text: 'Секретный шаг', photo: 'images/private-step.webp' }],
    });
    expect(html).not.toContain('Секретный ингредиент');
    expect(html).not.toContain('Секретный шаг');
    expect(html).not.toContain('private-step.webp');
    expect(html).toContain('"@type":"WebPage"');
  });

  it('renders the public guest projection without exposing the private recipe', () => {
    const html = recipeSeo.renderRecipeDocument(template, {
      id: 'paid-preview', name: 'Котлеты', access_level: 'trial', servings: 8,
      ingredients: [{ name: 'Чечевица: 350 г' }, { name: 'Секретный ингредиент' }],
      steps: [{ text: 'Замочите чечевицу', photo: 'private-step.webp' }, { text: 'Секретный шаг' }],
      preview_ingredients: [{ name: 'Чечевица' }, { name: 'Лук' }, { name: 'Морковь' }],
      preview_steps: [{ text: 'Замочите чечевицу' }], ingredient_count: 10, step_count: 8,
    });
    expect(html).toContain('<li>Чечевица</li>');
    expect(html).toContain('<p>Замочите чечевицу</p>');
    expect(html).toContain('Количество порций: 8');
    expect(html).toContain('Всего шагов: 8');
    expect(html).not.toContain('350 г');
    expect(html).not.toContain('Секретный');
    expect(html).not.toContain('private-step.webp');
    expect(html).toContain('"@type":"WebPage"');
  });

  it.each(['images/', '/images/', '../images/'])('uses the main site for %srecipes/ covers and related dishes', prefix => {
    const html = recipeSeo.renderRecipeDocument(template, {
      id: 'toast', name: 'Тост', access_level: 'free', photo: prefix + 'recipes/toast/cover.webp',
      ingredients: ['Хлеб'], steps: ['Поджарьте хлеб.'],
      related: [{ id: 'pate', name: 'Паштет', photo: prefix + 'recipes/pate/cover.webp', access_level: 'pro' }],
    });
    expect(html).toContain('"image":["https://voronova.online/images/recipes/toast/cover.webp"]');
    expect(html).toContain('<img src="https://voronova.online/images/recipes/toast/cover.webp"');
    expect(html).toContain('<img src="https://voronova.online/images/recipes/pate/cover.webp"');
    expect(html).toContain('href="https://voronova.online/about.html"');
    expect(html).toContain('"url":"https://voronova.online/about.html"');
    for (const id of ['recipe-ingredients', 'recipe-directions']) {
      expect(html).toContain(`href="#${id}"`);
      expect(html).toContain(`<h2 id="${id}">`);
    }
  });

  it('keeps absolute covers and does not link to full instructions from a preview', () => {
    const photo = 'https://plate.voronova.online/images/recipes/custom/cover.webp?v=1';
    const html = recipeSeo.renderRecipeDocument(template, {
      id: 'custom', name: 'Тост', access_level: 'pro', photo, steps: ['private step'],
      ingredients: ['private ingredient'], preview_ingredients: ['Хлеб'], preview_steps: ['Нарежьте хлеб.'],
    });
    expect(html).toContain(`"image":["${photo}"]`);
    expect(html).not.toContain('href="#recipe-directions"');
    expect(html).not.toContain('private');
  });

  it('resolves relative step photos without changing absolute URLs or unrelated covers', () => {
    const schema = recipeSeo.buildSchema({
      id: 'photo-paths', name: 'Photos', access_level: 'free', photo: 'images/cover.webp',
      steps: [
        { text: 'First', photo: 'images/one.webp' },
        { text: 'Second', photo: '/images/two.webp' },
        { text: 'Third', photo: 'https://example.com/three.webp?v=1' },
        { text: 'Fourth', photo: [null, '', '../images/four.webp', 'images/other.webp'] },
        { text: 'Fifth', photo: true },
        { text: 'Sixth' },
      ],
    });
    expect(schema.image).toEqual(['https://plate.voronova.online/images/cover.webp']);
    expect(schema.recipeInstructions.map(step => step.image)).toEqual([
      'https://voronova.online/images/one.webp',
      'https://voronova.online/images/two.webp',
      'https://example.com/three.webp?v=1',
      'https://voronova.online/images/four.webp',
      undefined, undefined,
    ]);
  });

  it('replaces generic metadata in the production template without duplicates', () => {
    const html = recipeSeo.renderRecipeDocument(productionTemplate, {
      id: 'free-pasta', name: 'Паста', quote: 'Описание рецепта', photo: 'images/pasta.webp',
      access_level: 'free', ingredients: [{ name: 'Паста: 200 г' }], steps: [{ text: 'Сварите пасту.' }],
    });
    expect(html).toContain('<title>Паста — рецепт | Умная тарелка</title>');
    expect(html).toContain('<meta property="og:url" content="https://plate.voronova.online/recipe.html?id=free-pasta">');
    expect(html.match(/rel="canonical"/g)).toHaveLength(1);
    expect(html.match(/property="og:title"/g)).toHaveLength(1);
    expect(html.match(/property="og:description"/g)).toHaveLength(1);
    expect(html.match(/property="og:url"/g)).toHaveLength(1);
    expect(html.match(/id="smartplate-page-schema"/g)).toHaveLength(1);
    expect(html).not.toContain('Умная тарелка — рецепты с КБЖУ и пошаговым приготовлением</title>');
  });
});
