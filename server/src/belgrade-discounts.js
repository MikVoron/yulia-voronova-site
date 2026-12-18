'use strict';
const { randomBytes, randomUUID } = require('node:crypto');
const { requireAdmin } = require('./middleware');
const { validOrderEmail } = require('./belgrade-order-management');
const { validDate } = require('./belgrade-schedule');
const { belgradeDate } = require('./belgrade-promotion');
const { telegramGift } = require('./belgrade-notifications');
const { sendBelgradeDiscount } = require('./email');

const uuid = { type: 'string', pattern: '^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$' };
const code = { type: 'string', pattern: '^[0-9A-F]{20}$' };
const contacts = { email: { type: 'string', maxLength: 254 }, phone: { type: 'string', maxLength: 30 } };
const object = (properties, required = Object.keys(properties)) => ({ type: 'object', additionalProperties: false, required, properties });
const orderGift = object({ id: uuid, code, expectedRsd: { type: 'integer', minimum: 0, maximum: 198000000 } }, ['id','expectedRsd']);
const active = `uses < max_uses AND expires >= (now() AT TIME ZONE 'Europe/Belgrade')::date`;
const phoneKey = value => value.replace(/[\s().+-]/g, '');
const emailKey = value => value.trim().toLowerCase();
const base = '/admin/shop/belgrade/discounts';
const shop = (process.env.PLATFORM_URL || 'https://plate.voronova.online').replace(/\/$/, '') + '/belgrade/';
const admin = { preHandler: requireAdmin, bodyLimit: 8192, config: { rateLimit: { max: 30, timeWindow: '1 minute' } } };

const phrase = { type: 'string', minLength: 1, maxLength: 160 };
const percent = { type: 'integer', minimum: 1, maximum: 100 };
const subtotalRsd = { type: 'integer', minimum: 1, maximum: 198000000 };
const orderPromo = object({ phrase, percent, expectedRsd: { ...subtotalRsd, minimum: 0 } });
const phraseKey = text => text.trim().replace(/!$/, '').trim().replace(/\s+/g, ' ').replace(/\s+,\s*/g, ', ').toLowerCase();

async function pricePromo(db, text, subtotal, lock = false) {
  const { rows: [promo] } = await db.query('SELECT label, percent FROM belgrade_promo_phrases WHERE enabled AND phrase_key=$1'
    + (lock ? ' FOR SHARE' : ''), [phraseKey(text)]);
  if (!promo) return null;
  return { label: promo.label + ' −' + promo.percent + '%', percent: promo.percent,
    saving: Math.round(subtotal * promo.percent / 100) };
}

function registerGiftPreview(app, db, enabled) {
  app.post('/shop/belgrade/discount-preview', {
    bodyLimit: 1024, config: { rateLimit: { max: 24, timeWindow: '1 minute' } },
    schema: { body: object({ ...contacts, code, phrase, subtotalRsd }, []) }
  }, async (request, reply) => {
    reply.header('Cache-Control', 'private, no-store');
    if (!enabled) return reply.code(404).send();
    const { email, phone, code } = request.body;
    if (request.body.phrase) {
      return { promo: request.body.subtotalRsd ? await pricePromo(db, request.body.phrase, request.body.subtotalRsd) : null };
    }
    if (code) {
      const { rows: [gift] } = await db.query(`SELECT id, kind, amount, message, expires::text, max_uses-uses AS remaining
        FROM belgrade_personal_discounts WHERE code=$1 AND ${active}`, [code]);
      return { gift: gift ?? null };
    }
    if (!validOrderEmail(email?.trim()) || !/^\d{7,15}$/.test(phoneKey(phone || ''))) return { gift: null };
    // Contact lookup must never reveal the bearer code, name, personal note or linked order.
    const { rows: [gift] } = await db.query(`SELECT id, kind, amount FROM belgrade_personal_discounts
      WHERE email=$1 AND phone=$2 AND ${active} ORDER BY expires, created_at, id LIMIT 1`, [emailKey(email), phoneKey(phone)]);
    return { gift: gift ?? null };
  });
}

// Called in the order transaction only after the order's request ID and prices were checked.
async function redeemGift(client, order, gross, bulk) {
  const gift = order.gift;
  if (!gift) return 0;
  const { rows: [row] } = await client.query(`SELECT kind, amount FROM belgrade_personal_discounts
    WHERE id=$1 AND email=$2 AND phone=$3 AND ($4::text IS NULL OR code=$4) AND ${active} FOR UPDATE`,
  [gift.id, emailKey(order.email), phoneKey(order.phone), gift.code ?? null]);
  if (!row) return null;
  const amount = Math.min(gross - bulk, row.kind === 'rsd' ? row.amount : Math.round(gross * row.amount / 100));
  if (amount !== gift.expectedRsd || amount <= 0) return null;
  await client.query('UPDATE belgrade_personal_discounts SET uses=uses+1 WHERE id=$1', [gift.id]);
  return amount;
}

function registerGiftAdmin(app, db, config, options) {
  app.post(base + '/phrases', { ...admin, schema: { body: object({
    phrase, percent, label: { type: 'string', minLength: 1, maxLength: 60 }, enabled: { type: 'boolean' }
  }) } }, async (request, reply) => {
    const { phrase, label, percent, enabled } = request.body;
    const key = phraseKey(phrase);
    if (!key || !label.trim() || /^[a-f0-9]{20}$/i.test(phrase.replace(/[\s-]/g,''))) {
      return reply.code(400).send({ error: 'INVALID_PHRASE' });
    }
    await db.query('INSERT INTO belgrade_promo_phrases (phrase_key,phrase,label,percent,enabled) VALUES ($1,$2,$3,$4,$5) '
      + 'ON CONFLICT (phrase_key) DO UPDATE SET phrase=$2,label=$3,percent=$4,enabled=$5',
    [key, phrase.trim(), label.trim(), percent, enabled]);
    return { saved: true };
  });

  app.get(base, { preHandler: requireAdmin, schema: { querystring: object({
    page: { type: 'integer', minimum: 0, maximum: 1000000 }
  }, []) } }, async (request, reply) => {
    reply.header('Cache-Control','private, no-store');
    const { rows } = await db.query(`SELECT d.id, d.customer_name AS name, d.email, d.phone, d.code,
      d.kind, d.amount, d.expires::text, d.max_uses AS "maxUses", d.uses, d.message,
      d.email_sent_at AS "emailSent", d.telegram_sent_at AS "telegramSent",
      (o.telegram_chat_id IS NOT NULL AND $1) AS "canTelegram",
      CASE WHEN d.uses>=d.max_uses THEN 'used' WHEN d.expires < (now() AT TIME ZONE 'Europe/Belgrade')::date
        THEN 'expired' ELSE 'active' END AS status
      FROM belgrade_personal_discounts d LEFT JOIN belgrade_shop_orders o ON o.id=d.source_order
      ORDER BY d.created_at DESC, d.id LIMIT 26 OFFSET $2`, [!!config.buyerEnabled, (request.query.page ?? 0)*25]);
    const { rows: phrases } = await db.query('SELECT phrase,label,percent,enabled FROM belgrade_promo_phrases ORDER BY phrase_key');
    return { phrases, discounts: rows.slice(0,25), more: rows.length>25 };
  });

  app.post(base, { ...admin, schema: { body: object({
    ...contacts, name: { type: 'string', minLength: 1, maxLength: 100 },
    order: { type: 'string', pattern: '^[1-9][0-9]{0,17}$' },
    kind: { enum: ['percent','rsd'] }, amount: { type: 'integer', minimum: 1, maximum: 198000000 },
    expires: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$' },
    maxUses: { type: 'integer', minimum: 1, maximum: 10000 }, message: { type: 'string', maxLength: 800 }
  }, ['name','email','phone','kind','amount','expires','maxUses','message']) } }, async (request, reply) => {
    reply.header('Cache-Control','private, no-store');
    const b = request.body;
    const name = b.name.trim(), email = emailKey(b.email), phone = phoneKey(b.phone);
    if (!name || !b.message.trim() || !validOrderEmail(email) || !/^\d{7,15}$/.test(phone)
        || !validDate(b.expires) || b.expires < belgradeDate.format(new Date()) || (b.kind === 'percent' && b.amount > 100)) {
      return reply.code(400).send({ error: 'INVALID_DISCOUNT' });
    }
    if (b.order) {
      const { rows: [order] } = await db.query('SELECT email, phone FROM belgrade_shop_orders WHERE id=$1',[b.order]);
      if (!order || emailKey(order.email)!==email || phoneKey(order.phone)!==phone) {
        return reply.code(409).send({ error: 'DISCOUNT_CONTACT_CHANGED' });
      }
    }
    const code = randomBytes(10).toString('hex').toUpperCase();
    const id = randomUUID();
    await db.query(`INSERT INTO belgrade_personal_discounts
      (id,code,customer_name,email,phone,source_order,kind,amount,expires,max_uses,message)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
    [id,code,name,email,phone,b.order ?? null,b.kind,b.amount,b.expires,b.maxUses,b.message.trim()]);
    return reply.code(201).send({ id, code });
  });

  app.post(base + '/:id/send', { ...admin, schema: { params: object({ id: uuid }),
    body: object({ channel: { enum: ['email','telegram'] } }) } }, async (request, reply) => {
    reply.header('Cache-Control','private, no-store');
    const client = await db.pool.connect();
    const telegram = request.body.channel === 'telegram';
    const field = telegram ? 'telegram_sent_at' : 'email_sent_at';
    try {
      await client.query('BEGIN');
      const { rows: [gift] } = await client.query(`SELECT d.*, d.expires::text AS until, o.telegram_chat_id
        FROM belgrade_personal_discounts d LEFT JOIN belgrade_shop_orders o ON o.id=d.source_order
        WHERE d.id=$1 AND d.${field} IS NULL AND ${active} FOR UPDATE OF d`, [request.params.id]);
      if (!gift || (telegram && (!config.buyerEnabled || !gift.telegram_chat_id))) {
        await client.query('ROLLBACK');
        return reply.code(409).send({ error: 'DISCOUNT_SEND_UNAVAILABLE' });
      }
      const url = shop + '#gift=' + gift.code;
      const value = '−' + gift.amount + (gift.kind==='percent' ? '%' : ' RSD');
      const terms = 'До ' + gift.until.split('-').reverse().join('.') + ' · Осталось применений: ' + (gift.max_uses-gift.uses);
      await client.query(`UPDATE belgrade_personal_discounts SET ${field}=clock_timestamp() WHERE id=$1`, [gift.id]);
      try {
        if (telegram) {
          const text = ['Кухня Юлии Вороновой · Умная тарелка', value + ' на любимые блюда', gift.message,
            'С теплом, Ваша Юля 💚', terms, 'Персональный код: ' + gift.code].join('\n\n');
          await (options.sendGiftTelegram ?? telegramGift)(config.token, gift.telegram_chat_id, text, {
            inline_keyboard: [[{ text: 'Выбрать блюда со скидкой', url }]]
          }, shop + 'yulia-writing.gif');
        } else {
          await (options.sendGiftEmail ?? sendBelgradeDiscount)(gift.email, { value, terms, url, code: gift.code, message: gift.message });
        }
      } catch {
        await client.query('ROLLBACK');
        return reply.code(502).send({ error: 'DISCOUNT_SEND_FAILED' });
      }
      await client.query('COMMIT');
      return { sent: true };
    } catch (err) {
      await client.query('ROLLBACK').catch(()=>{});
      throw err;
    } finally { client.release(); }
  });
}

module.exports = { pricePromo, orderPromo, orderGift, registerGiftAdmin, registerGiftPreview, redeemGift };
