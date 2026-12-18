const { registerGiftAdmin } = require('../belgrade-discounts');
const { requireAdmin } = require('../middleware');
const { enqueue, enqueueScheduleConfirmation, enqueueScheduleOffer, telegramConfig, telegramSend } = require('../belgrade-notifications');
const { issueCourierInvite } = require('../belgrade-courier');
const { checkOrderProducts, validDate, scheduleIsUpcoming, scheduleDateField, scheduleTimeField, deliveryHours,
  withinDeliveryHours, deliveryPreferenceAvailable, deliveryDateRequired, deliveryDateOptions,
  openDeliveryDates, enqueueDeliveryDates, deliveryPreferenceWindow, deliveryDatesNotification, telegramDeliveryDatesNotification,
  withinDeliveryPreference, timeWindowMinutes, twoHourEnd, scheduleAlternativeStarts } = require('../belgrade-schedule');
const registerBelgradeDeliveryAdmin = require('./belgrade-delivery-admin');
const { addressIdentity, lockAddress } = require('../belgrade-promotion');
const { findRegisteredAddress } = require('../belgrade-addresses');
const { trackingUrl } = require('../belgrade-order-tracking');
const { buyerCanCancel, releaseStock, validOrderEmail } = require('../belgrade-order-management');
const { sendBelgradeOrderMessage } = require('../email');

const idSchema = { type: 'string', pattern: '^[1-9][0-9]{0,17}$' };
const statuses = ['pending_confirmation', 'confirmed', 'completed', 'cancelled'];
const productColumns = `p.id, p.unit_price_rsd AS "priceRsd", p.orderable, p.published,
  p.pickup_allowed AS "pickupAllowed", p.delivery_allowed AS "deliveryAllowed", p.details, p.revision`;
const objectSchema = properties => ({ type: 'object', additionalProperties: false, required: Object.keys(properties), properties });
const stringField = maxLength => ({ type: 'string', minLength: 1, maxLength });
const productText = objectSchema({ name: stringField(120), description: stringField(500), ingredients: stringField(700) });
const booleanField = { type: 'boolean' };
const integerField = (minimum, maximum) => ({ type: 'integer', minimum, maximum });
const productEdit = objectSchema({
  priceRsd: integerField(1, 100000), revision: integerField(1, 2147483646),
  orderable: booleanField, published: booleanField, pickupAllowed: booleanField, deliveryAllowed: booleanField,
  details: objectSchema({
    photo: { enum: ['cover', 'final'].map(photo => '/images/recipes/cutlets-chicken-red-lentils/cutlets-chicken-red-lentils-' + photo + '.webp') },
    pieces: integerField(1, 99), weightGrams: integerField(1, 100000),
    texts: objectSchema({ ru: productText, 'sr-Latn': productText, en: productText })
  })
});
const orderColumns = `id::text AS "orderNumber", public_code AS "publicCode", created_at AS "createdAt",
  updated_at AS "updatedAt", status, version, locale, customer_name AS "customerName", email, phone,
  fulfillment, delivery_address AS "address", subtotal_rsd AS "subtotalRsd",
  delivery_dispatched_at AS "deliveryDispatchedAt",
  delivery_fee_rsd AS "deliveryFeeRsd", fulfillment_date::text AS "fulfillmentDate",
  delivery_zone_name AS "deliveryZoneName", delivery_fee_source AS "deliveryFeeSource",
  promo_label AS "promoLabel", goods_discount_rsd AS "goodsDiscountRsd", personal_discount_rsd AS "personalDiscountRsd", standard_delivery_fee_rsd AS "standardDeliveryFeeRsd",
  delivery_rate_reason AS "deliveryRateReason", delivery_visit AS "deliveryVisit",
  delivery_address_key IS NOT NULL AS "hasAddressHistory",
  delivery_offer_rsd AS "deliveryOfferRsd", delivery_agreed_at AS "deliveryAgreedAt",
  left(fulfillment_time::text, 5) AS "fulfillmentTime",
  left(fulfillment_time_end::text, 5) AS "fulfillmentTimeEnd",
  telegram_chat_id IS NOT NULL AS "telegramLinked", telegram_username AS "telegramUsername"`;
const feedbackEmailDue = `o.status = 'completed' AND o.feedback_email_sent_at IS NULL AND o.feedback_other_at IS NULL AND btrim(o.email) <> ''
  AND COALESCE(
    (SELECT c.handover_reported_at FROM belgrade_shop_couriers c WHERE c.order_id = o.id),
    (SELECT e.created_at FROM belgrade_shop_order_events e WHERE e.order_id = o.id AND e.status = 'completed'
      ORDER BY e.order_version LIMIT 1)
  ) <= now() - interval '168 hours'`;

function needsDeliveryFee(order) {
  return order.fulfillment === 'delivery' && order.deliveryFeeSource === null && order.deliveryFeeRsd === null;
}

module.exports = async function belgradeShopAdmin(fastify, options) {
  const db = options.database ?? require('../db');
  const sendOrderMessage = options.sendOrderMessage ?? sendBelgradeOrderMessage;
  const config = options.telegramConfig ?? telegramConfig();
  registerGiftAdmin(fastify, db, config, options);
  const addressImportId = options.addressImportId ?? process.env.BELGRADE_ADDRESS_IMPORT_ID;
  registerBelgradeDeliveryAdmin(fastify, db, options.addressImportId, options.roadDelivery);
  const path = '/admin/shop/belgrade/orders';
  const stockPath = '/admin/shop/belgrade/stock';
  const productsPath = '/admin/shop/belgrade/products';
  const stockCount = { type: 'integer', minimum: 0, maximum: 2147483647 };

  const orderingPath = '/admin/shop/belgrade/ordering';
  const orderingEnabled = options.enabled ?? process.env.BELGRADE_ORDERS_ENABLED === 'true';
  const orderingOptions = { preHandler: requireAdmin };

  fastify.get(orderingPath, orderingOptions, async (_request, reply) => {
    reply.header('Cache-Control', 'private, no-store');
    const { rows: [status] } = await db.query('SELECT ordering_open FROM belgrade_ordering_status WHERE id');
    return { enabled: orderingEnabled, orderingOpen: orderingEnabled && status?.ordering_open === true };
  });

  fastify.put(orderingPath, {
    ...orderingOptions, bodyLimit: 1024, schema: { body: objectSchema({ orderingOpen: booleanField }) }
  }, async (request, reply) => {
    reply.header('Cache-Control', 'private, no-store');
    if (!orderingEnabled) return reply.code(409).send({ error: 'ORDERING_DISABLED' });
    const { rows: [status] } = await db.query(
      'UPDATE belgrade_ordering_status SET ordering_open = $1 WHERE id RETURNING ordering_open',
      [request.body.orderingOpen]
    );
    return { enabled: true, orderingOpen: status.ordering_open };
  });

  fastify.get(path + '/attention', { preHandler: requireAdmin }, async (_request, reply) => {
    reply.header('Cache-Control', 'private, no-store');
    const { rows: [result] } = await db.query(`SELECT
      count(*) FILTER (WHERE o.status = 'pending_confirmation')::integer AS pending,
      count(*) FILTER (WHERE ${feedbackEmailDue})::integer AS feedback
      FROM belgrade_shop_orders o
      WHERE o.status IN ('pending_confirmation', 'completed')`);
    return result;
  });

  fastify.get('/admin/shop/belgrade/delivery-schedule', {
    preHandler: requireAdmin,
    schema: { querystring: { type: 'object', additionalProperties: false, properties: { date: scheduleDateField } } }
  }, async (request, reply) => {
    reply.header('Cache-Control', 'private, no-store');
    const { date } = request.query;
    if (date !== undefined && !validDate(date)) return reply.code(400).send({ error: 'INVALID_DELIVERY_DATE' });
    const { rows } = await db.query(`SELECT o.id::text AS "orderNumber", o.public_code AS "publicCode",
      o.status, o.customer_name AS "customerName", o.phone, o.email, o.contact_channel AS "contactChannel",
      o.contact_handle AS "contactHandle", o.delivery_address AS address, o.delivery_zone_name AS "deliveryZoneName",
      o.fulfillment_date::text AS "fulfillmentDate", left(o.fulfillment_time::text, 5) AS "fulfillmentTime",
      left(o.fulfillment_time_end::text, 5) AS "fulfillmentTimeEnd", o.subtotal_rsd AS "subtotalRsd",
      o.delivery_fee_rsd AS "deliveryFeeRsd", c.handover_reported_at AS "courierReportedAt",
      o.delivery_dispatched_at AS "deliveryDispatchedAt",
      COALESCE((SELECT jsonb_agg(jsonb_build_object('productId', l.product_id,
        'productNames', l.product_names, 'quantity', l.quantity) ORDER BY l.product_id)
        FROM belgrade_shop_order_lines l WHERE l.order_id = o.id), '[]'::jsonb) AS items
      FROM belgrade_shop_orders o LEFT JOIN belgrade_shop_couriers c ON c.order_id = o.id
      WHERE o.fulfillment = 'delivery' AND o.status IN ('confirmed', 'completed')
        AND o.fulfillment_time IS NOT NULL
        AND (o.fulfillment_date = $1::date OR
          ($1::date IS NULL AND o.fulfillment_date >= (now() AT TIME ZONE 'Europe/Belgrade')::date))
      ORDER BY o.fulfillment_date, o.fulfillment_time, o.id`, [date ?? null]);
    return { orders: rows };
  });

  fastify.get(productsPath, { preHandler: requireAdmin }, async (_request, reply) => {
    reply.header('Cache-Control', 'private, no-store');
    const { rows } = await db.query(`SELECT ${productColumns}, s.packs AS "fulfilledPacks", s.orders AS "fulfilledOrders"
      FROM belgrade_shop_products p CROSS JOIN LATERAL (
        SELECT coalesce(sum(l.quantity),0)::integer AS packs, count(*)::integer AS orders
        FROM belgrade_shop_order_lines l JOIN belgrade_shop_orders o ON o.id=l.order_id
        WHERE l.product_id=p.id AND o.status='completed'
      ) s WHERE p.details IS NOT NULL ORDER BY p.id`);
    return { products: rows };
  });

  fastify.put(productsPath + '/:id', {
    preHandler: requireAdmin, bodyLimit: 12000,
    schema: { params: objectSchema({ id: { const: 'cutlets-chicken-red-lentils' } }), body: productEdit }
  }, async (request, reply) => {
    const { priceRsd, revision, orderable, published, pickupAllowed, deliveryAllowed, details } = request.body;
    if ((orderable && (!published || !pickupAllowed && !deliveryAllowed)) ||
        Object.values(details.texts).some(text => Object.values(text).some(value => !value.trim()))) {
      return reply.code(400).send({ error: 'INVALID_PRODUCT_SETTINGS' });
    }
    const { rows: [product] } = await db.query(`UPDATE belgrade_shop_products p SET unit_price_rsd=$2, orderable=$3,
      published=$4, pickup_allowed=$5, delivery_allowed=$6, details=$7, revision=revision+1
      WHERE p.id=$1 AND p.revision=$8 AND p.details IS NOT NULL RETURNING ${productColumns}`,
    [request.params.id, priceRsd, orderable, published, pickupAllowed, deliveryAllowed, details, revision]);
    return product ?? reply.code(409).send({ error: 'PRODUCT_SETTINGS_CHANGED' });
  });

  fastify.get(stockPath, { preHandler: requireAdmin }, async (_request, reply) => {
    reply.header('Cache-Control', 'private, no-store');
    const { rows } = await db.query('SELECT id, stock_packs AS "stockPacks" FROM belgrade_shop_products ORDER BY id');
    return { products: rows };
  });

  fastify.put(stockPath + '/:id', {
    preHandler: requireAdmin,
    bodyLimit: 1024,
    schema: {
      params: { type: 'object', required: ['id'], properties: {
        id: { type: 'string', maxLength: 80, pattern: '^[a-z0-9-]+$' }
      } },
      body: {
        type: 'object', additionalProperties: false, required: ['stockPacks', 'expectedStockPacks'],
        properties: { stockPacks: stockCount, expectedStockPacks: stockCount }
      }
    }
  }, async (request, reply) => {
    reply.header('Cache-Control', 'private, no-store');
    const { id } = request.params;
    const { stockPacks, expectedStockPacks } = request.body;
    const { rows: [saved] } = await db.query(`UPDATE belgrade_shop_products SET stock_packs = $2
      WHERE id = $1 AND stock_packs = $3 RETURNING id, stock_packs AS "stockPacks"`, [id, stockPacks, expectedStockPacks]);
    if (saved) return saved;
    const current = await db.query('SELECT 1 FROM belgrade_shop_products WHERE id = $1', [id]);
    return current.rows.length
      ? reply.code(409).send({ error: 'STOCK_CHANGED' })
      : reply.code(404).send({ error: 'PRODUCT_NOT_FOUND' });
  });

  fastify.get(path, {
    preHandler: requireAdmin,
    schema: { querystring: {
      type: 'object', additionalProperties: false,
      properties: { status: { enum: statuses }, before: idSchema, order: idSchema, feedbackDue: booleanField }
    } }
  }, async (request, reply) => {
    reply.header('Cache-Control', 'private, no-store');
    const { status, before, order, feedbackDue = false } = request.query;
    const result = await db.query(`SELECT ${orderColumns}, o.tracking_token AS "trackingToken", o.contact_channel AS "contactChannel",
      o.contact_handle AS "contactHandle",
      COALESCE((${feedbackEmailDue}), false) AS "feedbackEmailDue", o.feedback_email_sent_at AS "feedbackEmailSentAt",
      o.feedback_other_at AS "feedbackOtherAt", o.feedback_other_channel AS "feedbackOtherChannel",
      ${config.buyerEnabled ? 'TRUE' : 'FALSE'} AND o.telegram_chat_id IS NOT NULL AS "feedbackTelegramAvailable",
      (SELECT jsonb_build_object('reason', e.cancellation_reason) FROM belgrade_shop_order_events e
        WHERE o.status='cancelled' AND e.order_id=o.id AND e.status='cancelled' AND e.actor_id IS NULL
        ORDER BY e.order_version DESC LIMIT 1) AS "buyerCancellation",
      o.delivery_preference AS "deliveryPreference",
      o.delivery_email_availability AS "emailAvailability",
      (${deliveryPreferenceAvailable}) AS "canChooseDeliveryPreference",
      (${deliveryDateRequired}) AS "deliveryDateRequired", o.delivery_selected_date::text AS "deliveryDate",
      (${openDeliveryDates})::text[] AS "offeredDeliveryDates",
      ${deliveryDatesNotification} AS "deliveryDatesNotification",
      ${telegramDeliveryDatesNotification} AS "telegramDeliveryDatesNotification",
      (SELECT jsonb_build_object(
        'date', s.fulfillment_date, 'start', left(s.fulfillment_time::text, 5), 'end', left(s.fulfillment_time_end::text, 5),
        'state', CASE WHEN s.state='pending' AND (s.order_version<>o.version OR o.status<>'pending_confirmation'
          OR (s.telegram_prompt_message_id IS NULL AND ((s.fulfillment_date + s.fulfillment_time) AT TIME ZONE 'Europe/Belgrade') <= now())) THEN 'expired'
          WHEN s.state='pending' AND s.telegram_prompt_message_id IS NOT NULL THEN 'awaiting_buyer_time'
          WHEN s.state='buyer_proposed' AND (s.order_version<>o.version-1 OR o.status<>'pending_confirmation'
          OR ((s.buyer_date + s.buyer_time) AT TIME ZONE 'Europe/Belgrade') <= now()) THEN 'buyer_expired'
          ELSE s.state END,
        'buyerDate', s.buyer_date, 'buyerStart', left(s.buyer_time::text, 5), 'buyerEnd', left(s.buyer_time_end::text, 5),
        'alternativeStart', left(s.alternative_start::text, 5),
        'alternativeStarts', ${scheduleAlternativeStarts('s')},
        'notifications', (SELECT jsonb_object_agg(n.channel, n.state) FROM belgrade_shop_notifications n
          WHERE n.order_id=s.order_id AND n.order_version=s.order_version AND n.event_kind='schedule_offer'))
        FROM belgrade_shop_schedule_offers s
        WHERE s.order_id=o.id ORDER BY s.order_version DESC LIMIT 1) AS "scheduleOffer",
      EXISTS (SELECT 1 FROM belgrade_shop_couriers c WHERE c.order_id=o.id AND c.courier_chat_id IS NOT NULL) AS "courierAssigned",
      (SELECT c.handover_reported_at FROM belgrade_shop_couriers c WHERE c.order_id=o.id) AS "courierReportedAt"
      FROM belgrade_shop_orders o
      WHERE ($1::text IS NULL OR status = $1) AND ($2::bigint IS NULL OR id < $2)
        AND ($3::bigint IS NULL OR id = $3) AND (NOT $4::boolean OR (${feedbackEmailDue}))
      ORDER BY id DESC LIMIT 26`, [status ?? null, before ?? null, order ?? null, feedbackDue]);
    const orders = result.rows.slice(0, 25);
    const dateOptions = orders.some(order => order.deliveryDateRequired) ? await deliveryDateOptions(db) : null;
    const lines = await db.query(`SELECT order_id::text AS "orderNumber", product_id AS "productId",
      quantity, unit_price_rsd AS "unitPriceRsd", reserved_packs AS "reservedPacks", product_names AS "productNames"
      FROM belgrade_shop_order_lines WHERE order_id = ANY($1::bigint[]) ORDER BY order_id, product_id`,
    [orders.map(order => order.orderNumber)]);
    const byOrder = new Map(orders.map(order => [order.orderNumber, []]));
    for (const line of lines.rows) byOrder.get(line.orderNumber).push(line);
    return {
      orders: orders.map(({ trackingToken, ...order }) => {
        const offer = order.scheduleOffer;
        if ((offer?.state === 'pending' && !withinDeliveryHours(order.fulfillment, offer.start, offer.end)) ||
            (offer?.state === 'buyer_proposed' && !withinDeliveryHours(order.fulfillment, offer.buyerStart, offer.buyerEnd))) {
          offer.state = 'outside_hours';
        }
        const canOfferDeliveryDates = order.deliveryDateRequired && !order.offeredDeliveryDates.includes(order.deliveryDate);
        return { ...order, needsDeliveryFee: needsDeliveryFee(order), deliveryHours: order.fulfillment === 'delivery' ? deliveryHours : null,
          deliveryScheduleWindow: order.deliveryDateRequired && order.deliveryPreference
            ? deliveryPreferenceWindow(order.deliveryPreference) : null,
          canOfferDeliveryDates, deliveryDateOptions: canOfferDeliveryDates ? dateOptions : null,
          trackingUrl: trackingUrl(trackingToken), canInviteCourier: config.buyerEnabled, items: byOrder.get(order.orderNumber) };
      }),
      next: result.rows.length > 25 ? orders.at(-1).orderNumber : null
    };
  });

  function stopOrderReminders(id) {
    return db.query(`UPDATE belgrade_shop_orders SET admin_reminder_due_at = NULL
      WHERE id = $1 AND status = 'pending_confirmation' AND admin_reminder_due_at IS NOT NULL`, [id]);
  }

  fastify.post(path + '/:id/acknowledge', {
    preHandler: requireAdmin,
    schema: { params: objectSchema({ id: idSchema }) }
  }, async (request, reply) => {
    reply.header('Cache-Control', 'private, no-store');
    await stopOrderReminders(request.params.id);
    return reply.code(204).send();
  });

  const orderEmailOptions = {
    preHandler: requireAdmin,
    config: { rateLimit: { max: 10, timeWindow: '1 hour' } },
    bodyLimit: 40000
  };
  const emailText = { ...stringField(6000), pattern: '\\S' };

  async function sendEmail(request, order, subject) {
    const { id } = request.params;
    const email = order.email.trim();
    try {
      const result = await sendOrderMessage(email, {
        reference: order.public_code ?? id, locale: order.locale, text: request.body.text.trim(),
        ...(subject ? { subject } : {})
      });
      request.log.info({ orderId: id, adminId: request.user.sub, messageId: result?.messageId }, 'Kitchen order email accepted by SMTP');
      return { email };
    } catch (error) {
      request.log.error({ orderId: id, code: error.code, responseCode: error.responseCode }, 'Kitchen order email send failed');
      return null;
    }
  }

  fastify.post(path + '/:id/email', {
    ...orderEmailOptions,
    schema: {
      params: objectSchema({ id: idSchema }),
      body: objectSchema({ text: emailText })
    }
  }, async (request, reply) => {
    reply.header('Cache-Control', 'private, no-store');
    const { id } = request.params;
    const { rows: [order] } = await db.query('SELECT public_code, email, locale FROM belgrade_shop_orders WHERE id = $1', [id]);
    if (!order) return reply.code(404).send({ error: 'ORDER_NOT_FOUND' });
    if (!validOrderEmail(order.email?.trim())) return reply.code(409).send({ error: 'INVALID_ORDER_EMAIL' });
    const result = await sendEmail(request, order);
    if (!result) return reply.code(502).send({ error: 'ORDER_EMAIL_SEND_FAILED' });
    await stopOrderReminders(id).catch(() => {
      request.log.error({ orderId: id }, 'Could not stop the Belgrade admin order reminder after sending email');
    });
    return result;
  });

  const feedbackBodies = {
    email: objectSchema({ text: emailText, subject: { ...stringField(160), pattern: '\\S' } }),
    telegram: objectSchema({ text: { ...emailText, maxLength: 4096 } }),
    manual: objectSchema({})
  };
  for (const [channel, body] of Object.entries(feedbackBodies)) {
    fastify.post(path + '/:id/feedback-' + channel, {
      ...orderEmailOptions, schema: { params: objectSchema({ id: idSchema }), body }
    }, (request, reply) => submitFeedback(request, reply, channel));
  }

  async function submitFeedback(request, reply, channel) {
    reply.header('Cache-Control', 'private, no-store');
    const { id } = request.params;
    if (/[\x00-\x1f\x7f]/.test(request.body.subject)) return reply.code(400).send({ error: 'INVALID_EMAIL_SUBJECT' });
    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');
      const { rows: [order] } = await client.query(`SELECT public_code, email, locale, telegram_chat_id, feedback_email_sent_at, feedback_other_at,
        (${feedbackEmailDue}) AS due FROM belgrade_shop_orders o WHERE id = $1 FOR NO KEY UPDATE`, [id]);
      if (!order || !order.due || (channel === 'email' && !validOrderEmail(order.email?.trim()))) {
        await client.query('ROLLBACK');
        if (!order) return reply.code(404).send({ error: 'ORDER_NOT_FOUND' });
        if (order.feedback_email_sent_at || order.feedback_other_at) return reply.code(409).send({ error: 'FEEDBACK_EMAIL_ALREADY_SENT' });
        if (!order.due) return reply.code(409).send({ error: 'FEEDBACK_EMAIL_NOT_DUE' });
        return reply.code(409).send({ error: 'INVALID_ORDER_EMAIL' });
      }
      if (channel === 'telegram' && (!config.buyerEnabled || !order.telegram_chat_id)) {
        await client.query('ROLLBACK');
        return reply.code(409).send({ error: 'FEEDBACK_TELEGRAM_UNAVAILABLE' });
      }
      const { rows: [saved] } = channel === 'email'
        ? await client.query(`UPDATE belgrade_shop_orders SET feedback_email_sent_at = clock_timestamp()
            WHERE id = $1 RETURNING feedback_email_sent_at AS "feedbackEmailSentAt"`, [id])
        : await client.query(`UPDATE belgrade_shop_orders SET feedback_other_at = clock_timestamp(), feedback_other_channel = $2
            WHERE id = $1 RETURNING feedback_other_at AS "feedbackOtherAt", feedback_other_channel AS "feedbackOtherChannel"`, [id, channel]);
      let result;
      if (channel === 'email') {
        result = await sendEmail(request, order, request.body.subject.trim());
        if (!result) {
          await client.query('ROLLBACK');
          return reply.code(502).send({ error: 'ORDER_EMAIL_SEND_FAILED' });
        }
      } else if (channel === 'telegram') {
        const label = { ru: 'Ответить Юлии', en: 'Reply to Yulia', 'sr-Latn': 'Odgovorite Juliji' };
        try {
          await (options.sendFeedbackTelegram ?? telegramSend)(config.token, order.telegram_chat_id, request.body.text.trim(), {
            inline_keyboard: [[{ text: label[order.locale] ?? label.ru, url: 'https://t.me/VoronovaKitchen_Belgrade' }]]
          });
        } catch {
          await client.query('ROLLBACK');
          return reply.code(502).send({ error: 'FEEDBACK_TELEGRAM_FAILED' });
        }
      }
      await client.query('COMMIT');
      return { ...result, ...saved };
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  }

  fastify.post(path + '/:id/courier-invite', {
    preHandler: requireAdmin,
    bodyLimit: 1024,
    schema: { params: objectSchema({ id: idSchema }), body: objectSchema({ replace: booleanField }) }
  }, async (request, reply) => {
    reply.header('Cache-Control', 'private, no-store');
    if (!config.buyerEnabled) return reply.code(409).send({ error: 'COURIER_UNAVAILABLE' });
    const result = await issueCourierInvite(db, request.params.id, config.username, request.body.replace);
    if (result.error) return reply.code(result.error === 'ORDER_NOT_FOUND' ? 404 : 409).send(result);
    return result;
  });

  fastify.get(path + '/:id/address-history', {
    preHandler: requireAdmin, schema: { params: { type: 'object', required: ['id'], properties: { id: idSchema } } }
  }, async (request, reply) => {
    reply.header('Cache-Control', 'private, no-store');
    const { rows } = await db.query(`SELECT h.public_code AS "publicCode", h.status, h.created_at AS "createdAt",
      h.delivery_fee_rsd AS "deliveryFeeRsd", h.delivery_zone_name AS "deliveryZoneName", h.delivery_rate_reason AS "deliveryRateReason"
      FROM belgrade_shop_orders o JOIN belgrade_shop_orders h ON h.delivery_address_key = o.delivery_address_key
      WHERE o.id = $1 ORDER BY h.id DESC LIMIT 100`, [request.params.id]);
    return { orders: rows };
  });

  fastify.delete(path + '/:id', {
    preHandler: requireAdmin,
    bodyLimit: 1024,
    schema: {
      params: objectSchema({ id: idSchema }),
      body: objectSchema({ version: integerField(1, 2147483647) })
    }
  }, async (request, reply) => {
    reply.header('Cache-Control', 'private, no-store');
    const { id } = request.params;
    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');
      const { rows: [order] } = await client.query(
        'SELECT version FROM belgrade_shop_orders WHERE id=$1 FOR UPDATE', [id]);
      if (!order || order.version !== request.body.version) {
        await client.query('ROLLBACK');
        return order
          ? reply.code(409).send({ error: 'ORDER_CHANGED' })
          : reply.code(404).send({ error: 'ORDER_NOT_FOUND' });
      }

      const { rows: [{ reserved }] } = await client.query(
        `SELECT (${buyerCanCancel}) AS reserved FROM belgrade_shop_orders o WHERE o.id=$1`, [id]);
      if (reserved) await releaseStock(client, id);

      await client.query(`INSERT INTO belgrade_shop_courier_map_stops (chat_id, message_id, expires_at)
        SELECT buyer_chat_id, buyer_message_id, tracking_expires_at FROM belgrade_shop_couriers
        WHERE order_id=$1 AND buyer_message_id IS NOT NULL AND tracking_expires_at > now()
        ON CONFLICT DO NOTHING`, [id]);
      await client.query('DELETE FROM belgrade_shop_orders WHERE id=$1', [id]);
      await client.query('COMMIT');
      request.log.info({ orderId: id, adminId: request.user.sub }, 'Kitchen order deleted');
      return { deleted: true };
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  });

  fastify.put(path + '/:id', {
    preHandler: requireAdmin,
    bodyLimit: 2048,
    schema: {
      params: { type: 'object', required: ['id'], properties: { id: idSchema } },
      body: {
        type: 'object', additionalProperties: false, required: ['action', 'version'],
        properties: {
          action: { enum: ['confirm', 'cancel', 'complete', 'offer_delivery', 'waive_delivery', 'restore_delivery', 'review_address',
            'offer_dates', 'offer_schedule', 'accept_buyer_schedule', 'confirm_agreed_delivery', 'dispatch_delivery', 'undo_dispatch'] },
          version: { type: 'integer', minimum: 1 },
          deliveryFeeRsd: { type: 'integer', minimum: 0, maximum: 100000 },
          deliveryAgreed: { const: true },
          includeToday: booleanField,
          availability: { type: 'object', minProperties: 1, maxProperties: 3, propertyNames: scheduleDateField,
            additionalProperties: { type: 'array', minItems: 1, maxItems: 2, uniqueItems: true, items: { enum: ['first', 'second'] } } },
          fulfillmentDate: scheduleDateField,
          fulfillmentTime: scheduleTimeField,
          fulfillmentTimeEnd: scheduleTimeField,
          alternativeStart: scheduleTimeField,
          // Reserve buttons for the primary window, a counteroffer, and the order link.
          alternativeStarts: { type: 'array', maxItems: 97, uniqueItems: true, items: scheduleTimeField },
          outsideDelivery: { const: true },
          addressReview: { type: 'object', additionalProperties: false, required: ['area', 'street', 'house'],
            properties: { area: { type: 'string', maxLength: 100 }, street: { type: 'string', maxLength: 120 },
              house: { type: 'string', maxLength: 24 }, apartment: { type: 'string', maxLength: 32 } } }
        }
      }
    }
  }, async (request, reply) => {
    reply.header('Cache-Control', 'private, no-store');
    const { id } = request.params;
    const { action, version, deliveryFeeRsd, deliveryAgreed, fulfillmentDate, fulfillmentTime, fulfillmentTimeEnd,
      alternativeStart, alternativeStarts = alternativeStart ? [alternativeStart] : [] } = request.body;
    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await client.query(`SELECT ${orderColumns}, delivery_house_key AS "deliveryHouseKey",
          (${deliveryDateRequired}) AS "deliveryDateRequired", o.delivery_selected_date::text AS "deliveryDate",
          o.delivery_preference AS "deliveryPreference", o.delivery_email_availability AS "emailAvailability",
          (${openDeliveryDates})::text[] AS "offeredDeliveryDates",
          ${deliveryDatesNotification} AS "deliveryDatesNotification",
          ${telegramDeliveryDatesNotification} AS "telegramDeliveryDatesNotification"
        FROM belgrade_shop_orders o WHERE id = $1 FOR UPDATE`, [id]);
      const order = result.rows[0];
      const reject = async (status, error) => {
        await client.query('ROLLBACK');
        return reply.code(status).send({ error });
      };
      if (!order) return await reject(404, 'ORDER_NOT_FOUND');
      const manualDelivery = order.fulfillment === 'delivery' && order.deliveryFeeSource === 'manual';
      const agreedDelivery = action === 'confirm_agreed_delivery';
      const nextStatus = { confirm: 'confirmed', accept_buyer_schedule: 'confirmed', confirm_agreed_delivery: 'confirmed',
        cancel: 'cancelled', complete: 'completed' }[action];
      if ((action === 'cancel' || action === 'complete') && order.status === nextStatus) {
        await client.query('COMMIT');
        return { orderNumber: id, status: order.status, version: order.version };
      }
      if (order.version !== version) return await reject(409, 'ORDER_CHANGED');
      if (action === 'dispatch_delivery' || action === 'undo_dispatch') {
        if (order.status !== 'confirmed' || order.fulfillment !== 'delivery') return await reject(409, 'INVALID_STATUS');
        const dispatch = action === 'dispatch_delivery';
        if (Boolean(order.deliveryDispatchedAt) === dispatch) {
          await client.query('COMMIT');
          return { orderNumber: id, status: order.status, version: order.version, deliveryDispatchedAt: order.deliveryDispatchedAt };
        }
        const { rows: [updated] } = await client.query(`UPDATE belgrade_shop_orders o
          SET delivery_dispatched_at = CASE WHEN $2 THEN now() END, version = version + 1, updated_at = now()
          WHERE o.id = $1 AND NOT EXISTS (SELECT 1 FROM belgrade_shop_couriers c
            WHERE c.order_id = o.id AND c.handover_reported_at IS NOT NULL)
          RETURNING version, delivery_dispatched_at AS "deliveryDispatchedAt"`, [id, dispatch]);
        if (!updated) return await reject(409, 'INVALID_STATUS');
        await client.query('COMMIT');
        return { orderNumber: id, status: order.status, ...updated };
      }
      if (action === 'offer_dates') {
        if (!order.deliveryDateRequired || order.offeredDeliveryDates.includes(order.deliveryDate)) {
          return await reject(409, 'DELIVERY_DATES_UNAVAILABLE');
        }
        const { includeToday, availability } = request.body;
        const emailScheduling = order.emailAvailability !== null;
        if (emailScheduling ? !availability : includeToday === undefined) return await reject(400, 'DELIVERY_DATES_REQUIRED');
        const { today, dates, localTime } = await deliveryDateOptions(client);
        if (includeToday && !dates.includes(today)) return await reject(409, 'TODAY_DELIVERY_CLOSED');
        const offeredDates = emailScheduling ? Object.keys(availability).sort() : dates.filter(date => includeToday || date !== today);
        if (emailScheduling && (offeredDates.some(date => !dates.includes(date)) ||
            availability[today]?.some(period => localTime >= (period === 'first' ? '13:00' : '20:00')))) {
          return await reject(409, 'TODAY_DELIVERY_CLOSED');
        }
        const sameDates = offeredDates.join(',') === order.offeredDeliveryDates.join(',') &&
          (!emailScheduling || offeredDates.every(date => order.emailAvailability[date]?.length === availability[date].length &&
            availability[date].every(period => order.emailAvailability[date].includes(period))));
        if (sameDates && !['failed', 'skipped'].includes(order.deliveryDatesNotification)) {
          await client.query('COMMIT');
          return { orderNumber: id, status: order.status, version: order.version, offeredDeliveryDates: offeredDates,
            deliveryDatesNotification: order.deliveryDatesNotification, telegramDeliveryDatesNotification: order.telegramDeliveryDatesNotification };
        }
        const { rows: [updated] } = await client.query(`UPDATE belgrade_shop_orders SET delivery_dates=$2::date[],
            delivery_dates_version=version+1, delivery_selected_date=NULL, delivery_preference=NULL,
            delivery_email_availability=$3, admin_reminder_due_at=NULL,
            version=version+1, updated_at=now() WHERE id=$1 RETURNING version`,
        [id, offeredDates, emailScheduling ? JSON.stringify(availability) : null]);
        const notification = await enqueueDeliveryDates(client, id, config.buyerEnabled);
        await client.query('COMMIT');
        return { orderNumber: id, status: order.status, version: updated.version, offeredDeliveryDates: offeredDates,
          deliveryDatesNotification: notification?.state ?? null,
          telegramDeliveryDatesNotification: notification?.channel === 'buyer_delivery_dates' };
      }
      if (order.deliveryHouseKey) await lockAddress(client, { house: order.deliveryHouseKey });
      if (action === 'review_address') {
        if (order.fulfillment !== 'delivery' || order.hasAddressHistory) return await reject(409, 'INVALID_STATUS');
        const { addressReview, outsideDelivery } = request.body;
        if (Boolean(addressReview) === Boolean(outsideDelivery)) return await reject(400, 'ADDRESS_REVIEW_REQUIRED');
        const registered = addressReview && addressImportId
          ? await findRegisteredAddress(client, addressImportId, addressReview) : null;
        const identity = addressIdentity(registered, addressReview?.apartment);
        if (!identity && !outsideDelivery) return await reject(400, 'ADDRESS_REVIEW_REQUIRED');
        if (identity) await lockAddress(client, identity);
        const { rows: [updated] } = await client.query(`UPDATE belgrade_shop_orders
          SET delivery_house_key=$2, delivery_address_key=$3,
            delivery_rate_reason=CASE WHEN $4 THEN 'outside_reviewed' ELSE delivery_rate_reason END,
            admin_reminder_due_at=NULL, version=version+1, updated_at=now() WHERE id=$1 RETURNING version`,
        [id, identity?.house ?? null, identity?.key ?? null, Boolean(outsideDelivery)]);
        await writeDeliveryEvent(client, id, updated.version, request.user.sub, 'address_reviewed', order.deliveryFeeRsd);
        await client.query('COMMIT');
        return { orderNumber: id, status: order.status, version: updated.version };
      }
      if (action === 'waive_delivery' || action === 'restore_delivery') {
        if (order.deliveryFeeSource !== 'zone' || order.standardDeliveryFeeRsd === null ||
            !['pending_confirmation', 'confirmed'].includes(order.status)) return await reject(409, 'INVALID_STATUS');
        const fee = action === 'waive_delivery' ? 0 : order.standardDeliveryFeeRsd;
        const { rows: [updated] } = await client.query(`UPDATE belgrade_shop_orders
          SET delivery_fee_rsd=$2, delivery_rate_reason=$3, delivery_promotion_id=NULL,
            admin_reminder_due_at=NULL, version=version+1, updated_at=now() WHERE id=$1 RETURNING version`,
        [id, fee, action === 'waive_delivery' ? 'admin_waiver' : 'admin_standard']);
        await writeDeliveryEvent(client, id, updated.version, request.user.sub, 'delivery_override', fee);
        await enqueue(client, id, ['email', 'buyer_telegram']);
        await client.query('COMMIT');
        return { orderNumber: id, status: order.status, version: updated.version };
      }
      if (action === 'offer_delivery') {
        if (!manualDelivery || order.status !== 'pending_confirmation') return await reject(409, 'INVALID_STATUS');
        if (deliveryFeeRsd === undefined) return await reject(400, 'DELIVERY_FEE_REQUIRED');
        const { rows: [updated] } = await client.query(`UPDATE belgrade_shop_orders
          SET delivery_offer_rsd=$2, admin_reminder_due_at=NULL, version=version+1, updated_at=now()
          WHERE id=$1 RETURNING version`, [id, deliveryFeeRsd]);
        await client.query(`UPDATE belgrade_shop_notifications SET state='skipped'
          WHERE order_id=$1 AND event_kind='delivery_offer' AND state='pending'`, [id]);
        await client.query(`INSERT INTO belgrade_shop_order_events (order_id,order_version,actor_id,status,delivery_fee_rsd)
          VALUES ($1,$2,$3,'delivery_offer',$4)`, [id, updated.version, request.user.sub, deliveryFeeRsd]);
        await enqueue(client, id, ['email', 'buyer_telegram']);
        await client.query('COMMIT');
        return { orderNumber: id, status: order.status, version: updated.version };
      }
      if (!['pending_confirmation', 'confirmed'].includes(order.status) ||
          (action === 'complete' && order.status !== 'confirmed')) return await reject(409, 'INVALID_STATUS');
      if (['offer_schedule', 'accept_buyer_schedule'].includes(action) && order.status !== 'pending_confirmation') {
        return await reject(409, 'INVALID_STATUS');
      }
      if (agreedDelivery && (order.fulfillment !== 'delivery' || order.status !== 'pending_confirmation')) {
        return await reject(409, 'INVALID_STATUS');
      }
      if (order.deliveryDateRequired && action === 'confirm') return await reject(409, 'BUYER_SCHEDULE_CONFIRMATION_REQUIRED');
      if (order.deliveryDateRequired && ['offer_schedule', 'accept_buyer_schedule'].includes(action) &&
          (!order.offeredDeliveryDates.includes(order.deliveryDate) || !order.deliveryPreference)) {
        return await reject(409, 'DELIVERY_DATE_AND_PREFERENCE_REQUIRED');
      }
      const confirmPending = nextStatus === 'confirmed' && order.status === 'pending_confirmation';
      if ((nextStatus === 'confirmed' || action === 'complete' || action === 'offer_schedule') &&
          !await checkOrderProducts(client, id, order.fulfillment, { reserveStock: confirmPending })) {
        return await reject(409, 'PRODUCT_FULFILLMENT_UNAVAILABLE');
      }

      let fee = order.deliveryFeeRsd;
      let date = order.fulfillmentDate;
      let time = order.fulfillmentTime;
      let timeEnd = order.fulfillmentTimeEnd;
      const setsSchedule = agreedDelivery || action === 'confirm' || action === 'offer_schedule';
      let recordAgreement = setsSchedule && manualDelivery && order.status === 'pending_confirmation';
      if (action === 'accept_buyer_schedule') {
        const { rows: [proposal] } = await client.query(`SELECT buyer_date::text, buyer_time::text, buyer_time_end::text,
            delivery_fee_rsd, record_delivery_agreement FROM belgrade_shop_schedule_offers
          WHERE order_id=$1 AND order_version=$2-1 AND state='buyer_proposed'`, [id, version]);
        if (!proposal) return await reject(409, 'SCHEDULE_UNAVAILABLE');
        date = proposal.buyer_date;
        time = proposal.buyer_time;
        timeEnd = proposal.buyer_time_end;
        fee = proposal.delivery_fee_rsd;
        recordAgreement = proposal.record_delivery_agreement;
        if (order.deliveryDateRequired && date !== order.deliveryDate) return await reject(409, 'DELIVERY_DATE_CHANGED');
        if (!withinDeliveryHours(order.fulfillment, time, timeEnd)) return await reject(400, 'SCHEDULE_OUTSIDE_DELIVERY_HOURS');
        if (order.deliveryDateRequired && !withinDeliveryPreference(order.deliveryPreference, time, timeEnd)) {
          return await reject(400, 'SCHEDULE_OUTSIDE_DELIVERY_PREFERENCE');
        }
        if (!await scheduleIsUpcoming(client, date, time)) return await reject(400, 'SCHEDULE_IN_PAST');
        await client.query(`UPDATE belgrade_shop_schedule_offers SET state='buyer_accepted'
          WHERE order_id=$1 AND order_version=$2-1`, [id, version]);
      } else if (setsSchedule) {
        const fixedDate = order.deliveryDateRequired && !agreedDelivery;
        if (fixedDate && fulfillmentDate && fulfillmentDate !== order.deliveryDate) {
          return await reject(409, 'DELIVERY_DATE_CHANGED');
        }
        date = fixedDate ? order.deliveryDate : fulfillmentDate;
        if (!validDate(date) || !fulfillmentTime) return await reject(400, 'SCHEDULE_REQUIRED');
        if ((action === 'offer_schedule' && !fulfillmentTimeEnd) ||
            (fulfillmentTimeEnd && fulfillmentTimeEnd <= fulfillmentTime)) return await reject(400, 'SCHEDULE_WINDOW_REQUIRED');
        if (!withinDeliveryHours(order.fulfillment, fulfillmentTime, fulfillmentTimeEnd)) {
          return await reject(400, 'SCHEDULE_OUTSIDE_DELIVERY_HOURS');
        }
        if (fixedDate && !withinDeliveryPreference(order.deliveryPreference, fulfillmentTime, fulfillmentTimeEnd)) {
          return await reject(400, 'SCHEDULE_OUTSIDE_DELIVERY_PREFERENCE');
        }
        const manualFee = needsDeliveryFee(order) || (agreedDelivery && manualDelivery);
        if (manualFee && deliveryFeeRsd === undefined) return await reject(400, 'DELIVERY_FEE_REQUIRED');
        if (manualDelivery && action === 'confirm' && deliveryFeeRsd !== undefined) {
          return await reject(400, 'DELIVERY_OFFER_REQUIRED');
        }
        if (recordAgreement) {
          if (agreedDelivery) {
            if (deliveryAgreed !== true) return await reject(400, 'DELIVERY_AGREEMENT_REQUIRED');
            fee = deliveryFeeRsd;
          } else if (action === 'offer_schedule') {
            fee = deliveryFeeRsd ?? order.deliveryOfferRsd;
            if (fee === null) return await reject(400, 'DELIVERY_FEE_REQUIRED');
          } else {
            if (order.deliveryOfferRsd === null) return await reject(400, 'DELIVERY_OFFER_REQUIRED');
            if (deliveryAgreed !== true) return await reject(400, 'DELIVERY_AGREEMENT_REQUIRED');
            fee = order.deliveryOfferRsd;
          }
        } else fee = manualFee ? deliveryFeeRsd : order.deliveryFeeRsd ?? 0;
        time = fulfillmentTime;
        timeEnd = fulfillmentTimeEnd ?? null;
      }
      if ((agreedDelivery || action === 'offer_schedule') && !await scheduleIsUpcoming(client, date, time)) {
        return await reject(400, 'SCHEDULE_IN_PAST');
      }
      if (action === 'offer_schedule') {
        const emailScheduling = order.emailAvailability !== null;
        let additionalStarts = [];
        if (emailScheduling) {
          if (timeWindowMinutes(time, timeEnd) !== 120) return await reject(400, 'SCHEDULE_WINDOW_REQUIRED');
          if (alternativeStarts.length) {
            if (alternativeStarts.includes(time)) return await reject(400, 'SCHEDULE_DUPLICATE_WINDOW');
            if (alternativeStarts.some(start => !withinDeliveryPreference(order.deliveryPreference, start, twoHourEnd(start)))) {
              return await reject(400, 'SCHEDULE_OUTSIDE_DELIVERY_PREFERENCE');
            }
            const starts = [time, ...alternativeStarts].sort();
            if (!await scheduleIsUpcoming(client, date, starts[0])) return await reject(400, 'SCHEDULE_IN_PAST');
            // The offer stays active until the latest window starts.
            time = starts.pop();
            timeEnd = twoHourEnd(time);
            additionalStarts = starts;
          }
        } else if (alternativeStarts.length) return await reject(400, 'SCHEDULE_WINDOW_REQUIRED');
        const { rows: [updated] } = await client.query(`UPDATE belgrade_shop_orders
          SET version=version+1, updated_at=now(), admin_reminder_due_at=NULL,
            delivery_offer_rsd=CASE WHEN $2 THEN $3 ELSE delivery_offer_rsd END
          WHERE id=$1 RETURNING version`, [id, recordAgreement, fee]);
        if (recordAgreement) {
          await client.query(`UPDATE belgrade_shop_notifications SET state='skipped'
            WHERE order_id=$1 AND event_kind='delivery_offer' AND state='pending'`, [id]);
        }
        await client.query(`INSERT INTO belgrade_shop_schedule_offers
          (order_id, order_version, proposed_by, fulfillment_date, fulfillment_time, fulfillment_time_end, delivery_fee_rsd,
           record_delivery_agreement, time_only, alternative_start, alternative_starts)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::time[])`, [id, updated.version, request.user.sub, date, time, timeEnd, fee,
          recordAgreement, order.deliveryDateRequired, additionalStarts[0] ?? null, additionalStarts]);
        const channels = config.buyerEnabled && order.telegramLinked
          ? emailScheduling ? ['buyer_telegram'] : ['email', 'buyer_telegram'] : ['email'];
        if (!await enqueueScheduleOffer(client, id, channels)) {
          return await reject(409, 'SCHEDULE_NOTIFICATION_NOT_QUEUED');
        }
        await client.query('COMMIT');
        return { orderNumber: id, status: order.status, version: updated.version,
          scheduleOffer: { state: 'pending', date, start: time, end: timeEnd, alternativeStart: additionalStarts[0] ?? null,
            alternativeStarts: additionalStarts,
            notifications: Object.fromEntries(channels.map(channel => [channel, 'pending'])) } };
      }
      if (action === 'cancel') {
        await releaseStock(client, id);
        await client.query(`UPDATE belgrade_shop_notifications SET state='skipped'
          WHERE order_id=$1 AND channel='buyer_telegram' AND state='pending'`, [id]);
      }
      if (manualDelivery && (action === 'cancel' || recordAgreement)) {
        await client.query(`UPDATE belgrade_shop_notifications SET state='skipped'
          WHERE order_id=$1 AND event_kind='delivery_offer' AND state='pending'`, [id]);
      }
      if (agreedDelivery) {
        await client.query(`UPDATE belgrade_shop_notifications SET state='skipped'
          WHERE order_id=$1 AND state='pending' AND (event_kind='schedule_offer'
            OR channel IN ('buyer_delivery_dates', 'buyer_delivery_preference'))`, [id]);
      }
      const updated = await client.query(`UPDATE belgrade_shop_orders
        SET status = $2, delivery_fee_rsd = $3, fulfillment_date = $4, fulfillment_time = $5, fulfillment_time_end = $7,
          delivery_agreed_at = CASE WHEN $6 THEN now() ELSE delivery_agreed_at END,
          delivery_offer_rsd = CASE WHEN $8 THEN $3 ELSE delivery_offer_rsd END,
          admin_reminder_due_at = NULL, version = version + 1, updated_at = now() WHERE id = $1 RETURNING version`,
      [id, nextStatus, fee, date, time, recordAgreement, timeEnd, agreedDelivery && manualDelivery]);
      await client.query(`INSERT INTO belgrade_shop_order_events
        (order_id, order_version, actor_id, status, delivery_fee_rsd, fulfillment_date, fulfillment_time)
        VALUES ($1,$2,$3,$4,$5,$6,$7)`, [id, updated.rows[0].version, request.user.sub, nextStatus, fee, date, time]);
      if (action === 'accept_buyer_schedule') {
        await enqueueScheduleConfirmation(client, { id, fulfillment: order.fulfillment, telegramLinked: order.telegramLinked },
          config.buyerEnabled);
      } else {
        await enqueue(client, id, ['email', 'buyer_telegram']);
      }
      await client.query('COMMIT');
      return { orderNumber: id, status: nextStatus, version: updated.rows[0].version };
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  });
};

async function writeDeliveryEvent(client, id, version, actor, event, fee) {
  await client.query(`INSERT INTO belgrade_shop_order_events (order_id, order_version, actor_id, status, delivery_fee_rsd)
    VALUES ($1,$2,$3,$4,$5)`, [id, version, actor, event, fee]);
}
