require('dotenv').config();
const { randomUUID } = require('node:crypto');
const { validateJwtSecret } = require('./src/auth');
validateJwtSecret();
const { safeRequestPath, requestSerializer } = require('./src/request-logging');
const fastify = require('fastify')({
  logger: { serializers: { req: requestSerializer } },
  genReqId: () => randomUUID(),
  trustProxy: '127.0.0.1,::1',
  bodyLimit: 8 * 1024 * 1024
});
const cors = require('@fastify/cors');
const cookie = require('@fastify/cookie');
const helmet = require('@fastify/helmet');
const rateLimit = require('@fastify/rate-limit');
const compress = require('@fastify/compress');
const authRoutes = require('./src/routes/auth');
const subscriptionRoutes = require('./src/routes/subscriptions');
const adminRoutes = require('./src/routes/admin');
const oauthRoutes = require('./src/routes/oauth');
const contentRoutes = require('./src/routes/content');
const reviewPhotosRoutes = require('./src/routes/review-photos');
const sitemapRoutes = require('./src/routes/sitemap');
const favoritesRoutes = require('./src/routes/favorites');
const recipeViewsRoutes = require('./src/routes/recipe-views');
const notesRoutes = require('./src/routes/notes');
const plateRoutes = require('./src/routes/plate');
const aiRoutes = require('./src/routes/ai');
const nutritionRoutes = require('./src/routes/nutrition');
const belgradeShopRoutes = require('./src/routes/belgrade-shop');
const belgradeShopAdminRoutes = require('./src/routes/belgrade-shop-admin');
const { requireAdmin } = require('./src/middleware');
const { createAdminRouteGuard } = require('./src/admin-route-guard');
const { startCron } = require('./src/cron');
const { startBelgradeNotifications } = require('./src/belgrade-notifications');
const { sendTelegramAlert, startTelegramBot } = require('./src/telegram');

const isProd = process.env.NODE_ENV === 'production';
const corsOrigins = [
  'https://voronova.online',
  'https://www.voronova.online',
  'https://app.voronova.online',
  'https://plate.voronova.online'
];
if (!isProd) corsOrigins.push('http://127.0.0.1:5500', 'http://localhost:5500');

fastify.addHook('onRequest', async (req, reply) => {
  reply.header('X-Request-Id', String(req.id));
});

// Fail closed at startup: every current and future /admin/* route must declare
// the server-side administrator check. A missing guard prevents deployment
// instead of silently exposing a new endpoint.
fastify.addHook('onRoute', createAdminRouteGuard(requireAdmin));

fastify.register(cors, {
  origin: corsOrigins,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  exposedHeaders: ['X-Request-Id', 'X-Recipe-Dietary-Filter'],
  credentials: true
});
fastify.register(cookie);
// JSON каталога — один из самых тяжёлых ответов API. Сжимаем ответы больше 1 КБ;
// браузер сам выберет Brotli или gzip через Accept-Encoding.
fastify.register(compress, { global: true, threshold: 1024 });

// Security headers
fastify.register(helmet, {
  contentSecurityPolicy: false,   // CSP управляется на уровне HTML/nginx
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  hsts: false,                    // nginx owns shared transport/security headers
  noSniff: false,
  referrerPolicy: false
});

const catalogueReadRoutes = new Set([
  '/_seo/home', '/_seo/recipe', '/_seo/category', '/_seo/ingredient',
  '/content/recipes', '/content/recipes/:recipeId', '/content/categories',
  '/content/ingredients', '/content/news', '/content/stats', '/content/seasonal',
  '/content/ratings', '/content/reviews/:recipeId', '/content/video-requests/:recipeId',
  '/content/review-photos/config', '/content/review-photos', '/content/review-photos/:id/:variant',
  '/subscription/prices'
]);
function isCatalogueRead(req) {
  return (req.method === 'GET' || req.method === 'HEAD') && catalogueReadRoutes.has(req.routeOptions.url);
}

fastify.register(rateLimit, {
  max: (req) => isCatalogueRead(req) ? 300 : 100,
  timeWindow: '1 minute',
  keyGenerator: (req) => isCatalogueRead(req) ? 'catalogue:' + req.ip : req.ip
});
fastify.register(authRoutes);
fastify.register(subscriptionRoutes);
fastify.register(adminRoutes);
fastify.register(oauthRoutes);
fastify.register(contentRoutes);
fastify.register(reviewPhotosRoutes);
fastify.register(sitemapRoutes);
fastify.register(favoritesRoutes);
fastify.register(recipeViewsRoutes);
fastify.register(notesRoutes);
fastify.register(plateRoutes);
fastify.register(aiRoutes);
fastify.register(nutritionRoutes);
fastify.register(belgradeShopRoutes);
fastify.register(belgradeShopAdminRoutes);

const db = require('./src/db');

fastify.get('/health', async () => {
  const checks = { status: 'ok', time: new Date().toISOString() };
  try {
    const result = await db.query('SELECT 1 AS ok');
    checks.db = result.rows[0].ok === 1 ? 'ok' : 'error';
  } catch (e) {
    checks.db = 'error';
    checks.status = 'degraded';
    fastify.log.error(e, 'Health check: DB unreachable');
    sendTelegramAlert(`Health check: DB unreachable\n${e.message}`, {
      key: 'health-db-unreachable',
      title: 'SmartPlate health degraded',
      fastify
    });
  }
  return checks;
});

// Unified error handler: consistent { error, statusCode } format + log 500s
fastify.setErrorHandler((err, req, reply) => {
  const status = err.statusCode || 500;
  if (status >= 500) {
    const requestPath = safeRequestPath(req);
    fastify.log.error(err, `Unhandled error on ${req.method} ${requestPath}`);
    sendTelegramAlert(
      `${req.method} ${requestPath}\nstatus: ${status}\n${err.stack || err.message}`,
      {
        key: `http-${status}-${req.method}-${requestPath}`,
        title: 'SmartPlate API error',
        fastify
      }
    );
  }
  reply.status(status).send({
    error: status >= 500 ? 'Внутренняя ошибка сервера' : (err.message || 'Ошибка'),
    statusCode: status
  });
});

fastify.listen({ port: process.env.PORT || 3000, host: process.env.HOST || '127.0.0.1' }, (err) => {
  if (err) { console.error(err); process.exit(1); }
  startTelegramBot(fastify);
  startCron(fastify);
  startBelgradeNotifications(fastify);
});
