import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);

// ── Per-test state read by mockQuery ───────────────────────────────────────
let userState = { is_blocked: false, role: 'user' };
let subState = null; // null = no subscription row; or { status, trial_ends_at, active_until }
let dietaryPreferences = null;
let newsRows = [];
let reviewRows = [];
let reviewBadgeRows = [];
let reviewDiscussionRows = [];
let reviewAlreadyAnswered = false;
let reviewReactionActive = false;
const sendReviewReply = vi.fn().mockResolvedValue(true);
const auditInsert = vi.fn().mockResolvedValue({ id: 99 });
const mockClientQuery = vi.fn().mockResolvedValue({ rows: [] });
const mockClient = { query: mockClientQuery, release: vi.fn() };
const mockConnect = vi.fn().mockResolvedValue(mockClient);

const FREE_RECIPE = {
  id: 'free-1', cat: 'breakfasts', name: 'Free recipe',
  is_free: true, access_level: 'free',
  ingredients: [{ name: 'a' }], steps: [{ text: 's' }], note: 'free-note',
  categories: ['breakfasts'],
};
const PAID_RECIPE = {
  id: 'paid-1', cat: 'mains', name: 'Paid recipe',
  // Legacy-style: только is_free, без access_level — проверяем fallback на 'pro'
  is_free: false, access_level: null,
  ingredients: [{ name: 'b' }], steps: [{ text: 't' }], note: 'paid-note',
  categories: ['mains'],
};
const TRIAL_RECIPE = {
  id: 'trial-1', cat: 'mains', name: 'Trial recipe',
  is_free: false, access_level: 'trial',
  ingredients: [
    { name: 'c1: 100 g' }, { name: 'c2: 2 pcs' }, { name: 'c3' },
    { name: 'c4' }, { name: 'c5' }, { name: 'c6' },
  ],
  steps: [{ text: 'u1', photo: 'secret-1.webp' }, { text: 'u2' }, { text: 'u3' }],
  note: 'trial-note',
  categories: ['mains'],
};
const PRO_RECIPE = {
  id: 'pro-1', cat: 'mains', name: 'Pro recipe',
  is_free: false, access_level: 'pro',
  ingredients: [
    { name: 'd1: 50 g' }, { name: 'd2' }, { name: 'd3' },
    { name: 'd4' }, { name: 'd5' },
  ],
  steps: [{ text: 'v1', photo: 'pro-secret-1.webp' }, { text: 'v2' }],
  note: 'pro-note',
  categories: ['mains'],
};
const RECIPES = [FREE_RECIPE, PAID_RECIPE, TRIAL_RECIPE, PRO_RECIPE];
const CATEGORIES = [
  { id: 'breakfasts', name: 'Завтраки', emoji: '🥣', color: '#fff', description: '', sort_order: 1, auto_addons: {} },
  { id: 'soups', name: 'Супы', emoji: '🍲', color: '#d97706', description: 'Супы, борщи, щи и бульонные блюда', sort_order: 2, auto_addons: {} },
  { id: 'mains', name: 'Горячее', emoji: '🍽️', color: '#fff', description: 'Сытные горячие блюда', sort_order: 3, auto_addons: {} },
  { id: 'breads', name: 'Хлеб и крекеры', description: 'Домашний хлеб и крекеры' },
  { id: 'spreads', name: 'Намазки', description: 'Полезные намазки' },
];

const mockQuery = vi.fn(async (sql, params = []) => {
  if (/WHERE r\.id=\$1 AND r\.is_published=true/.test(sql)) {
    return { rows: RECIPES.filter(r => r.id === params[0] && r.is_published !== false) };
  }
  if (/SELECT r.id, r.name FROM recipes r\s+WHERE r.is_published = true/.test(sql)) {
    expect(sql).toContain("COALESCE(NULLIF(r.access_level, ''), CASE WHEN r.is_free THEN 'free' ELSE 'pro' END) = 'free'");
    return { rows: RECIPES.filter(r => r.is_published !== false && (r.access_level || (r.is_free ? 'free' : 'pro')) === 'free') };
  }
  if (/SELECT c.id, c.name, c.description\s+FROM categories c\s+WHERE EXISTS/.test(sql)) {
    return { rows: CATEGORIES.filter(c => RECIPES.some(r => r.categories?.includes(c.id))) };
  }
  if (/SELECT id, name, description FROM categories WHERE id=\$1/.test(sql)) {
    return { rows: CATEGORIES.filter(c => c.id === params[0]) };
  }
  if (/SELECT DISTINCT r.id, r.name\s+FROM recipe_categories rc/.test(sql)) {
    return { rows: RECIPES.filter(r => r.categories?.includes(params[0])).map(r => ({ id: r.id, name: r.name })) };
  }
  if (/SELECT is_blocked FROM users WHERE id/.test(sql)) {
    return { rows: [{ is_blocked: userState.is_blocked }] };
  }
  if (/SELECT id FROM recipes WHERE id=\$1/.test(sql)) {
    return { rows: RECIPES.filter(r => r.id === params[0]).map(r => ({ id: r.id })) };
  }
  if (/SELECT role FROM users WHERE id/.test(sql)) {
    return { rows: [{ role: userState.role }] };
  }
  if (/FROM subscriptions WHERE user_id/.test(sql)) {
    return { rows: subState ? [subState] : [] };
  }
  if (/SELECT dietary_preferences FROM users WHERE id/.test(sql)) {
    return { rows: dietaryPreferences ? [{ dietary_preferences: dietaryPreferences }] : [] };
  }
  if (/FROM news n\s+LEFT JOIN recipes r ON r\.id = n\.recipe_id/.test(sql)) {
    return { rows: newsRows.map(row => ({ ...row })) };
  }
  if (/INSERT INTO news/.test(sql)) {
    return { rows: [{ id: 21, type: params[0], text: params[1], title: params[6], is_published: params[5] }] };
  }
  if (/UPDATE news SET type=/.test(sql)) {
    return { rows: [{ id: Number(params[6]), type: params[0], text: params[1], title: params[7] ? params[8] : 'Прежний заголовок' }] };
  }
  if (/FROM recipes r WHERE r\.is_published = true/.test(sql)) {
    const [tier, recipeId] = params;
    const published = RECIPES.filter(r => r.is_published !== false && (recipeId == null || r.id === recipeId));
    return { rows: published.map(r => {
      const level = r.access_level || (r.is_free ? 'free' : 'pro');
      const guestLockedPreview = tier === 'guest' && (level === 'trial' || level === 'pro');
      return {
        ...r,
        preview_ingredients: guestLockedPreview
          ? r.ingredients.slice(0, 3).map(item => ({
              name: item.name.replace(/\s*(?::\s*|\s+[—–-]\s+).*$/, '').trim(),
            }))
          : null,
        preview_steps: guestLockedPreview
          ? r.steps.slice(0, 1).map(step => ({ text: step.text }))
          : null,
        ingredient_count: guestLockedPreview ? r.ingredients.length : null,
        step_count: guestLockedPreview ? r.steps.length : null,
      };
    }) };
  }
  if (/FROM recipes(?: r)?\s+WHERE (?:r\.)?id=\$1 AND (?:r\.)?is_published=true/.test(sql)) {
    return { rows: [{ ...FREE_RECIPE, quote: 'Public recipe description', photo: 'images/free.webp', time_min: 20 }] };
  }
  if (/SELECT id, name, emoji, color, description, sort_order, auto_addons, cover_recipe_id FROM categories ORDER BY sort_order/.test(sql)) {
    return { rows: CATEGORIES.map(c => ({ ...c })) };
  }
  if (/LEFT JOIN review_replies rr ON rr.review_id = r.id/.test(sql)) {
    return { rows: reviewRows.map(r => ({ ...r })) };
  }
  if (/COUNT\(DISTINCT recipe.id\)::int AS reviewed_recipes/.test(sql)) return { rows: reviewBadgeRows };
  if (/SELECT r.id AS review_id/.test(sql)) return { rows: reviewDiscussionRows };
  if (/SELECT review_id FROM review_replies WHERE review_id/.test(sql)) {
    return { rows: [{ review_id: 17 }] };
  }
  if (/DELETE FROM review_reply_reactions/.test(sql)) {
    if (!reviewReactionActive) return { rows: [] };
    reviewReactionActive = false;
    return { rows: [{ review_id: 17 }] };
  }
  if (/INSERT INTO review_reply_reactions/.test(sql)) {
    reviewReactionActive = true;
    return { rows: [{ review_id: 17 }] };
  }
  if (/SELECT COUNT\(\*\)::int AS helpful_count FROM review_reply_reactions/.test(sql)) {
    return { rows: [{ helpful_count: reviewReactionActive ? 1 : 0 }] };
  }
  if (/SELECT r.id, r.recipe_id, r.text AS review_text/.test(sql)) {
    return { rows: [{
      id: 17,
      recipe_id: 'salmon-ukha',
      review_text: 'Подскажите, можно ли заменить рыбу?',
      email: 'galina@example.com',
      display_name: 'Галина',
      recipe_name: 'Уха',
      has_reply: reviewAlreadyAnswered,
    }] };
  }
  if (/INSERT INTO review_replies/.test(sql)) {
    if (reviewAlreadyAnswered) return { rows: [] };
    return { rows: [{ text: 'Спасибо за вопрос!', created_at: '2026-08-03T10:00:00.000Z', updated_at: '2026-08-03T10:00:00.000Z' }] };
  }
  if (/UPDATE review_replies SET/.test(sql)) {
    return { rows: [{ text: 'Спасибо за вопрос!', created_at: '2026-08-03T10:00:00.000Z', updated_at: '2026-08-03T10:00:00.000Z' }] };
  }
  if (/FROM recipe_categories rc\s+JOIN recipes r ON r\.id = rc\.recipe_id\s+LEFT JOIN recipe_category_order rco\s+ON rco\.recipe_id = rc\.recipe_id AND rco\.category_id = rc\.category_id\s+WHERE r\.is_published = true/.test(sql)) {
    return {
      rows: RECIPES.flatMap(r => (r.categories || [r.cat]).map(category_id => ({
        category_id,
        id: r.id,
        ingredients: r.ingredients,
        dietary_flags: r.dietary_flags,
        dietary_verified: r.dietary_verified,
      }))),
    };
  }
  return { rows: [] };
});

// ── Inject mocks into Node's require cache ─────────────────────────────────
const path = require('path');
const Module = require('module');
const srcDir = path.resolve(import.meta.dirname, '..', 'src');

function registerMock(modulePath, exports) {
  const resolved = require.resolve(modulePath);
  const m = new Module(resolved);
  m.exports = exports;
  m.loaded = true;
  require.cache[resolved] = m;
}

registerMock(path.join(srcDir, 'db.js'), { query: mockQuery, pool: { connect: mockConnect } });
registerMock(path.join(srcDir, 'email.js'), {
  sendLoginCode: vi.fn().mockResolvedValue(true),
  sendWelcome: vi.fn().mockResolvedValue(true),
  sendNewUserNotification: vi.fn().mockResolvedValue(true),
  sendReviewReply,
  sendReviewNotification: vi.fn().mockResolvedValue(true),
});
registerMock(path.join(srcDir, 'audit.js'), { log: vi.fn(), insert: auditInsert });

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-key-for-vitest-at-least-32-bytes';

// ── Build app ──────────────────────────────────────────────────────────────
let app;
async function buildApp() {
  const Fastify = require('fastify');
  const f = Fastify({ logger: false });
  const contentRoutes = require('../src/routes/content');
  await f.register(contentRoutes);
  await f.ready();
  return f;
}

beforeAll(async () => { app = await buildApp(); });
afterAll(async () => { if (app) await app.close(); });

beforeEach(() => {
  userState = { is_blocked: false, role: 'user' };
  subState = null;
  dietaryPreferences = null;
  newsRows = [];
  reviewRows = [];
  reviewBadgeRows = [];
  reviewDiscussionRows = [];
  reviewAlreadyAnswered = false;
  reviewReactionActive = false;
  mockQuery.mockClear();
  mockClientQuery.mockReset();
  mockClientQuery.mockResolvedValue({ rows: [] });
  mockClient.release.mockClear();
  mockConnect.mockClear();
  auditInsert.mockClear();
  sendReviewReply.mockClear();
});

describe('GET /content/news', () => {
  it('returns a text news title separately from its complete body', async () => {
    newsRows = [{ id: 21, type: 'news', title: 'Новости платформы', text: 'Первый абзац.\n\nВторой абзац.' }];
    const res = await app.inject({ method: 'GET', url: '/content/news' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual(newsRows);
    expect(mockQuery).toHaveBeenCalledWith(expect.stringContaining('n.title'), [10]);
  });

  it('returns the selected recipe name for a recipe announcement', async () => {
    newsRows = [{
      id: 17,
      type: 'recipe',
      text: 'Простые, вкусные и сытные блины.',
      recipe_id: 'wholegrain-wheat-pancakes',
      recipe_name: 'Блины из цельнозерновой муки',
      badge: 'Новый рецепт',
      label: null,
      created_at: '2026-08-19T10:06:48.675Z',
      recipe_ingredients: [],
      recipe_dietary_flags: [],
      recipe_dietary_verified: true,
    }];

    const res = await app.inject({ method: 'GET', url: '/content/news?limit=20' });

    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual([expect.objectContaining({
      type: 'recipe',
      recipe_id: 'wholegrain-wheat-pancakes',
      recipe_name: 'Блины из цельнозерновой муки',
    })]);
    expect(mockQuery).toHaveBeenCalledWith(expect.stringContaining('r.name AS recipe_name'), [20]);
  });
});

describe('GET /_seo/recipe', () => {
  it('returns 404 for missing, blank, and unknown recipe IDs', async () => {
    for (const query of ['', '?id=%20', '?id=missing']) {
      const res = await app.inject({ method: 'GET', url: '/_seo/recipe' + query });
      expect(res.statusCode).toBe(404);
    }
  });

  it('returns a rendered page with the canonical URL for a published recipe', async () => {
    const res = await app.inject({ method: 'GET', url: '/_seo/recipe?id=free-1' });
    expect(res.statusCode).toBe(200);
    expect(res.body).toContain('<link rel="canonical" href="https://plate.voronova.online/recipe.html?id=free-1">');
  });
});

describe('GET /_seo/category', () => {
  it('renders only published guest-accessible recipes on the free collection', async () => {
    RECIPES.push(
      { id: 'legacy-free', name: 'Legacy free', access_level: null, is_free: true },
      { id: 'draft-free', name: 'Draft free', access_level: 'free', is_published: false },
      { id: 'locked-with-legacy-flag', name: 'Locked', access_level: 'pro', is_free: true }
    );
    try {
      const res = await app.inject({ method: 'GET', url: '/_seo/category?free=1' });
      expect(res.statusCode).toBe(200);
      expect(res.body).toContain('<link rel="canonical" href="https://plate.voronova.online/category.html?free=1">');
      expect(res.body).toContain('<h1 class="cat-hero-name">Бесплатные ПП-рецепты с КБЖУ</h1>');
      expect(res.body).toContain('<a href="recipe.html?id=free-1">');
      expect(res.body).toContain('<a href="recipe.html?id=legacy-free">');
      for (const id of ['draft-free', 'locked-with-legacy-flag', 'trial-1', 'pro-1', 'paid-1']) {
        expect(res.body).not.toContain('recipe.html?id=' + id);
      }
    } finally {
      RECIPES.splice(-3);
    }
  });

  it('renders the root catalog with links to non-empty categories', async () => {
    const root = await app.inject({ method: 'GET', url: '/_seo/category' });
    expect(root.statusCode).toBe(200);
    expect(root.body).toContain('<h1 class="cat-hero-name">Все рецепты</h1>');
    expect(root.body).toContain('category.html?cat=breakfasts');
    expect(root.body).toContain('category.html?cat=mains');
  });

  it('renders distinct initial HTML for breads and spreads', async () => {
    RECIPES.push(
      { id: 'bread-1', name: 'Цельнозерновой хлеб', categories: ['breads'] },
      { id: 'spread-1', name: 'Хумус', categories: ['spreads'] }
    );
    try {
      const breads = await app.inject({ method: 'GET', url: '/_seo/category?cat=breads' });
      const spreads = await app.inject({ method: 'GET', url: '/_seo/category?cat=spreads' });
      expect(breads.statusCode).toBe(200);
      expect(spreads.statusCode).toBe(200);
      expect(breads.body).toContain('<link rel="canonical" href="https://plate.voronova.online/category.html?cat=breads">');
      expect(spreads.body).toContain('<link rel="canonical" href="https://plate.voronova.online/category.html?cat=spreads">');
      expect(breads.body).toContain('<h1 class="cat-hero-name">Хлеб и крекеры</h1>');
      expect(spreads.body).toContain('<h1 class="cat-hero-name">Намазки</h1>');
      expect(breads.body).toContain('recipe.html?id=bread-1');
      expect(spreads.body).toContain('recipe.html?id=spread-1');
      expect(breads.body).not.toContain('category.html?cat=soups');
      expect(spreads.body).not.toContain('category.html?cat=soups');
    } finally {
      RECIPES.splice(-2);
    }
  });

  it('keeps search results out of the index and rejects unknown categories', async () => {
    const search = await app.inject({ method: 'GET', url: '/_seo/category?q=hummus' });
    expect(search.statusCode).toBe(200);
    expect(search.body).toContain('<meta name="robots" content="noindex, follow">');
    expect(search.body).toContain('<link rel="canonical" href="https://plate.voronova.online/category.html">');
    const missing = await app.inject({ method: 'GET', url: '/_seo/category?cat=missing' });
    expect(missing.statusCode).toBe(404);
  });
});

describe('GET /content/recipes dietary filtering', () => {
  it('GET /_seo/recipe returns a server-rendered canonical recipe page', async () => {
    const res = await app.inject({ method: 'GET', url: '/_seo/recipe?id=free-1' });
    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toContain('text/html');
    expect(res.body).toContain('https://plate.voronova.online/recipe.html?id=free-1');
    expect(res.body).toContain('<h1>Free recipe</h1>');
  });

  it('keeps unverified recipes visible when a user selects an exclusion', async () => {
    dietaryPreferences = { excluded_flags: ['milk'], allow_swaps: true };
    const recipe = {
      ...FREE_RECIPE,
      id: 'diet-unverified',
      dietary_verified: false,
      dietary_flags: ['milk'],
    };
    RECIPES.push(recipe);
    try {
      const res = await app.inject({
        method: 'GET',
        url: '/content/recipes',
        headers: { authorization: 'Bearer ' + makeToken() },
      });
      expect(res.statusCode).toBe(200);
      expect(res.json().some(r => r.id === recipe.id)).toBe(true);
    } finally {
      RECIPES.pop();
    }
  });

  it('hides a verified conflicting recipe without a compatible replacement', async () => {
    dietaryPreferences = { excluded_flags: ['milk'], allow_swaps: true };
    const recipe = {
      ...FREE_RECIPE,
      id: 'diet-blocked',
      dietary_verified: true,
      dietary_flags: ['milk'],
      ingredients: [{ name: 'Cream', dietary_flags: ['milk'] }],
    };
    RECIPES.push(recipe);
    try {
      const res = await app.inject({
        method: 'GET',
        url: '/content/recipes',
        headers: { authorization: 'Bearer ' + makeToken() },
      });
      expect(res.statusCode).toBe(200);
      expect(res.json().some(r => r.id === recipe.id)).toBe(false);
    } finally {
      RECIPES.pop();
    }
  });
});

describe('GET /content/recipes/:recipeId', () => {
  it('opens a published recipe by ID while the vegan catalog excludes it', async () => {
    dietaryPreferences = { excluded_flags: ['vegan'], allow_swaps: true };
    const recipe = { ...FREE_RECIPE, id: 'chicken-breast', dietary_verified: true, dietary_flags: ['meat'] };
    RECIPES.push(recipe);
    const headers = { authorization: 'Bearer ' + makeToken() };
    try {
      const catalog = await app.inject({ method: 'GET', url: '/content/recipes', headers });
      expect(catalog.json().some(row => row.id === recipe.id)).toBe(false);
      expect(catalog.headers['x-recipe-dietary-filter']).toBe('active');

      const linked = await app.inject({ method: 'GET', url: '/content/recipes/chicken-breast', headers });
      expect(linked.statusCode).toBe(200);
      expect(linked.headers['cache-control']).toBe('private, no-store');
      expect(linked.json()).toMatchObject({ id: recipe.id, dietary_filter: 'vegan', ingredients: recipe.ingredients, steps: recipe.steps });
    } finally {
      RECIPES.pop();
    }
  });

  it('applies the existing preview and subscription rules to the direct URL', async () => {
    const url = '/content/recipes/pro-1';
    const guest = await app.inject({ method: 'GET', url });
    expect(guest.statusCode).toBe(200);
    expect(guest.json()).not.toHaveProperty('dietary_filter');
    expect(guest.json().preview_steps).toEqual([{ text: 'v1' }]);
    for (const field of ['ingredients', 'steps', 'note']) {
      expect(guest.json()).not.toHaveProperty(field);
    }

    userState.role = 'admin';
    const member = await app.inject({ method: 'GET', url, headers: { authorization: 'Bearer ' + makeToken() } });
    expect(member.statusCode).toBe(200);
    expect(member.json()).toMatchObject({ ingredients: PRO_RECIPE.ingredients, steps: PRO_RECIPE.steps, note: PRO_RECIPE.note });
  });

  it('returns 404 for a draft or an unknown recipe', async () => {
    RECIPES.push({ ...FREE_RECIPE, id: 'draft-direct', is_published: false });
    try {
      for (const id of ['draft-direct', 'unknown-recipe']) {
        const res = await app.inject({ method: 'GET', url: '/content/recipes/' + id });
        expect(res.statusCode).toBe(404);
      }
    } finally {
      RECIPES.pop();
    }
  });
});

describe('GET /content/categories', () => {
  it('keeps soups as a separate category from hot dishes', async () => {
    const soup = {
      ...PAID_RECIPE,
      id: 'soup-test',
      cat: 'soups',
      name: 'Soup recipe',
      is_soup: true,
      categories: ['soups'],
    };
    RECIPES.push(soup);
    try {
      const res = await app.inject({ method: 'GET', url: '/content/categories' });
      expect(res.statusCode).toBe(200);
      const data = res.json();
      const soups = data.find(c => c.id === 'soups');
      const mains = data.find(c => c.id === 'mains');
      expect(soups.name).toBe('Супы');
      expect(mains.name).toBe('Горячее');
      expect(soups.dishes).toContain('soup-test');
      expect(mains.dishes).not.toContain('soup-test');
    } finally {
      RECIPES.pop();
    }
  });
});

const jwt = require('jsonwebtoken');
function makeToken(userId = 'u-1', sessionId) {
  const payload = { sub: userId, email: 'test@test.com', role: 'user' };
  if (sessionId) payload.sid = sessionId;
  return jwt.sign(
    payload,
    process.env.JWT_SECRET,
    { expiresIn: '15m' }
  );
}

const FUTURE = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
const PAST = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

function expectStripped(recipe) {
  expect(recipe).toBeDefined();
  expect(recipe.ingredients).toBeUndefined();
  expect(recipe.steps).toBeUndefined();
  expect(recipe.note).toBeUndefined();
}

function expectFull(recipe) {
  expect(recipe).toBeDefined();
  expect(recipe.ingredients).toBeDefined();
  expect(recipe.steps).toBeDefined();
  expect(recipe.note).toBeDefined();
}

describe('recipe reviews', () => {
  it('returns the selected badge for the review without exposing the list of earned badges', async () => {
    reviewRows = [{ id: 17, stars: 5, user_id: 'u-1', review_friend_badge: true }];
    reviewBadgeRows = [{ id: 'u-1', review_friend_badge: true, has_published_photo: true, public_review_badge: 'cooks-with-us' }];
    const response = await app.inject({ method: 'GET', url: '/content/reviews/free-1' });
    expect(response.statusCode).toBe(200);
    expect(response.json()[0]).toMatchObject({ reviewBadge: 'cooks-with-us', isSmartPlateFriend: true, isEarlyBird: false });
    expect(response.json()[0]).not.toHaveProperty('badges');
  });

  it.each([null, '', '   ', ' Женя ', 'home_chef', 'Аноним', 'Участник'])('returns a real name separately from the participant label: %j', displayName => {
    reviewRows = [{ id: 17, stars: 5, text: 'Отзыв', user_id: 'u-1', display_name: displayName }];
    return app.inject({ method: 'GET', url: '/content/reviews/free-1' }).then(res => {
      expect(res.statusCode).toBe(200);
      expect(res.json()[0].authorName).toBe(displayName?.trim() || null);
      expect(res.json()[0].author).toBe(displayName?.trim() || 'Участник');
    });
  });

  it('includes discussion messages without exposing account emails or adding reviews', async () => {
    reviewRows = [{ id: 17, stars: 4, text: 'Первый опыт', user_id: 'u-1', display_name: 'Анна' }];
    reviewDiscussionRows = [{ review_id: 17, comment_count: 8, comments: [
      { id: 20, user_id: 'u-2', text: 'Уточнение', display_name: 'Мария', email: 'private@example.test', role: 'user' },
    ] }];
    const res = await app.inject({ method: 'GET', url: '/content/reviews/free-1' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toHaveLength(1);
    expect(res.json()[0]).toMatchObject({ stars: 4, commentCount: 8, comments: [{ id: 20, author: 'Мария', text: 'Уточнение' }] });
    expect(res.body).not.toContain('private@example.test');
  });

  it('validates stars and text before writing a review', async () => {
    for (const payload of [
      { recipe_id: 'free-1', stars: 4.5, text: 'text' },
      { recipe_id: 'free-1', stars: '5', text: 'text' },
      { recipe_id: 'free-1', stars: 5, text: {} },
    ]) {
      const res = await app.inject({ method: 'POST', url: '/content/reviews',
        headers: { authorization: 'Bearer ' + makeToken() }, payload });
      expect(res.statusCode).toBe(400);
    }
    expect(mockConnect).not.toHaveBeenCalled();
  });

  it('distinguishes a quick star change from an explicit review text edit', async () => {
    mockClientQuery.mockImplementation(async sql => {
      if (sql.includes('INSERT INTO reviews')) return { rows: [{ id: 44 }] };
      return { rows: [] };
    });
    for (const [body, editsText] of [[{ stars: 3 }, false], [{ stars: 4, text: 'Уточнение' }, true], [{ stars: 5, text: '' }, true]]) {
      const res = await app.inject({ method: 'POST', url: '/content/reviews',
        headers: { authorization: 'Bearer ' + makeToken() }, payload: { recipe_id: 'free-1', ...body } });
      expect(res.statusCode).toBe(200);
      const call = mockClientQuery.mock.calls.filter(([sql]) => sql.includes('INSERT INTO reviews')).at(-1);
      expect(call[1][4]).toBe(editsText);
      expect(call[0]).not.toContain('created_at = now()');
    }
  });

  it('returns avocado for the seeded anonymous reviewer and gives their personal photo priority', async () => {
    reviewRows = [{ id: 43, stars: 5, text: 'Круто!', user_id: 'u-7',
      display_name: null, avatar: null, review_avatar_position: '0' }];
    let res = await app.inject({ method: 'GET', url: '/content/reviews/free-1' });
    expect(res.json()[0]).toMatchObject({ author: 'Участник',
      avatar: 'https://app.voronova.online/images/review-avatars/avocado.svg' });
    reviewRows[0].avatar = 'data:image/jpeg;base64,personal';
    res = await app.inject({ method: 'GET', url: '/content/reviews/free-1' });
    expect(res.json()[0].avatar).toBe(reviewRows[0].avatar);
  });

  it('saves a review and new avatar in one transaction', async () => {
    mockClientQuery.mockImplementation(async sql => {
      if (sql.includes('INSERT INTO reviews')) return { rows: [{ id: 44 }] };
      if (sql.includes('SELECT display_name FROM users')) return { rows: [{ display_name: null }] };
      if (sql.includes('UPDATE review_avatar_counter')) return { rows: [{ position: '1' }] };
      return { rows: [] };
    });
    const res = await app.inject({ method: 'POST', url: '/content/reviews',
      headers: { authorization: 'Bearer ' + makeToken() },
      payload: { recipe_id: 'free-1', stars: 5, text: 'Вкусно' } });
    expect(res.statusCode).toBe(200);
    expect(res.json().id).toBe(44);
    const calls = mockClientQuery.mock.calls.map(c => c[0]);
    expect(calls[0]).toBe('BEGIN');
    expect(calls.at(-1)).toBe('COMMIT');
    expect(calls.some(sql => sql.includes('INSERT INTO review_avatar_assignments'))).toBe(true);
    expect(mockClient.release).toHaveBeenCalledOnce();
  });

  it('rolls back the review and counter if avatar persistence fails', async () => {
    mockClientQuery.mockImplementation(async sql => {
      if (sql.includes('INSERT INTO reviews')) return { rows: [{ id: 44 }] };
      if (sql.includes('SELECT display_name FROM users')) return { rows: [{ display_name: null }] };
      if (sql.includes('UPDATE review_avatar_counter')) return { rows: [{ position: '1' }] };
      if (sql.includes('INSERT INTO review_avatar_assignments')) throw new Error('DB failure');
      return { rows: [] };
    });
    const res = await app.inject({ method: 'POST', url: '/content/reviews',
      headers: { authorization: 'Bearer ' + makeToken() },
      payload: { recipe_id: 'free-1', stars: 5, text: 'Вкусно' } });
    expect(res.statusCode).toBe(500);
    expect(mockClientQuery.mock.calls.at(-1)[0]).toBe('ROLLBACK');
    expect(mockClientQuery.mock.calls.some(c => c[0] === 'COMMIT')).toBe(false);
    expect(mockClient.release).toHaveBeenCalledOnce();
  });

  it('returns the platform author reply in the public review list', async () => {
    reviewRows = [{
      id: 17, stars: 5, text: 'Подскажите, можно ли заменить рыбу?',
      created_at: '2026-08-03T09:00:00.000Z', user_id: 'u-7',
      display_name: 'Галина', avatar: null, early_access_member: false,
      reply_text: 'Да, подойдёт любая белая рыба.',
      reply_created_at: '2026-08-03T10:00:00.000Z',
      reply_updated_at: '2026-08-03T10:00:00.000Z',
      reply_helpful_count: 3,
      reply_helpful_by_user: true,
    }];
    const res = await app.inject({ method: 'GET', url: '/content/reviews/salmon-ukha' });
    expect(res.statusCode).toBe(200);
    expect(res.json()[0].reply).toEqual({
      text: 'Да, подойдёт любая белая рыба.',
      createdAt: '2026-08-03T10:00:00.000Z',
      updatedAt: '2026-08-03T10:00:00.000Z',
      helpfulCount: 3,
      helpfulByCurrentUser: true,
      likeCount: 0,
      likedByCurrentUser: false,
    });
  });

  it('retires the helpful endpoint so cached clients cannot create divergent reactions', async () => {
    const headers = { authorization: 'Bearer ' + makeToken('user-1') };
    const added = await app.inject({
      method: 'POST', url: '/content/reviews/17/reply-helpful', headers,
    });
    expect(added.statusCode).toBe(410);
    expect(mockQuery.mock.calls.some(([sql]) => /INSERT INTO review_reply_reactions/.test(sql))).toBe(false);
  });

  it('lets an admin publish a reply to an existing review', async () => {
    mockClientQuery.mockImplementation(mockQuery);
    userState = { is_blocked: false, role: 'admin' };
    const res = await app.inject({
      method: 'POST',
      url: '/admin/reviews/17/reply',
      headers: { authorization: 'Bearer ' + makeToken('admin-1') },
      payload: { text: 'Спасибо за вопрос!' },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json().reply.text).toBe('Спасибо за вопрос!');
    expect(mockQuery.mock.calls.some(([sql]) => /INSERT INTO review_replies/.test(sql))).toBe(true);
    expect(mockClientQuery.mock.calls.some(([sql]) => /INSERT INTO review_reply_notifications/.test(sql))).toBe(true);
    expect(sendReviewReply).not.toHaveBeenCalled();
  });

  it('does not email again when an admin edits an existing review reply', async () => {
    mockClientQuery.mockImplementation(mockQuery);
    reviewAlreadyAnswered = true;
    userState = { is_blocked: false, role: 'admin' };
    const res = await app.inject({
      method: 'POST',
      url: '/admin/reviews/17/reply',
      headers: { authorization: 'Bearer ' + makeToken('admin-1') },
      payload: { text: 'Уточнённый ответ' },
    });
    expect(res.statusCode).toBe(200);
    expect(sendReviewReply).not.toHaveBeenCalled();
    expect(mockClientQuery.mock.calls.some(([sql]) => /INSERT INTO review_reply_notifications/.test(sql))).toBe(false);
  });
});

// ── Tests ──────────────────────────────────────────────────────────────────

describe('GET /content/recipes — paywall stripping', () => {
  it('without token: paid recipe stripped, free recipe full', async () => {
    const res = await app.inject({ method: 'GET', url: '/content/recipes' });
    expect(res.statusCode).toBe(200);
    const data = res.json();
    expectFull(data.find(r => r.id === 'free-1'));
    expectStripped(data.find(r => r.id === 'paid-1'));
  });

  it('user with active subscription: paid recipe full', async () => {
    subState = { status: 'active', trial_ends_at: PAST, active_until: FUTURE };
    const res = await app.inject({
      method: 'GET',
      url: '/content/recipes',
      headers: { authorization: 'Bearer ' + makeToken() },
    });
    expect(res.statusCode).toBe(200);
    expectFull(res.json().find(r => r.id === 'paid-1'));
  });

  // Note: тест «trial-пользователь видит paid-1 полностью» удалён.
  // Под старой моделью trial видел всё; под новой access_level моделью paid-1
  // с access_level=null → fallback 'pro' → trial его не видит. Новое
  // поведение покрыто в describe('access_level matrix') ниже.

  it('user with expired subscription: paid recipe stripped', async () => {
    subState = { status: 'expired', trial_ends_at: PAST, active_until: PAST };
    const res = await app.inject({
      method: 'GET',
      url: '/content/recipes',
      headers: { authorization: 'Bearer ' + makeToken() },
    });
    expect(res.statusCode).toBe(200);
    expectStripped(res.json().find(r => r.id === 'paid-1'));
  });

  it('user with no subscription row: paid recipe stripped', async () => {
    subState = null;
    const res = await app.inject({
      method: 'GET',
      url: '/content/recipes',
      headers: { authorization: 'Bearer ' + makeToken() },
    });
    expect(res.statusCode).toBe(200);
    expectStripped(res.json().find(r => r.id === 'paid-1'));
  });

  it('blocked user with valid JWT + active sub: paid recipe stripped (regression for is_blocked leak)', async () => {
    userState = { is_blocked: true, role: 'user' };
    subState = { status: 'active', trial_ends_at: PAST, active_until: FUTURE };
    const res = await app.inject({
      method: 'GET',
      url: '/content/recipes',
      headers: { authorization: 'Bearer ' + makeToken() },
    });
    expect(res.statusCode).toBe(200);
    expectStripped(res.json().find(r => r.id === 'paid-1'));
  });

  it('admin without subscription: paid recipe full', async () => {
    userState = { is_blocked: false, role: 'admin' };
    subState = null;
    const res = await app.inject({
      method: 'GET',
      url: '/content/recipes',
      headers: { authorization: 'Bearer ' + makeToken() },
    });
    expect(res.statusCode).toBe(200);
    expectFull(res.json().find(r => r.id === 'paid-1'));
  });

  it('blocked admin: paid recipe stripped (block trumps role)', async () => {
    userState = { is_blocked: true, role: 'admin' };
    subState = null;
    const res = await app.inject({
      method: 'GET',
      url: '/content/recipes',
      headers: { authorization: 'Bearer ' + makeToken() },
    });
    expect(res.statusCode).toBe(200);
    expectStripped(res.json().find(r => r.id === 'paid-1'));
  });

  it('invalid JWT: treated as unauthenticated, paid recipe stripped', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/content/recipes',
      headers: { authorization: 'Bearer not-a-real-token' },
    });
    expect(res.statusCode).toBe(200);
    expectStripped(res.json().find(r => r.id === 'paid-1'));
  });
});

// access_level matrix — см. docs/guest-mode-mvp.md §5A.3, §5A.8
describe('GET /content/recipes — access_level matrix', () => {
  it('guest: free=full, trial=stripped, pro=stripped', async () => {
    const res = await app.inject({ method: 'GET', url: '/content/recipes' });
    expect(res.statusCode).toBe(200);
    const data = res.json();
    expectFull(data.find(r => r.id === 'free-1'));
    expectStripped(data.find(r => r.id === 'trial-1'));
    expectStripped(data.find(r => r.id === 'pro-1'));
  });

  it('guest: trial and pro recipes expose only three ingredient names without quantities and the first step text', async () => {
    const res = await app.inject({ method: 'GET', url: '/content/recipes' });
    expect(res.statusCode).toBe(200);
    const data = res.json();
    const trial = data.find(r => r.id === 'trial-1');
    const pro = data.find(r => r.id === 'pro-1');

    expect(trial.preview_ingredients).toEqual([
      { name: 'c1' }, { name: 'c2' }, { name: 'c3' },
    ]);
    expect(trial.preview_steps).toEqual([{ text: 'u1' }]);
    expect(trial.ingredient_count).toBe(6);
    expect(trial.step_count).toBe(3);
    expect(JSON.stringify(trial)).not.toContain('secret-1.webp');
    expect(pro.preview_ingredients).toEqual([
      { name: 'd1' }, { name: 'd2' }, { name: 'd3' },
    ]);
    expect(pro.preview_steps).toEqual([{ text: 'v1' }]);
    expect(pro.ingredient_count).toBe(5);
    expect(pro.step_count).toBe(2);
    expect(JSON.stringify(pro)).not.toContain('pro-secret-1.webp');
  });

  it('trial user: free=full, trial=full, pro=full', async () => {
    subState = { status: 'trial', trial_ends_at: FUTURE, active_until: PAST };
    const res = await app.inject({
      method: 'GET',
      url: '/content/recipes',
      headers: { authorization: 'Bearer ' + makeToken() },
    });
    expect(res.statusCode).toBe(200);
    const data = res.json();
    expectFull(data.find(r => r.id === 'free-1'));
    expectFull(data.find(r => r.id === 'trial-1'));
    expectFull(data.find(r => r.id === 'pro-1'));
  });

  it('active user: free=full, trial=full, pro=full', async () => {
    subState = { status: 'active', trial_ends_at: PAST, active_until: FUTURE };
    const res = await app.inject({
      method: 'GET',
      url: '/content/recipes',
      headers: { authorization: 'Bearer ' + makeToken() },
    });
    expect(res.statusCode).toBe(200);
    const data = res.json();
    expectFull(data.find(r => r.id === 'free-1'));
    expectFull(data.find(r => r.id === 'trial-1'));
    expectFull(data.find(r => r.id === 'pro-1'));
  });

  it('admin without subscription: all levels full', async () => {
    userState = { is_blocked: false, role: 'admin' };
    subState = null;
    const res = await app.inject({
      method: 'GET',
      url: '/content/recipes',
      headers: { authorization: 'Bearer ' + makeToken() },
    });
    expect(res.statusCode).toBe(200);
    const data = res.json();
    expectFull(data.find(r => r.id === 'free-1'));
    expectFull(data.find(r => r.id === 'trial-1'));
    expectFull(data.find(r => r.id === 'pro-1'));
  });

  it('expired user: free=full, trial=stripped, pro=stripped', async () => {
    subState = { status: 'expired', trial_ends_at: PAST, active_until: PAST };
    const res = await app.inject({
      method: 'GET',
      url: '/content/recipes',
      headers: { authorization: 'Bearer ' + makeToken() },
    });
    expect(res.statusCode).toBe(200);
    const data = res.json();
    expectFull(data.find(r => r.id === 'free-1'));
    expectStripped(data.find(r => r.id === 'trial-1'));
    expectStripped(data.find(r => r.id === 'pro-1'));
  });

  it('blocked user with active sub: all paid levels stripped (block trumps tier)', async () => {
    userState = { is_blocked: true, role: 'user' };
    subState = { status: 'active', trial_ends_at: PAST, active_until: FUTURE };
    const res = await app.inject({
      method: 'GET',
      url: '/content/recipes',
      headers: { authorization: 'Bearer ' + makeToken() },
    });
    expect(res.statusCode).toBe(200);
    const data = res.json();
    expectFull(data.find(r => r.id === 'free-1'));
    expectStripped(data.find(r => r.id === 'trial-1'));
    expectStripped(data.find(r => r.id === 'pro-1'));
  });

  it('legacy recipe with is_free=false and no access_level: stripped for guest (fallback to pro)', async () => {
    // paid-1 имеет access_level: null — должен трактоваться как 'pro'
    const res = await app.inject({ method: 'GET', url: '/content/recipes' });
    expect(res.statusCode).toBe(200);
    expectStripped(res.json().find(r => r.id === 'paid-1'));
  });

  it('legacy recipe with is_free=false and no access_level: full for trial', async () => {
    subState = { status: 'trial', trial_ends_at: FUTURE, active_until: PAST };
    const res = await app.inject({
      method: 'GET',
      url: '/content/recipes',
      headers: { authorization: 'Bearer ' + makeToken() },
    });
    expect(res.statusCode).toBe(200);
    expectFull(res.json().find(r => r.id === 'paid-1'));
  });
});

// Validation tests for admin write endpoints.
// Любой невалидный access_level должен дать 400 ДО касания БД — никакого silent fallback.
describe('admin /recipes: access_level validation', () => {
  it.each([
    [{}, 'Старое'],
    [{ seo_description: null }, null],
    [{ seo_description: '   ' }, null],
    [{ seo_description: ' Новое ' }, 'Новое'],
  ])('updates optional SEO metadata independently of the quote %j', async (fields, expected) => {
    userState = { is_blocked: false, role: 'admin' };
    const recipe = { id: 'pasta', cat: 'mains', name: 'Паста', quote: 'Автор', seo_description: 'Старое' };
    mockClientQuery.mockImplementation(async sql => {
      if (/FOR UPDATE|UPDATE recipes SET/.test(sql)) return { rows: [recipe] };
      return { rows: [] };
    });
    const res = await app.inject({
      method: 'PUT', url: '/admin/recipes/pasta',
      headers: { authorization: 'Bearer ' + makeToken() },
      payload: { name: recipe.name, categories: ['mains'], quote: recipe.quote, ...fields }
    });
    expect(res.statusCode).toBe(200);
    const [, params] = mockClientQuery.mock.calls.find(([sql]) => /UPDATE recipes SET/.test(sql));
    expect(params[17]).toBe('Автор');
    expect(params[37]).toBe(expected);
  });

  it('stores the SEO description separately on creation', async () => {
    userState = { is_blocked: false, role: 'admin' };
    const payload = { id: 'pasta', name: 'Паста', categories: ['mains'], quote: 'Автор', seo_description: ' Описание ' };
    mockClientQuery.mockImplementation(async sql => ({ rows: /INSERT INTO recipes/.test(sql) ? [payload] : [] }));
    const res = await app.inject({
      method: 'POST', url: '/admin/recipes', headers: { authorization: 'Bearer ' + makeToken() }, payload
    });
    expect(res.statusCode).toBeLessThan(300);
    const [, params] = mockClientQuery.mock.calls.find(([sql]) => /INSERT INTO recipes/.test(sql));
    expect(params[18]).toBe('Автор');
    expect(params[37]).toBe('Описание');
  });

  it.each([123, 'я'.repeat(181)])('rejects invalid SEO descriptions on creation', async seo_description => {
    userState = { is_blocked: false, role: 'admin' };
    const res = await app.inject({
      method: 'POST', url: '/admin/recipes', headers: { authorization: 'Bearer ' + makeToken() },
      payload: { id: 'pasta', name: 'Паста', categories: ['mains'], seo_description }
    });
    expect(res.statusCode).toBe(400);
    expect(res.body).toContain('seo_description');
  });

  it('PUT /admin/recipes/:id stores recipe and audit history in one transaction', async () => {
    userState = { is_blocked: false, role: 'admin' };
    const recipeBefore = {
      id: 'grechotto', cat: 'mains', name: 'Гречотто', ingredients: [{ name: 'сок', swap: 'водка' }],
      updated_at: new Date('2026-06-16T10:00:00Z')
    };
    const recipeAfter = {
      ...recipeBefore,
      ingredients: [{ name: 'сок' }],
      updated_at: new Date('2026-08-11T10:00:00Z')
    };
    mockClientQuery.mockImplementation(async sql => {
      if (/SELECT \* FROM recipes WHERE id=\$1 FOR UPDATE/.test(sql)) return { rows: [recipeBefore] };
      if (/SELECT category_id FROM recipe_categories/.test(sql)) return { rows: [{ category_id: 'mains' }] };
      if (/UPDATE recipes SET/.test(sql)) return { rows: [recipeAfter] };
      return { rows: [] };
    });
    const sessionId = '00000000-0000-4000-8000-000000000123';

    const res = await app.inject({
      method: 'PUT',
      url: '/admin/recipes/grechotto',
      headers: {
        authorization: 'Bearer ' + makeToken('00000000-0000-4000-8000-000000000001', sessionId),
        'user-agent': 'Audit Browser/1.0'
      },
      payload: {
        name: 'Гречотто',
        categories: ['mains'],
        access_level: 'pro',
        ingredients: [{ name: 'сок' }]
      }
    });

    expect(res.statusCode).toBe(200);
    expect(mockClientQuery.mock.calls[0][0]).toBe('BEGIN');
    expect(mockClientQuery.mock.calls.at(-1)[0]).toBe('COMMIT');
    expect(mockClient.release).toHaveBeenCalledOnce();
    expect(auditInsert).toHaveBeenCalledWith(
      mockClient,
      'recipe_update',
      expect.objectContaining({
        sessionId,
        entityType: 'recipe',
        entityId: 'grechotto',
        changedFields: expect.arrayContaining(['ingredients'])
      })
    );
    const revisionCall = mockClientQuery.mock.calls.find(([sql]) => /INSERT INTO recipe_revisions/.test(sql));
    expect(revisionCall).toBeDefined();
    expect(JSON.parse(revisionCall[1][2]).ingredients[0].swap).toBe('водка');
    expect(JSON.parse(revisionCall[1][3]).ingredients[0].swap).toBeUndefined();
  });

  it('PUT /admin/recipes/:id rolls back the recipe when audit storage fails', async () => {
    userState = { is_blocked: false, role: 'admin' };
    const recipe = { id: 'grechotto', cat: 'mains', name: 'Гречотто', ingredients: [] };
    mockClientQuery.mockImplementation(async sql => {
      if (/SELECT \* FROM recipes WHERE id=\$1 FOR UPDATE/.test(sql)) return { rows: [recipe] };
      if (/SELECT category_id FROM recipe_categories/.test(sql)) return { rows: [{ category_id: 'mains' }] };
      if (/UPDATE recipes SET/.test(sql)) return { rows: [{ ...recipe, name: 'Гречотто 2' }] };
      return { rows: [] };
    });
    auditInsert.mockRejectedValueOnce(new Error('audit unavailable'));

    const res = await app.inject({
      method: 'PUT',
      url: '/admin/recipes/grechotto',
      headers: { authorization: 'Bearer ' + makeToken() },
      payload: { name: 'Гречотто 2', categories: ['mains'], access_level: 'pro' }
    });

    expect(res.statusCode).toBe(500);
    expect(mockClientQuery.mock.calls.some(([sql]) => sql === 'ROLLBACK')).toBe(true);
    expect(mockClientQuery.mock.calls.some(([sql]) => sql === 'COMMIT')).toBe(false);
    expect(mockClient.release).toHaveBeenCalledOnce();
  });

  it('POST /admin/recipes: invalid access_level returns 400', async () => {
    userState = { is_blocked: false, role: 'admin' };
    const res = await app.inject({
      method: 'POST',
      url: '/admin/recipes',
      headers: { authorization: 'Bearer ' + makeToken() },
      payload: {
        id: 'bogus-test', name: 'Bogus', categories: ['mains'],
        access_level: 'super-secret',
      },
    });
    expect(res.statusCode).toBe(400);
    const body = res.json();
    expect(body.field).toBe('access_level');
    expect(body.error).toMatch(/access_level/i);
  });

  it('PUT /admin/recipes/:id: invalid access_level returns 400', async () => {
    userState = { is_blocked: false, role: 'admin' };
    const res = await app.inject({
      method: 'PUT',
      url: '/admin/recipes/some-id',
      headers: { authorization: 'Bearer ' + makeToken() },
      payload: {
        name: 'X', categories: ['mains'],
        access_level: 'ULTRA',
      },
    });
    expect(res.statusCode).toBe(400);
    const body = res.json();
    expect(body.field).toBe('access_level');
  });

  it('POST /admin/recipes: empty access_level falls back via is_free (no 400)', async () => {
    // access_level отсутствует / пуст → backward compat: is_free=true → 'free'
    userState = { is_blocked: false, role: 'admin' };
    const res = await app.inject({
      method: 'POST',
      url: '/admin/recipes',
      headers: { authorization: 'Bearer ' + makeToken() },
      payload: {
        // намеренно без access_level
        id: 'fallback-test', name: 'X', categories: ['mains'],
        is_free: true,
      },
    });
    // Хэндлер пройдёт валидацию (т.к. fallback на is_free=true → 'free') и
    // упадёт уже на INSERT (mockQuery возвращает пустой rows[0] → TypeError).
    // Главное — это НЕ 400-ошибка валидации access_level.
    expect(res.statusCode).not.toBe(400);
  });

  it('POST /admin/recipes: oversized ingredient list returns 400 before insert', async () => {
    userState = { is_blocked: false, role: 'admin' };
    const res = await app.inject({
      method: 'POST',
      url: '/admin/recipes',
      headers: { authorization: 'Bearer ' + makeToken() },
      payload: {
        id: 'oversized-test',
        name: 'Oversized',
        categories: ['mains'],
        ingredients: Array.from({ length: 121 }, (_, i) => ({ name: 'Ingredient ' + i })),
      },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json().field).toBe('ingredients');
    expect(mockQuery.mock.calls.some(([sql]) => /INSERT INTO recipes/.test(sql))).toBe(false);
  });

  it('POST /admin/news: saves the title independently from the body', async () => {
    userState = { is_blocked: false, role: 'admin' };
    const res = await app.inject({
      method: 'POST', url: '/admin/news',
      headers: { authorization: 'Bearer ' + makeToken() },
      payload: { type: 'news', title: '  Отдельный заголовок  ', text: 'Первый абзац.\n\nВторой абзац.', is_published: false },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ title: 'Отдельный заголовок', text: 'Первый абзац.\n\nВторой абзац.', is_published: false });
  });

  it('PUT /admin/news: edits and clears a title, and preserves it for older clients', async () => {
    userState = { is_blocked: false, role: 'admin' };
    for (const [title, expected] of [['Новый заголовок', 'Новый заголовок'], ['', null], [undefined, 'Прежний заголовок']]) {
      const res = await app.inject({
        method: 'PUT', url: '/admin/news/21',
        headers: { authorization: 'Bearer ' + makeToken() },
        payload: { type: 'news', title, text: 'Основной текст', is_published: false },
      });
      expect(res.statusCode).toBe(200);
      expect(res.json()).toMatchObject({ title: expected, text: 'Основной текст' });
    }
  });

  it.each(['x'.repeat(201), { text: 'invalid' }])('POST /admin/news: rejects an invalid title before writing', async title => {
    userState = { is_blocked: false, role: 'admin' };
    const res = await app.inject({
      method: 'POST', url: '/admin/news',
      headers: { authorization: 'Bearer ' + makeToken() },
      payload: { type: 'news', title, text: 'Основной текст' },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json().field).toBe('title');
    expect(mockQuery.mock.calls.some(([sql]) => /INSERT INTO news/.test(sql))).toBe(false);
  });

  it('POST /admin/news: oversized text returns 400 before insert', async () => {
    userState = { is_blocked: false, role: 'admin' };
    const res = await app.inject({
      method: 'POST',
      url: '/admin/news',
      headers: { authorization: 'Bearer ' + makeToken() },
      payload: { text: 'x'.repeat(5001) },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json().field).toBe('text');
    expect(mockQuery.mock.calls.some(([sql]) => /INSERT INTO news/.test(sql))).toBe(false);
  });
});
