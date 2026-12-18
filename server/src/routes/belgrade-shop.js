const { pricePromo, orderPromo, registerGiftPreview, redeemGift, orderGift } = require('../belgrade-discounts');
const { createHash } = require('node:crypto');
const { telegramConfig, buyerLink, registerTelegramWebhook, enqueue, enqueueScheduleConfirmation } = require('../belgrade-notifications');
const { checkoutQuote, readConfig } = require('../belgrade-delivery');
const { findRegisteredAddress, suggestAddresses } = require('../belgrade-addresses');
const { roadDelivery } = require('../belgrade-road-distance');
const { readPromotion, belgradeDate, addressIdentity, lockAddress, activePromotionRates, applyPromotion } = require('../belgrade-promotion');
const { respondToSchedule, scheduleDateField, scheduleTimeField, deliveryHours, withinDeliveryHours, deliveryPreferences,
  deliveryPreferenceAvailable, saveDeliveryPreference, openDeliveryDates, openEmailAvailability, saveDeliveryDate, validDate,
  timeWindowMinutes, deliveryPreferenceWindow, scheduleAlternativeStarts } = require('../belgrade-schedule');
const { trackingTokenSchema, trackingPath, contactLinks, trackingItems } = require('../belgrade-order-tracking');
const { buyerCanCancel, releaseStock, validOrderEmail } = require('../belgrade-order-management');
const { checkOrderSubmission } = require('../belgrade-order-protection');
const { sendBelgradeOrderVerification } = require('../email');

const freeDeliveryAtRsd = 5000;
const addressFields = {
  area: { type: 'string', minLength: 1, maxLength: 100 },
  street: { type: 'string', minLength: 1, maxLength: 120 },
  house: { type: 'string', minLength: 1, maxLength: 24 }
};
const subtotalField = { type: 'integer', minimum: 1, maximum: 198000000 };
const detailsField = { type: 'string', maxLength: 300 };
const apartmentField = { type: 'string', maxLength: 32 };
const goodsDiscount = (subtotal, packs) => packs >= 4 ? Math.round(subtotal / 20) : 0;
const orderSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['requestId', 'locale', 'items', 'expectedSubtotalRsd', 'name', 'email', 'phone', 'fulfillment', 'contactConsent'],
  properties: {
    requestId: { type: 'string', pattern: '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$' },
    locale: { enum: ['ru', 'sr-Latn', 'en'] },
    items: {
      type: 'array', minItems: 1, maxItems: 20,
      items: {
        type: 'object', additionalProperties: false, required: ['id', 'quantity'],
        properties: {
          id: { type: 'string', maxLength: 80, pattern: '^[a-z0-9-]+$' },
          quantity: { type: 'integer', minimum: 1, maximum: 99 }
        }
      }
    },
    expectedSubtotalRsd: subtotalField,
    name: { type: 'string', minLength: 1, maxLength: 100 },
    email: { type: 'string', minLength: 3, maxLength: 254 },
    phone: { type: 'string', minLength: 6, maxLength: 30 },
    contactChannel: { enum: ['phone', 'whatsapp', 'viber', 'telegram'] },
    contactHandle: { type: 'string', maxLength: 100 },
    fulfillment: { enum: ['pickup', 'delivery'] },
    address: detailsField,
    deliveryAddress: { type: 'object', additionalProperties: false, required: ['area', 'street', 'house'],
      properties: { ...addressFields, apartment: apartmentField, entrance: { type: 'string', maxLength: 32 },
        floor: { type: 'string', maxLength: 16 }, comment: detailsField } },
    deliveryQuoteKey: { type: 'string', pattern: '^[a-f0-9]{64}$' },
    gift: orderGift, promo: orderPromo,
    verificationCode: { type: 'string', pattern: '^[0-9]{6}$' },
    contactConsent: { const: true }
  }
};

function normalizeOrder(body) {
  const { locale, fulfillment } = body;
  const name = body.name.trim();
  const email = body.email.trim();
  const phone = body.phone.trim().replace(/[\s().-]/g, '');
  const contactChannel = body.contactChannel ?? 'phone';
  const contactHandle = contactChannel === 'phone' ? '' : body.contactHandle?.trim() || '';
  const needsInternationalPhone = !contactHandle && (contactChannel === 'whatsapp' || contactChannel === 'viber');
  const deliveryAddress = fulfillment === 'delivery' && body.deliveryAddress
    ? Object.fromEntries(['area', 'street', 'house', 'apartment', 'entrance', 'floor', 'comment']
      .map(key => [key, body.deliveryAddress[key]?.trim() ?? ''])) : null;
  const address = fulfillment === 'delivery'
    ? deliveryAddress ? [deliveryAddress.area, deliveryAddress.street + ' ' + deliveryAddress.house,
      deliveryAddress.apartment && 'кв. ' + deliveryAddress.apartment, deliveryAddress.entrance && 'подъезд ' + deliveryAddress.entrance,
      deliveryAddress.floor && 'этаж ' + deliveryAddress.floor, deliveryAddress.comment].filter(Boolean).join(', ') : body.address?.trim()
    : null;
  const items = body.items
    .map(({ id, quantity }) => ({ id, quantity }))
    .sort((a, b) => a.id.localeCompare(b.id));

  if ((body.promo && body.gift) || !name || !validOrderEmail(email) ||
      !/^\+?\d{7,15}$/.test(phone) || (needsInternationalPhone && !/^\+[1-9]\d{6,14}$/.test(phone)) ||
      /[\p{Cc}\p{Zl}\p{Zp}]/u.test(contactHandle) ||
      (fulfillment === 'delivery' && !address) ||
      (deliveryAddress && (!deliveryAddress.area || !deliveryAddress.street || !deliveryAddress.house || !body.deliveryQuoteKey)) ||
      new Set(items.map(item => item.id)).size !== items.length) return null;

  return { locale, name, email, phone, fulfillment, address, items, expectedSubtotalRsd: body.expectedSubtotalRsd,
    ...(body.promo && { promo: body.promo }),
    ...(body.gift && { gift: body.gift }),
    ...(contactChannel !== 'phone' && { contactChannel }),
    ...(contactHandle && { contactHandle }),
    ...(deliveryAddress && { deliveryAddress, deliveryQuoteKey: body.deliveryQuoteKey }) };
}

async function lockAndFindOrder(client, requestId) {
  await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [requestId]);
  const { rows: [existing] } = await client.query(`SELECT id, public_code, request_hash, fulfillment, status,
    subtotal_rsd, delivery_fee_rsd, created_at, goods_discount_rsd, personal_discount_rsd, promo_label, telegram_chat_id, telegram_linked_at,
    tracking_token, contact_channel FROM belgrade_shop_orders WHERE request_id=$1`, [requestId]);
  return existing;
}

function receipt(order, requestId, config) {
  const subtotalRsd = order.subtotal_rsd;
  const deliveryFeeRsd = order.delivery_fee_rsd;
  return {
    orderNumber: order.public_code,
    fulfillment: order.fulfillment,
    status: order.status,
    subtotalRsd,
    goodsDiscountRsd: order.goods_discount_rsd,
    ...(order.promo_label && { promoLabel: order.promo_label }),
    ...(order.personal_discount_rsd && { personalDiscountRsd: order.personal_discount_rsd }),
    deliveryFeeRsd,
    totalRsd: deliveryFeeRsd === null ? null : subtotalRsd + deliveryFeeRsd,
    trackingPath: trackingPath(order.tracking_token),
    contactChannel: order.contact_channel,
    telegramLink: buyerLink(order, requestId, config)
  };
}

async function belgradeShopRoutes(fastify, options) {
  const db = options.database ?? require('../db');
  const enabled = options.enabled ?? process.env.BELGRADE_ORDERS_ENABLED === 'true';
  const zonedDelivery = options.zonedDelivery ?? process.env.BELGRADE_ZONED_DELIVERY_ENABLED === 'true';
  const addressImportId = options.addressImportId ?? process.env.BELGRADE_ADDRESS_IMPORT_ID;
  const road = options.roadDelivery ?? roadDelivery();
  if (zonedDelivery && road && !addressImportId) throw new Error('Belgrade road delivery requires an address catalog');
  if (zonedDelivery && addressImportId && !/^[0-9a-f]{64}$/.test(addressImportId)) {
    throw new Error('Invalid Belgrade address catalog version');
  }
  const config = options.telegramConfig ?? telegramConfig();
  const contacts = options.contactLinks ?? contactLinks();
  const contactChannels = [...Object.keys(contacts), ...(config.buyerEnabled ? ['telegram'] : [])];
  const sendVerification = options.sendOrderVerification ?? sendBelgradeOrderVerification;
  registerGiftPreview(fastify, db, enabled);
  registerTelegramWebhook(fastify, { db, config });

  async function admitOrder(request, order, requestId) {
    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');
      const existing = await lockAndFindOrder(client, requestId);
      let rejection;
      if (!existing) {
        if (order.contactChannel && !contactChannels.includes(order.contactChannel)) {
          rejection = { status: 400, error: 'CONTACT_CHANNEL_UNAVAILABLE' };
        } else {
          const { rows: [state] } = await client.query('SELECT ordering_open FROM belgrade_ordering_status WHERE id FOR SHARE');
          rejection = state?.ordering_open === true
            ? await checkOrderSubmission(client, { secret: process.env.JWT_SECRET, requestId, ip: request.ip,
              email: order.email, forceVerification: Boolean(order.gift && !order.gift.code),
              verificationCode: request.body.verificationCode })
            : { status: 503, error: 'ORDERING_CLOSED' };
        }
      }
      await client.query('COMMIT');
      return { existing, rejection };
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  }

  async function calculateDelivery(database, address, subtotal, reserve = false) {
    const { settings, zones } = await readConfig(database);
    const registered = addressImportId ? await findRegisteredAddress(database, addressImportId, address) : null;
    const identity = addressIdentity(registered, address.apartment);
    if (reserve && identity) await lockAddress(database, identity);
    const promotion = await readPromotion(database, reserve);
    const quote = await checkoutQuote(settings, zones, address, subtotal, registered, Boolean(addressImportId), road,
      result => applyPromotion(database, result, identity, promotion, belgradeDate.format(options.now?.() ?? new Date())));
    return { quote, identity };
  }

  fastify.get('/shop/belgrade/catalog', async (_request, reply) => {
    reply.header('Cache-Control', 'no-store');
    if (!enabled) return { orderingOpen: false, products: [] };
    const { rows } = await db.query(
      `SELECT id, unit_price_rsd AS "priceRsd", orderable, stock_packs AS "stockPacks",
        pickup_allowed AS "pickupAllowed", delivery_allowed AS "deliveryAllowed", details
        FROM belgrade_shop_products WHERE published ORDER BY id`
    );
    const { rows: [status] } = await db.query('SELECT ordering_open FROM belgrade_ordering_status WHERE id');
    const orderingOpen = status?.ordering_open === true;
    const promotion = orderingOpen && zonedDelivery && addressImportId ? await readPromotion(db) : null;
    const rates = activePromotionRates(promotion, belgradeDate.format(options.now?.() ?? new Date()));
    let deliveryPromotion;
    if (rates) {
      const { settings, zones } = await readConfig(db);
      const active = zones.filter(zone => zone.state === 'active');
      if (settings?.enabled && active.some(({ id }) => rates[id]?.first === 0 || rates[id]?.repeat === 0)) {
        deliveryPromotion = {
          freeDeliveryPromotionThrough: promotion.endsOn,
          freeDeliveryAllOrders: active.every(({ id, feeRsd }) =>
            feeRsd === 0 || (rates[id]?.first === 0 && rates[id]?.repeat === 0))
        };
      }
    }
    return { orderingOpen, freeDeliveryAtRsd, goodsDiscount: { minPacks: 4, percent: 5 }, products: rows,
      contactChannels,
      ...deliveryPromotion,
      ...(zonedDelivery && { zonedDelivery: true, addressSuggestions: Boolean(addressImportId) }) };
  });

  fastify.post('/shop/belgrade/order-status', {
    bodyLimit: 1024,
    config: { rateLimit: { max: 30, timeWindow: '1 minute' } },
    schema: { body: { type: 'object', additionalProperties: false, required: ['token'],
      properties: { token: trackingTokenSchema, locale: orderSchema.properties.locale } } }
  }, async (request, reply) => {
    reply.header('Cache-Control', 'private, no-store');
    const { rows: [order] } = await db.query(`SELECT o.id, o.request_id, o.public_code, o.locale, o.status,
      o.fulfillment, o.subtotal_rsd, o.goods_discount_rsd, o.personal_discount_rsd, o.promo_label, o.delivery_fee_rsd, o.delivery_offer_rsd, o.created_at, o.telegram_chat_id,
      o.status = 'confirmed' AND o.fulfillment = 'delivery' AND o.delivery_dispatched_at IS NOT NULL AS in_delivery,
      o.telegram_linked_at, o.fulfillment_date::text, left(o.fulfillment_time::text, 5) AS fulfillment_time,
      left(o.fulfillment_time_end::text, 5) AS fulfillment_time_end,
      o.delivery_preference, (${deliveryPreferenceAvailable}) AS can_choose_delivery_preference,
      o.delivery_email_availability IS NOT NULL AS email_scheduling, ${openEmailAvailability} AS email_availability, o.delivery_address,
      (${buyerCanCancel}) AS can_cancel,
      o.delivery_dates_version, o.delivery_selected_date::text,
      CASE WHEN o.status='pending_confirmation' AND o.delivery_selected_date IS NULL
        THEN (${openDeliveryDates})::text[] ELSE ARRAY[]::text[] END AS delivery_dates,
      (SELECT jsonb_build_object('version', s.order_version, 'date', s.fulfillment_date,
        'start', left(s.fulfillment_time::text, 5), 'end', left(s.fulfillment_time_end::text, 5),
        'deliveryFeeRsd', s.delivery_fee_rsd, 'recordDeliveryAgreement', s.record_delivery_agreement,
        'canAccept', s.telegram_prompt_message_id IS NULL, 'timeOnly', s.time_only,
        'alternativeStarts', ${scheduleAlternativeStarts('s', true)},
        'alternativeStart', CASE WHEN ((s.fulfillment_date + s.alternative_start) AT TIME ZONE 'Europe/Belgrade') > now()
          THEN left(s.alternative_start::text, 5) END)
        FROM belgrade_shop_schedule_offers s WHERE s.order_id=o.id AND s.order_version=o.version
          AND s.state='pending' AND o.status='pending_confirmation'
          AND (s.telegram_prompt_message_id IS NOT NULL OR
            ((s.fulfillment_date + s.fulfillment_time) AT TIME ZONE 'Europe/Belgrade') > now())) AS schedule_offer,
      (SELECT jsonb_build_object('date', s.buyer_date, 'start', left(s.buyer_time::text, 5), 'end', left(s.buyer_time_end::text, 5))
        FROM belgrade_shop_schedule_offers s WHERE s.order_id=o.id AND s.order_version=o.version-1
          AND s.state='buyer_proposed' AND o.status='pending_confirmation') AS buyer_schedule,
      (SELECT jsonb_agg(jsonb_build_object('id', l.product_id, 'quantity', l.quantity,
        'unitPriceRsd', l.unit_price_rsd,
        'name', coalesce(l.product_names ->> coalesce($2::text, o.locale), p.details -> 'texts' -> coalesce($2::text, o.locale) ->> 'name',
          l.product_names ->> o.locale, p.details -> 'texts' -> o.locale ->> 'name'),
        'photo', p.details ->> 'photo') ORDER BY l.product_id)
        FROM belgrade_shop_order_lines l JOIN belgrade_shop_products p ON p.id=l.product_id
        WHERE l.order_id=o.id) AS items,
      o.status='pending_confirmation' AND EXISTS (SELECT 1 FROM belgrade_shop_schedule_offers s
        WHERE s.order_id=o.id AND s.order_version=o.version-1 AND s.state='declined') AS waiting_for_new_time
      FROM belgrade_shop_orders o WHERE o.tracking_token=$1`, [request.body.token, request.body.locale ?? null]);
    if (!order) return reply.code(404).send({ error: 'ORDER_NOT_FOUND' });
    if (order.schedule_offer?.timeOnly) {
      const offer = order.schedule_offer;
      offer.counterDurationMinutes = timeWindowMinutes(offer.start, offer.end);
      offer.counterBounds = deliveryPreferenceWindow(order.delivery_preference);
    }
    if (order.schedule_offer && !withinDeliveryHours(order.fulfillment, order.schedule_offer.start, order.schedule_offer.end)) {
      order.schedule_offer.canAccept = false;
    }
    const deliveryFeeRsd = order.schedule_offer?.deliveryFeeRsd ??
      (order.status === 'pending_confirmation' ? order.delivery_offer_rsd ?? order.delivery_fee_rsd : order.delivery_fee_rsd);
    return { orderNumber: order.public_code, locale: order.locale, status: order.status, canCancel: order.can_cancel,
      inDelivery: order.in_delivery,
      subtotalRsd: order.subtotal_rsd, goodsDiscountRsd: order.goods_discount_rsd,
      ...(order.promo_label && { promoLabel: order.promo_label }),
      ...(order.personal_discount_rsd && { personalDiscountRsd: order.personal_discount_rsd }),
      items: trackingItems(order.items ?? [], request.body.locale ?? order.locale).map((item, i) => ({
        ...item, unitPriceRsd: order.items[i].unitPriceRsd
      })),
      fulfillment: order.fulfillment, totalRsd: deliveryFeeRsd === null ? null : order.subtotal_rsd + deliveryFeeRsd,
      deliveryFeeRsd, scheduleOffer: order.schedule_offer, buyerSchedule: order.buyer_schedule, waitingForNewTime: order.waiting_for_new_time,
      deliveryHours: order.fulfillment === 'delivery' ? deliveryHours : null,
      deliveryPreference: order.delivery_preference, canChooseDeliveryPreference: order.can_choose_delivery_preference,
      deliveryDate: order.delivery_selected_date, deliveryDates: order.delivery_dates, deliveryDatesVersion: order.delivery_dates_version,
      fulfillmentDate: order.fulfillment_date,
      fulfillmentTime: order.fulfillment_time, fulfillmentTimeEnd: order.fulfillment_time_end,
      ...(order.fulfillment === 'delivery' && order.delivery_address?.trim() && { deliveryAddress: order.delivery_address }),
      ...(order.email_scheduling && { emailAvailability: order.email_availability,
        updatesInTelegram: config.buyerEnabled && Boolean(order.telegram_chat_id) }),
      telegramLink: buyerLink(order, order.request_id, config), contacts };
  });

  fastify.post('/shop/belgrade/order-status/cancel', {
    bodyLimit: 4096,
    config: { rateLimit: { max: 8, timeWindow: '1 minute' } },
    schema: { body: { type: 'object', additionalProperties: false, required: ['token'],
      properties: { token: trackingTokenSchema, reason: { type: 'string', maxLength: 500, pattern: '^[^\\u0000]*$' } } } }
  }, async (request, reply) => {
    reply.header('Cache-Control', 'private, no-store');
    const { token, reason } = request.body;
    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');
      const { rows: [order] } = await client.query(`SELECT id, status, delivery_house_key FROM belgrade_shop_orders
        WHERE tracking_token=$1 FOR UPDATE`, [token]);
      if (!order) {
        await client.query('ROLLBACK');
        return reply.code(404).send({ error: 'ORDER_NOT_FOUND' });
      }
      if (order.status !== 'cancelled') {
        const { rows: [eligibility] } = await client.query(`SELECT (${buyerCanCancel}) AS allowed
          FROM belgrade_shop_orders o WHERE o.id=$1`, [order.id]);
        if (!eligibility.allowed) {
          await client.query('ROLLBACK');
          return reply.code(409).send({ error: 'CANCELLATION_UNAVAILABLE' });
        }
        if (order.delivery_house_key) await lockAddress(client, { house: order.delivery_house_key });
        await releaseStock(client, order.id);
        await client.query(`UPDATE belgrade_shop_orders SET status='cancelled', admin_reminder_due_at=NULL,
          version=version+1, updated_at=now() WHERE id=$1`, [order.id]);
        await client.query(`INSERT INTO belgrade_shop_order_events
          (order_id, order_version, status, delivery_fee_rsd, fulfillment_date, fulfillment_time, cancellation_reason)
          SELECT id, version, status, delivery_fee_rsd, fulfillment_date, fulfillment_time, $2
          FROM belgrade_shop_orders WHERE id=$1`, [order.id, reason?.trim() || null]);
        await client.query(`UPDATE belgrade_shop_notifications SET state='skipped'
          WHERE order_id=$1 AND state='pending'`, [order.id]);
        await enqueue(client, order.id, ['email', 'buyer_telegram', 'admin_telegram']);
      }
      await client.query('COMMIT');
      return { status: 'cancelled' };
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  });

  fastify.post('/shop/belgrade/order-status/delivery-date', {
    bodyLimit: 1024,
    config: { rateLimit: { max: 12, timeWindow: '1 minute' } },
    schema: { body: { type: 'object', additionalProperties: false, required: ['token', 'date', 'offerVersion'],
      properties: { token: trackingTokenSchema, date: scheduleDateField,
        offerVersion: { type: 'integer', minimum: 1, maximum: 2147483647 } } } }
  }, async (request, reply) => {
    reply.header('Cache-Control', 'private, no-store');
    const { token, date, offerVersion } = request.body;
    const order = await saveDeliveryDate(db, { trackingToken: token, date, offerVersion });
    if (!order) return reply.code(404).send({ error: 'ORDER_NOT_FOUND' });
    if (!order.delivery_selected_date) return reply.code(409).send({ error: 'DELIVERY_DATE_UNAVAILABLE' });
    return { deliveryDate: order.delivery_selected_date };
  });

  fastify.post('/shop/belgrade/order-status/delivery-preference', {
    bodyLimit: 1024,
    config: { rateLimit: { max: 12, timeWindow: '1 minute' } },
    schema: { body: { type: 'object', additionalProperties: false, required: ['token', 'preference'],
      properties: { token: trackingTokenSchema, preference: { enum: deliveryPreferences }, date: scheduleDateField,
        offerVersion: { type: 'integer', minimum: 1 } } } }
  }, async (request, reply) => {
    reply.header('Cache-Control', 'private, no-store');
    const { token, preference, date, offerVersion } = request.body;
    if (date && !validDate(date)) return reply.code(400).send({ error: 'DELIVERY_DATE_UNAVAILABLE' });
    const order = await saveDeliveryPreference(db, { trackingToken: token, preference, date, offerVersion });
    if (!order) return reply.code(404).send({ error: 'ORDER_NOT_FOUND' });
    if (!order.delivery_preference) return reply.code(409).send({ error: 'DELIVERY_PREFERENCE_UNAVAILABLE' });
    return { deliveryPreference: order.delivery_preference };
  });

  fastify.post('/shop/belgrade/order-status/schedule', {
    bodyLimit: 1024,
    config: { rateLimit: { max: 12, timeWindow: '1 minute' } },
    schema: { body: { type: 'object', additionalProperties: false, required: ['token', 'version', 'accept'],
      properties: { token: trackingTokenSchema, version: { type: 'integer', minimum: 1, maximum: 2147483647 },
        accept: { type: 'boolean' }, selectedStart: scheduleTimeField, counter: { type: 'object', additionalProperties: false, required: ['start'],
          properties: { date: scheduleDateField, start: scheduleTimeField, end: scheduleTimeField } } } } }
  }, async (request, reply) => {
    reply.header('Cache-Control', 'private, no-store');
    const { token, version, accept, counter, selectedStart } = request.body;
    if (accept && counter) return reply.code(400).send({ error: 'INVALID_SCHEDULE_ACTION' });
    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await respondToSchedule(client, { trackingToken: token, version, accept, counter, selectedStart });
      if (result.confirmed) await enqueueScheduleConfirmation(client, result, config.buyerEnabled);
      await client.query('COMMIT');
      if (result.outcome === 'outside_delivery_hours' || result.reason === 'deliveryHours') {
        return reply.code(400).send({ error: 'SCHEDULE_OUTSIDE_DELIVERY_HOURS' });
      }
      if (result.reason === 'duration') return reply.code(400).send({ error: 'SCHEDULE_COUNTER_DURATION_REQUIRED' });
      if (result.reason === 'deliveryPreference') return reply.code(400).send({ error: 'SCHEDULE_OUTSIDE_DELIVERY_PREFERENCE' });
      if (result.outcome === 'invalid_time') return reply.code(400).send({ error: 'INVALID_SCHEDULE_TIME' });
      if (counter ? !result.sameCounter : result.outcome !== (accept ? 'accepted' : 'declined')) {
        return reply.code(409).send({ error: 'SCHEDULE_UNAVAILABLE' });
      }
      return { outcome: counter ? 'buyer_proposed' : result.outcome };
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  });
  fastify.post('/shop/belgrade/address-suggestions', {
    bodyLimit: 2048,
    config: { rateLimit: { max: 90, timeWindow: '1 minute' } },
    schema: { body: { type: 'object', additionalProperties: false, required: ['field', 'query'],
      properties: { field: { enum: ['area', 'street', 'house'] }, query: { type: 'string', maxLength: 120 },
        area: addressFields.area, street: addressFields.street } } }
  }, async (request, reply) => {
    reply.header('Cache-Control', 'no-store');
    if (!enabled || !zonedDelivery || !addressImportId) return reply.code(404).send({ error: 'ADDRESS_SUGGESTIONS_UNAVAILABLE' });
    return { suggestions: await suggestAddresses(db, addressImportId, request.body) };
  });

  fastify.post('/shop/belgrade/delivery-quote', {
    bodyLimit: 2048,
    config: { rateLimit: { max: 40, timeWindow: '1 minute' } },
    schema: { body: { type: 'object', additionalProperties: false, required: ['area', 'street', 'house', 'subtotalRsd'],
      properties: { ...addressFields, apartment: apartmentField, subtotalRsd: subtotalField,
        promo: orderPromo, packs: { type: 'integer', minimum: 1, maximum: 1980 } } } }
  }, async (request, reply) => {
    reply.header('Cache-Control', 'no-store');
    if (!enabled || !zonedDelivery) return reply.code(404).send({ error: 'DELIVERY_QUOTE_UNAVAILABLE' });
    const { subtotalRsd, packs } = request.body;
    const { quote } = await calculateDelivery(db, request.body, subtotalRsd);
    const promo = request.body.promo && await pricePromo(db, request.body.promo.phrase, subtotalRsd);
    return pricedQuote(quote, subtotalRsd, packs, promo);
  });

  fastify.post('/shop/belgrade/orders', {
    bodyLimit: 12 * 1024,
    config: { rateLimit: { max: 12, timeWindow: '1 minute' } },
    schema: { body: orderSchema }
  }, async (request, reply) => {
    reply.header('Cache-Control', 'no-store');
    if (!enabled) return reply.code(503).send({ error: 'ORDERING_CLOSED' });

    const order = normalizeOrder(request.body);
    if (!order) return reply.code(400).send({ error: 'INVALID_ORDER' });
    const requestId = request.body.requestId.toLowerCase();
    const requestHash = createHash('sha256').update(JSON.stringify(order)).digest('hex');
    const existingReceipt = existing => existing.request_hash === requestHash ? receipt(existing, requestId, config)
      : reply.code(409).send({ error: 'REQUEST_ALREADY_USED' });
    const admission = await admitOrder(request, order, requestId);
    if (admission.existing) return existingReceipt(admission.existing);
    if (admission.rejection) {
      const { status, error, code } = admission.rejection;
      if (code) {
        try {
          await sendVerification(order.email, { locale: order.locale, code });
        } catch {
          request.log.warn('Kitchen order verification email failed');
          await db.query('UPDATE belgrade_order_submissions SET email_failed=true WHERE request_id=$1', [requestId]);
          return reply.code(503).send({ error: 'ORDER_VERIFICATION_UNAVAILABLE' });
        }
      }
      if (status === 429) reply.header('Retry-After', '600');
      return reply.code(status).send({ error });
    }

    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');
      // Another submission could have finished while this one was being admitted.
      const existing = await lockAndFindOrder(client, requestId);
      if (existing) {
        await client.query('COMMIT');
        return existingReceipt(existing);
      }

      // Resolve the route before locking products. The expected subtotal is verified below.
      const { quote, identity } = zonedDelivery && order.deliveryAddress
        ? await calculateDelivery(client, order.deliveryAddress, order.expectedSubtotalRsd, true) : {};
      const { rows: [status] } = await client.query(
        'SELECT ordering_open FROM belgrade_ordering_status WHERE id FOR SHARE'
      );
      if (status?.ordering_open !== true) {
        await client.query('ROLLBACK');
        return reply.code(503).send({ error: 'ORDERING_CLOSED' });
      }
      const ids = order.items.map(item => item.id);
      const { rows } = await client.query(
        `SELECT id, unit_price_rsd, orderable, pickup_allowed, delivery_allowed, details
          FROM belgrade_shop_products WHERE published AND id = ANY($1::text[]) ORDER BY id FOR SHARE`,
        [ids]
      );
      if (rows.length !== ids.length || rows.some(product => !product.orderable)) {
        await client.query('ROLLBACK');
        return reply.code(409).send({ error: 'PRODUCT_UNAVAILABLE' });
      }
      const allowedMethod = order.fulfillment === 'delivery' ? 'delivery_allowed' : 'pickup_allowed';
      if (rows.some(product => !product[allowedMethod])) {
        await client.query('ROLLBACK');
        return reply.code(409).send({ error: 'PRODUCT_FULFILLMENT_UNAVAILABLE' });
      }
      const catalogue = new Map(rows.map(product => [product.id, product]));
      const subtotal = order.items.reduce((sum, item) => sum + catalogue.get(item.id).unit_price_rsd * item.quantity, 0);
      if (subtotal !== order.expectedSubtotalRsd) {
        await client.query('ROLLBACK');
        return reply.code(409).send({ error: 'PRICE_CHANGED', subtotalRsd: subtotal });
      }
      const packs = order.items.reduce((sum, item) => sum + item.quantity, 0);
      const promo = order.promo && await pricePromo(client, order.promo.phrase, subtotal, true);
      if (order.promo && (!promo || promo.percent !== order.promo.percent || promo.saving !== order.promo.expectedRsd)) {
        await client.query('ROLLBACK');
        return reply.code(409).send({ error: 'DISCOUNT_INVALID' });
      }
      const bulk = promo ? 0 : goodsDiscount(subtotal, packs);

      let deliveryFee = order.fulfillment === 'pickup' || subtotal >= freeDeliveryAtRsd ? 0 : null;
      if (order.fulfillment === 'delivery' && (zonedDelivery || order.deliveryAddress)) {
        if (!zonedDelivery || !order.deliveryAddress) {
          await client.query('ROLLBACK');
          return reply.code(409).send({ error: 'DELIVERY_MODE_CHANGED' });
        }
        if (quote.kind === 'incomplete') {
          await client.query('ROLLBACK');
          return reply.code(400).send({ error: 'INVALID_ORDER' });
        }
        if (quote.key !== order.deliveryQuoteKey) {
          await client.query('ROLLBACK');
          return reply.code(409).send({ error: 'DELIVERY_QUOTE_CHANGED', quote: pricedQuote(quote, subtotal, packs, promo) });
        }
        deliveryFee = quote.deliveryFeeRsd ?? null;
      }
      const personal = await redeemGift(client, order, subtotal, bulk);
      if (personal === null) {
        await client.query('ROLLBACK');
        return reply.code(409).send({ error: 'DISCOUNT_INVALID' });
      }
      const discount = bulk + personal + (promo?.saving ?? 0);
      let saved;
      for (let attempt = 0; attempt < 3 && !saved; attempt++) {
        const result = await client.query(
          `INSERT INTO belgrade_shop_orders
            (request_id, request_hash, locale, customer_name, email, phone, fulfillment, delivery_address,
              subtotal_rsd, delivery_fee_rsd, goods_discount_rsd, contact_channel, contact_handle, delivery_email_availability,
              reserve_on_confirmation, personal_discount_id, personal_discount_rsd, promo_label)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,true,$15,$16,$17)
           ON CONFLICT (public_code) DO NOTHING
           RETURNING id, public_code, fulfillment, status, subtotal_rsd, delivery_fee_rsd,
             goods_discount_rsd, personal_discount_rsd, promo_label, created_at, tracking_token, contact_channel`,
          [requestId, requestHash, order.locale, order.name, order.email, order.phone, order.fulfillment,
            order.address, subtotal - discount, deliveryFee, discount, order.contactChannel ?? 'phone', order.contactHandle ?? null,
            order.fulfillment === 'delivery' ? '{}' : null, order.gift?.id ?? null, personal, promo?.label ?? null]
        );
        [saved] = result.rows;
      }
      if (!saved) throw new Error('Could not assign a public order number');
      if (quote) {
        await client.query(`UPDATE belgrade_shop_orders SET delivery_zone_id=$2, delivery_zone_name=$3, delivery_fee_source=$4,
          delivery_house_key=$5, delivery_address_key=$6, standard_delivery_fee_rsd=$7, delivery_rate_reason=$8,
          delivery_visit=$9, delivery_promotion_id=$10 WHERE id=$1`,
        [saved.id, quote.zoneId ?? null, quote.zoneName ?? null, quote.kind === 'manual' ? 'manual' : 'zone',
          identity?.house ?? null, identity?.key ?? null, quote.standardDeliveryFeeRsd ?? null,
          quote.rateReason ?? quote.reason ?? null, quote.visit ?? null, quote.promotionId ?? null]);
      }
      for (const item of order.items) {
        const product = catalogue.get(item.id);
        await client.query(
          `INSERT INTO belgrade_shop_order_lines (order_id, product_id, quantity, unit_price_rsd, reserved_packs, product_names)
            VALUES ($1,$2,$3,$4,0,$5)`,
          [saved.id, item.id, item.quantity, product.unit_price_rsd,
            product.details ? Object.fromEntries(Object.entries(product.details.texts).map(([locale, text]) => [locale, text.name])) : null]
        );
      }
      await enqueue(client, saved.id, ['email', 'admin_telegram']);
      await client.query('COMMIT');
      return reply.code(201).send(receipt(saved, requestId, config));
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  });
}

module.exports = belgradeShopRoutes;
module.exports.freeDeliveryAtRsd = freeDeliveryAtRsd;

function pricedQuote({ visit, promotionId, ...quote }, subtotal, packs, promo) {
  const goodsDiscountRsd = promo?.saving ?? goodsDiscount(subtotal, packs);
  return { ...quote, goodsDiscountRsd,
    ...(quote.kind === 'quoted' && { totalRsd: subtotal - goodsDiscountRsd + quote.deliveryFeeRsd }) };
}
