import { randomUUID } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest';

const require = createRequire(import.meta.url);
const Fastify = require('fastify');
const { PGlite } = require('@electric-sql/pglite');
const { requireAdmin } = require('../src/middleware');
const { generateAccessToken } = require('../src/auth');
const identityDb = require('../src/db');
const { createAdminRouteGuard } = require('../src/admin-route-guard');
const { buyerLink, createDispatcher, registerTelegramWebhook } = require('../src/belgrade-notifications');
const { closeCourierTracking } = require('../src/belgrade-courier');
const registerAdmin = require('../src/routes/belgrade-shop-admin');
const registerShop = require('../src/routes/belgrade-shop');
const { contactLinks } = require('../src/belgrade-order-tracking');
const { suggestAddresses } = require('../src/belgrade-addresses');
const { applyPromotion } = require('../src/belgrade-promotion');

const pg = new PGlite();
const query = (sql, params) => pg.query(sql, params);
const db = { query, pool: { connect: async () => ({ query, release() {} }) } };
const config = { buyerEnabled: true, adminEnabled: true, adminChat: '-501',
  secret: 'local-test-webhook-secret-only-for-validation', username: 'TestKitchenBot' };
const send = vi.fn(async () => ({ message_id: 100 }));
const sendGiftTelegram = vi.fn(), sendGiftEmail = vi.fn();
const sendFeedbackTelegram = vi.fn();
const sendOrderMessage = vi.fn(async () => ({ messageId: '<test-order-message@example.com>' }));
const sendOrderVerification = vi.fn(async () => {});
const admin = { id: randomUUID(), email: 'admin@example.com', role: 'admin' };
const ordersPath = '/admin/shop/belgrade/orders';
const deliverySchedulePath = '/admin/shop/belgrade/delivery-schedule';
const webhookPath = '/shop/belgrade/telegram/webhook';
let adminHeaders, app, buyerApp, updateId = 0;

beforeAll(async () => {
  await pg.exec('CREATE ROLE smartplate');
  const dir = new URL('../migrations/', import.meta.url);
  for (const filename of readdirSync(dir).filter(name => /^\d{3}_belgrade_/.test(name)).sort()) {
    await pg.exec(readFileSync(new URL(filename, dir), 'utf8'));
  }
  vi.stubEnv('JWT_SECRET', 'isolated-courier-jwt-secret-only-for-validation');
  vi.spyOn(identityDb, 'query').mockImplementation(async (sql, [id]) => ({ rows: [
    sql.includes('is_blocked') ? { is_blocked: false } : { role: id === admin.id ? 'admin' : 'user' }
  ] }));
  adminHeaders = { authorization: 'Bearer ' + generateAccessToken(admin) };
  app = Fastify();
  app.addHook('onRoute', createAdminRouteGuard(requireAdmin));
  await app.register(registerAdmin, { database: db, telegramConfig: config, sendOrderMessage, sendFeedbackTelegram, sendGiftEmail, sendGiftTelegram });
  registerTelegramWebhook(app, { db, config, send });
  await app.ready();
  buyerApp = Fastify();
  await buyerApp.register(registerShop, { database: db, enabled: true, telegramConfig: config,
    contactLinks: contactLinks({}), sendOrderVerification });
  await buyerApp.ready();
});

beforeEach(async () => {
  sendGiftEmail.mockReset();
  sendGiftTelegram.mockReset();
  send.mockReset().mockResolvedValue({ message_id: 100 });
  sendOrderMessage.mockReset().mockResolvedValue({ messageId: '<test-order-message@example.com>' });
  sendOrderVerification.mockReset().mockResolvedValue(undefined);
  await pg.exec('TRUNCATE belgrade_personal_discounts, belgrade_shop_orders, belgrade_shop_courier_map_stops, belgrade_order_submissions CASCADE');
});

afterAll(async () => {
  await app?.close();
  await buyerApp?.close();
  await pg.close();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

async function order({ status = 'confirmed', fulfillment = 'delivery', chat = 301, locale = 'ru' } = {}) {
  const { rows } = await query(`INSERT INTO belgrade_shop_orders
    (request_id, request_hash, locale, customer_name, email, phone, fulfillment, delivery_address,
      subtotal_rsd, delivery_fee_rsd, status, telegram_chat_id)
    VALUES ($1,'fixture',$2,'Customer','buyer@example.com','000',$3,$4,400,$5,$6,$7) RETURNING *`,
  [randomUUID(), locale, fulfillment, fulfillment === 'delivery' ? 'Delivery address' : null,
    fulfillment === 'delivery' ? 200 : 0, status, chat]);
  return rows[0];
}

function issue(id, { replace = false, headers = adminHeaders } = {}) {
  return app.inject({ method: 'POST', url: ordersPath + '/' + id + '/courier-invite', headers, payload: { replace } });
}

const stockProduct = 'red-lentil-falafel';
async function pickupRequest(quantity = 1, email = 'buyer@example.com') {
  const { rows: [{ unit_price_rsd: price }] } = await query('SELECT unit_price_rsd FROM belgrade_shop_products WHERE id=$1', [stockProduct]);
  return { requestId: randomUUID(), locale: 'en', items: [{ id: stockProduct, quantity }], expectedSubtotalRsd: price * quantity,
    name: 'Buyer', phone: '+381637654321', email, fulfillment: 'pickup', contactConsent: true };
}

function submitOrder(payload, remoteAddress = '192.0.2.1') {
  return buyerApp.inject({ method: 'POST', url: '/shop/belgrade/orders', payload, remoteAddress });
}

it('reminds only the admin after fifteen minutes and repeats every five minutes until the linked order is acknowledged', async () => {
  const payload = await pickupRequest();
  const sendTelegram = vi.fn(async () => {});
  const dispatch = createDispatcher({ database: db, channels: ['admin_telegram'], sendTelegram, adminChat: config.adminChat });
  await pg.exec('SET ROLE smartplate');
  try {
    expect((await submitOrder(payload)).statusCode).toBe(201);
    const { rows: [saved] } = await query(`SELECT id, public_code, version,
      admin_reminder_due_at - created_at = interval '15 minutes' AS due_in_fifteen
      FROM belgrade_shop_orders WHERE request_id=$1`, [payload.requestId]);
    expect(saved.due_in_fifteen).toBe(true);
    await dispatch();
    expect(sendTelegram).toHaveBeenCalledTimes(1);
    expect(sendTelegram.mock.calls[0][1]).toContain('Новый заказ №' + saved.public_code);

    const makeDue = () => query('UPDATE belgrade_shop_orders SET admin_reminder_due_at=now() WHERE id=$1', [saved.id]);
    const reminder = () => query(`SELECT status, version, admin_reminder_due_at,
      extract(epoch FROM admin_reminder_due_at - now()) AS seconds_left FROM belgrade_shop_orders WHERE id=$1`, [saved.id]);
    const viewed = await app.inject({ method: 'GET', url: ordersPath + '?order=' + saved.id, headers: adminHeaders });
    expect(viewed.statusCode).toBe(200);
    await makeDue();
    await Promise.all([dispatch(), dispatch()]);
    expect(sendTelegram).toHaveBeenCalledTimes(2);
    expect(sendTelegram).toHaveBeenLastCalledWith(config.adminChat, expect.stringContaining(saved.public_code), {
      inline_keyboard: [[{ text: 'Открыть заказ', url: 'https://plate.voronova.online/admin.html?tab=belgrade-orders&order=' + saved.id }]]
    });
    const secondsLeft = Number((await reminder()).rows[0].seconds_left);
    expect(secondsLeft).toBeGreaterThan(295);
    expect(secondsLeft).toBeLessThanOrEqual(300);
    await dispatch();
    expect(sendTelegram).toHaveBeenCalledTimes(2);

    await makeDue();
    await dispatch();
    expect(sendTelegram).toHaveBeenCalledTimes(3);

    const acknowledge = headers => app.inject({ method: 'POST', url: ordersPath + '/' + saved.id + '/acknowledge', headers });
    expect((await acknowledge({})).statusCode).toBe(401);
    const buyerToken = generateAccessToken({ id: randomUUID(), email: 'buyer@example.com', role: 'user' });
    expect((await acknowledge({ authorization: 'Bearer ' + buyerToken })).statusCode).toBe(403);
    expect((await reminder()).rows[0].admin_reminder_due_at).toBeInstanceOf(Date);
    expect((await acknowledge(adminHeaders)).statusCode).toBe(204);
    expect((await acknowledge(adminHeaders)).statusCode).toBe(204);
    expect((await reminder()).rows[0]).toMatchObject({ status: 'pending_confirmation', version: saved.version, admin_reminder_due_at: null });
    await dispatch();
    expect(sendTelegram).toHaveBeenCalledTimes(3);
  } finally {
    await pg.exec('RESET ROLE');
  }
});

it('reserves current stock once on confirmation and keeps the rest made to order', async () => {
  const stock = async () => (await query('SELECT stock_packs FROM belgrade_shop_products WHERE id=$1', [stockProduct])).rows[0].stock_packs;
  const setStock = count => query('UPDATE belgrade_shop_products SET stock_packs=$2 WHERE id=$1', [stockProduct, count]);
  const before = await stock();
  await pg.exec('SET ROLE smartplate');
  try {
    await setStock(2);
    const first = await pickupRequest(3);
    const second = await pickupRequest(2);
    const change = (saved, action, details = {}) => app.inject({ method: 'PUT', url: ordersPath + '/' + saved.id,
      headers: adminHeaders, payload: { version: saved.version, action, ...details } });
    const savedOrder = async payload => (await query(`SELECT o.id, o.version, l.reserved_packs
      FROM belgrade_shop_orders o JOIN belgrade_shop_order_lines l ON l.order_id=o.id WHERE o.request_id=$1`, [payload.requestId])).rows[0];
    const schedule = { fulfillmentDate: '2099-06-15', fulfillmentTime: '12:00' };

    expect((await submitOrder(first)).statusCode).toBe(201);
    expect((await submitOrder(second)).statusCode).toBe(201);
    expect((await savedOrder(first)).reserved_packs).toBe(0);
    expect(await stock()).toBe(2);
    expect((await change(await savedOrder(first), 'confirm')).statusCode).toBe(400);
    expect(await stock()).toBe(2);

    const pending = await savedOrder(first);
    expect((await change(pending, 'confirm', schedule)).statusCode).toBe(200);
    expect((await change(pending, 'confirm', schedule)).statusCode).toBe(409);
    expect((await savedOrder(first)).reserved_packs).toBe(2);
    expect(await stock()).toBe(0);
    expect((await change(await savedOrder(second), 'confirm', schedule)).statusCode).toBe(200);
    expect((await savedOrder(second)).reserved_packs).toBe(0);
    expect((await change(await savedOrder(first), 'cancel')).statusCode).toBe(200);
    expect(await stock()).toBe(2);
  } finally {
    await pg.exec('RESET ROLE');
    await setStock(before);
  }
});

it('reserves only when a buyer accepts an offered time on the private order page', async () => {
  const { rows: [{ stock_packs: before }] } = await query('SELECT stock_packs FROM belgrade_shop_products WHERE id=$1', [stockProduct]);
  try {
    await query('UPDATE belgrade_shop_products SET stock_packs=1 WHERE id=$1', [stockProduct]);
    const payload = await pickupRequest();
    expect((await submitOrder(payload)).statusCode).toBe(201);
    const { rows: [saved] } = await query('SELECT id, version, tracking_token FROM belgrade_shop_orders WHERE request_id=$1', [payload.requestId]);
    const offered = await app.inject({ method: 'PUT', url: ordersPath + '/' + saved.id, headers: adminHeaders,
      payload: { action: 'offer_schedule', version: saved.version, fulfillmentDate: '2099-06-15',
        fulfillmentTime: '12:00', fulfillmentTimeEnd: '14:00' } });
    expect(offered.statusCode).toBe(200);
    const { rows: [pending] } = await query('SELECT admin_reminder_due_at FROM belgrade_shop_orders WHERE id=$1', [saved.id]);
    expect(pending.admin_reminder_due_at).toBeNull();
    const stock = async () => (await query('SELECT stock_packs FROM belgrade_shop_products WHERE id=$1', [stockProduct])).rows[0].stock_packs;
    expect(await stock()).toBe(1);
    const accept = () => buyerApp.inject({ method: 'POST', url: '/shop/belgrade/order-status/schedule',
      payload: { token: saved.tracking_token, version: offered.json().version, accept: true } });
    expect((await accept()).json()).toMatchObject({ outcome: 'accepted' });
    expect((await accept()).json()).toMatchObject({ outcome: 'accepted' });
    expect(await stock()).toBe(0);
  } finally {
    await query('UPDATE belgrade_shop_products SET stock_packs=$2 WHERE id=$1', [stockProduct, before]);
  }
});

it('verifies bursts before creating an order or notification and makes retries safe', async () => {
  await pg.exec('SET ROLE smartplate');
  try {
    const first = await pickupRequest();
    expect((await submitOrder(first)).statusCode).toBe(201);
    expect((await submitOrder(first)).statusCode).toBe(200);
    expect((await submitOrder(await pickupRequest())).statusCode).toBe(201);
    expect(sendOrderVerification).not.toHaveBeenCalled();

    const challenge = await pickupRequest(1, 'another@example.com');
    expect((await submitOrder(challenge)).json()).toEqual({ error: 'ORDER_VERIFICATION_REQUIRED' });
    expect((await submitOrder(challenge)).statusCode).toBe(403);
    expect(sendOrderVerification).toHaveBeenCalledTimes(1);
    const [[recipient, { code }]] = sendOrderVerification.mock.calls;
    expect(recipient).toBe(challenge.email);
    expect(code).toMatch(/^\d{6}$/);
    expect((await query('SELECT count(*)::integer AS count FROM belgrade_shop_orders')).rows[0].count).toBe(2);
    expect((await query('SELECT count(*)::integer AS count FROM belgrade_shop_notifications')).rows[0].count).toBe(4);

    expect((await submitOrder({ ...challenge, verificationCode: code === '000000' ? '111111' : '000000' })).json())
      .toEqual({ error: 'ORDER_VERIFICATION_INVALID' });
    expect((await submitOrder({ ...challenge, email: 'changed@example.com', verificationCode: code })).statusCode).toBe(409);
    expect((await submitOrder({ ...challenge, requestId: randomUUID(), verificationCode: code })).json())
      .toEqual({ error: 'ORDER_VERIFICATION_EXPIRED' });
    expect((await submitOrder({ ...challenge, verificationCode: code })).statusCode).toBe(201);
    expect((await submitOrder(challenge)).statusCode).toBe(200);

    const blocked = await submitOrder(await pickupRequest(1, challenge.email.toUpperCase()));
    expect(blocked.statusCode).toBe(429);
    expect(blocked.headers['retry-after']).toBe('600');
    expect(sendOrderVerification).toHaveBeenCalledTimes(1);
  } finally {
    await pg.exec('RESET ROLE');
  }
});

it('requires verification during a burst across different IPs and records failed email delivery', async () => {
  for (let index = 1; index <= 8; index++) {
    expect((await submitOrder(await pickupRequest(), `192.0.2.${index}`)).statusCode).toBe(201);
  }
  const pending = await pickupRequest(1, 'pending@example.com');
  sendOrderVerification.mockRejectedValueOnce(new Error('SMTP test failure'));
  expect((await submitOrder(pending, '192.0.2.9')).json()).toEqual({ error: 'ORDER_VERIFICATION_UNAVAILABLE' });
  expect((await submitOrder(pending, '192.0.2.9')).json()).toEqual({ error: 'ORDER_VERIFICATION_UNAVAILABLE' });
  expect(sendOrderVerification).toHaveBeenCalledTimes(1);
  expect((await query('SELECT count(*)::integer AS count FROM belgrade_shop_orders')).rows[0].count).toBe(8);
});

it('shows dispatch in the admin and private receipt without queuing a notification', async () => {
  const delivery = await order();
  const pickup = await order({ fulfillment: 'pickup' });
  const pending = await order({ status: 'pending_confirmation' });
  const change = (row, action, version = row.version, headers = adminHeaders) => app.inject({ method: 'PUT',
    url: ordersPath + '/' + row.id, headers, payload: { action, version } });
  const receipt = () => buyerApp.inject({ method: 'POST', url: '/shop/belgrade/order-status',
    payload: { token: delivery.tracking_token } });
  expect((await receipt()).json()).toMatchObject({ status: 'confirmed', inDelivery: false });
  expect((await change(delivery, 'dispatch_delivery', delivery.version, {})).statusCode).toBe(401);
  expect((await change(pickup, 'dispatch_delivery')).statusCode).toBe(409);
  expect((await change(pending, 'dispatch_delivery')).statusCode).toBe(409);

  const dispatched = await change(delivery, 'dispatch_delivery');
  expect(dispatched.statusCode).toBe(200);
  const { version, deliveryDispatchedAt } = dispatched.json();
  expect(version).toBe(delivery.version + 1);
  expect(deliveryDispatchedAt).toEqual(expect.any(String));
  const list = await app.inject({ method: 'GET', url: ordersPath + '?order=' + delivery.id, headers: adminHeaders });
  expect(list.json().orders[0]).toMatchObject({ status: 'confirmed', deliveryDispatchedAt });
  expect((await receipt()).json()).toMatchObject({ status: 'confirmed', inDelivery: true });
  expect((await change(delivery, 'dispatch_delivery', version)).json()).toMatchObject({ version, deliveryDispatchedAt });
  expect((await change(delivery, 'undo_dispatch')).json()).toEqual({ error: 'ORDER_CHANGED' });
  expect((await change(delivery, 'undo_dispatch', version)).json()).toMatchObject({ deliveryDispatchedAt: null });
  expect((await receipt()).json()).toMatchObject({ status: 'confirmed', inDelivery: false });
  const { rows } = await query('SELECT 1 FROM belgrade_shop_notifications WHERE order_id = $1', [delivery.id]);
  expect(rows).toEqual([]);
  expect(send).not.toHaveBeenCalled();
  expect(sendOrderMessage).not.toHaveBeenCalled();
});

it('lists only agreed deliveries by Belgrade date and time, with historical days available to admins', async () => {
  const { rows: [{ today }] } = await query("SELECT (now() AT TIME ZONE 'Europe/Belgrade')::date::text AS today");
  const past = '2000-01-01';
  const later = await order();
  const tomorrow = await order();
  const earlier = await order({ status: 'completed' });
  const cancelled = await order({ status: 'cancelled' });
  const pending = await order({ status: 'pending_confirmation' });
  const pickup = await order({ fulfillment: 'pickup' });
  const historical = await order({ status: 'completed' });
  await order(); // Old confirmed order without an agreed slot.
  await query(`UPDATE belgrade_shop_orders SET fulfillment_date=$1,
    fulfillment_time=CASE WHEN id=$2 THEN time '12:00' ELSE time '09:00' END
    WHERE id=ANY($3::bigint[])`, [today, later.id, [later.id, earlier.id, cancelled.id, pending.id, pickup.id]]);
  await query('UPDATE belgrade_shop_orders SET fulfillment_date=$2, fulfillment_time=$3 WHERE id=$1',
    [tomorrow.id, '2099-06-15', '08:00']);
  await query('UPDATE belgrade_shop_orders SET fulfillment_date=$2, fulfillment_time=$3 WHERE id=$1',
    [historical.id, past, '10:00']);
  const fullAddress = 'Vračar, Krunska 51, кв. 7, подъезд B, этаж 3, домофон 7';
  await query(`UPDATE belgrade_shop_orders SET fulfillment_time_end='13:30', contact_channel='telegram',
    contact_handle='@customer', delivery_address=$2 WHERE id=$1`, [later.id, fullAddress]);
  await query(`INSERT INTO belgrade_shop_order_lines (order_id, product_id, quantity, unit_price_rsd, reserved_packs, product_names)
    VALUES ($1, 'red-lentil-falafel', 2, 200, 0, '{"ru":"Фалафель"}')`, [later.id]);

  const list = (date, headers = adminHeaders) => app.inject({ method: 'GET', headers,
    url: deliverySchedulePath + (date ? '?date=' + date : '') });
  expect((await list(null, {})).statusCode).toBe(401);
  const buyerToken = generateAccessToken({ id: randomUUID(), email: later.email, role: 'user' });
  expect((await list(null, { authorization: 'Bearer ' + buyerToken })).statusCode).toBe(403);
  expect((await list('2099-02-31')).statusCode).toBe(400);

  const response = await list();
  expect(response.statusCode).toBe(200);
  expect(response.headers['cache-control']).toBe('private, no-store');
  const { orders } = response.json();
  expect(orders.map(row => row.orderNumber)).toEqual([earlier.id, later.id, tomorrow.id].map(String));
  expect(orders[1]).toMatchObject({ fulfillmentDate: today, fulfillmentTime: '12:00', fulfillmentTimeEnd: '13:30',
    customerName: later.customer_name, address: fullAddress, contactChannel: 'telegram', contactHandle: '@customer',
    phone: later.phone, email: later.email, deliveryFeeRsd: 200, subtotalRsd: 400,
    items: [{ productId: 'red-lentil-falafel', productNames: { ru: 'Фалафель' }, quantity: 2 }] });
  expect(orders[1]).not.toHaveProperty('trackingToken');
  expect((await list(today)).json().orders.map(row => row.orderNumber)).toEqual([earlier.id, later.id].map(String));
  expect((await list(past)).json().orders).toMatchObject([{ orderNumber: String(historical.id), status: 'completed' }]);
});

it('lets only an admin send a message to the email stored on the order', async () => {
  const saved = await order({ status: 'pending_confirmation', locale: 'en' });
  const url = ordersPath + '/' + saved.id + '/email';
  const payload = { text: '  Your order\nThanks!  ', email: 'different@example.com' };
  const submit = headers => app.inject({ method: 'POST', url, headers, payload });
  expect((await submit({})).statusCode).toBe(401);
  const buyerToken = generateAccessToken({ id: randomUUID(), email: saved.email, role: 'user' });
  expect((await submit({ authorization: 'Bearer ' + buyerToken })).statusCode).toBe(403);
  expect(sendOrderMessage).not.toHaveBeenCalled();

  const result = await submit(adminHeaders);
  expect(result.statusCode).toBe(200);
  expect(result.json()).toEqual({ email: saved.email });
  expect(sendOrderMessage).toHaveBeenCalledExactlyOnceWith(saved.email, {
    reference: saved.public_code, locale: 'en', text: 'Your order\nThanks!'
  });
  const { rows: [current] } = await query('SELECT status, version, admin_reminder_due_at FROM belgrade_shop_orders WHERE id = $1', [saved.id]);
  expect(current).toEqual({ status: saved.status, version: saved.version, admin_reminder_due_at: null });
});

it('rejects empty messages and ambiguous addresses and reports SMTP failures', async () => {
  const saved = await order({ status: 'pending_confirmation' });
  const submit = (text, id = saved.id) => app.inject({ method: 'POST', url: ordersPath + '/' + id + '/email',
    headers: adminHeaders, payload: { text } });
  expect((await submit('  \n ')).statusCode).toBe(400);
  expect((await submit('Hello', '999999999999999999')).statusCode).toBe(404);
  await query('UPDATE belgrade_shop_orders SET email = $1 WHERE id = $2', ['buyer@example.com,other@example.com', saved.id]);
  expect((await submit('Hello')).json()).toEqual({ error: 'INVALID_ORDER_EMAIL' });
  expect(sendOrderMessage).not.toHaveBeenCalled();

  await query('UPDATE belgrade_shop_orders SET email = $1 WHERE id = $2', [saved.email, saved.id]);
  sendOrderMessage.mockRejectedValueOnce(new Error('SMTP failure'));
  const response = await submit('Hello');
  expect(response.statusCode).toBe(502);
  expect(response.json()).toEqual({ error: 'ORDER_EMAIL_SEND_FAILED' });
  const { rows: [current] } = await query('SELECT admin_reminder_due_at FROM belgrade_shop_orders WHERE id = $1', [saved.id]);
  expect(current.admin_reminder_due_at).toEqual(saved.admin_reminder_due_at);
});

it('reminds admins seven days after handover and only clears a reminder after manual email succeeds', async () => {
  const pickup = await order({ status: 'completed', fulfillment: 'pickup', locale: 'en' });
  const recent = await order({ status: 'completed', fulfillment: 'pickup' });
  const delivery = await order({ status: 'completed' });
  const pending = await order({ status: 'pending_confirmation' });
  await query(`INSERT INTO belgrade_shop_order_events (order_id, order_version, actor_id, status, created_at)
    VALUES ($1,1,$4,'completed',now()-interval '168 hours'), ($2,1,$4,'completed',now()-interval '167 hours'),
      ($3,1,$4,'completed',now()-interval '1 hour')`, [pickup.id, recent.id, delivery.id, admin.id]);
  await query(`INSERT INTO belgrade_shop_couriers (order_id, invite_digest, invite_expires_at, handover_reported_at)
    VALUES ($1,'used-invite',now()-interval '8 days',now()-interval '8 days')`, [delivery.id]);

  const get = url => app.inject({ url, headers: adminHeaders });
  const due = async () => (await get(ordersPath + '?feedbackDue=true')).json().orders.map(order => order.orderNumber);
  expect((await get(ordersPath + '/attention')).json()).toEqual({ pending: 1, feedback: 2 });
  expect(await due()).toEqual([delivery.id, pickup.id].map(String));
  expect(sendOrderMessage).not.toHaveBeenCalled();

  const submit = (id, headers = adminHeaders, subject = '  What did you think?  ') => app.inject({
    method: 'POST', url: ordersPath + '/' + id + '/feedback-email', headers,
    payload: { subject, text: '  Edited draft\nThank you!  ', email: 'different@example.com' }
  });
  expect((await submit(pickup.id, {})).statusCode).toBe(401);
  expect((await submit(pickup.id, adminHeaders, 'Wrong\nSubject')).statusCode).toBe(400);
  for (const id of [recent.id, pending.id]) {
    expect((await submit(id)).json()).toEqual({ error: 'FEEDBACK_EMAIL_NOT_DUE' });
  }
  expect(sendOrderMessage).not.toHaveBeenCalled();

  sendOrderMessage.mockRejectedValueOnce(new Error('SMTP failure'));
  expect((await submit(pickup.id)).statusCode).toBe(502);
  expect(await due()).toContain(String(pickup.id));
  const result = await submit(pickup.id);
  expect(result.statusCode).toBe(200);
  expect(result.json()).toMatchObject({ email: pickup.email, feedbackEmailSentAt: expect.any(String) });
  expect(sendOrderMessage).toHaveBeenLastCalledWith(pickup.email, {
    reference: pickup.public_code, locale: 'en', subject: 'What did you think?', text: 'Edited draft\nThank you!'
  });
  expect(await due()).toEqual([String(delivery.id)]);
  expect((await get(ordersPath + '/attention')).json()).toEqual({ pending: 1, feedback: 1 });
  expect((await get(ordersPath + '?order=' + pickup.id)).json().orders[0]).toMatchObject({
    feedbackEmailDue: false, feedbackEmailSentAt: result.json().feedbackEmailSentAt, version: pickup.version
  });
  expect((await submit(pickup.id)).json()).toEqual({ error: 'FEEDBACK_EMAIL_ALREADY_SENT' });
  expect(sendOrderMessage).toHaveBeenCalledTimes(2);
});

it('closes a feedback reminder exactly once by Telegram or by hand', async () => {
  const submit = (id, channel, payload = {}) => app.inject({ method: 'POST', headers: adminHeaders,
    url: ordersPath + '/' + id + '/feedback-' + channel, payload });
  for (const chat of [null, 301]) {
    const { id } = await order({ status: 'completed', chat });
    await query(`INSERT INTO belgrade_shop_order_events (order_id, order_version, actor_id, status, created_at)
      VALUES ($1,1,$2,'completed',now()-interval '8 days')`, [id, admin.id]);
    const telegram = () => submit(id, 'telegram', { text: ' Feedback? ', chat_id: 999 });
    if (!chat) {
      expect((await telegram()).statusCode).toBe(409);
      expect((await submit(id, 'manual')).json().feedbackOtherChannel).toBe('manual');
      expect(sendFeedbackTelegram).not.toHaveBeenCalled();
    } else {
      sendFeedbackTelegram.mockRejectedValueOnce(new Error('blocked'));
      expect((await telegram()).statusCode).toBe(502);
      expect((await telegram()).json().feedbackOtherChannel).toBe('telegram');
      expect(sendFeedbackTelegram).toHaveBeenLastCalledWith(config.token, 301, 'Feedback?', expect.any(Object));
    }
    expect((await submit(id, 'email', { subject: 'Test', text: 'test' })).statusCode).toBe(409);
    expect((await submit(id, 'manual')).statusCode).toBe(409);
  }
  expect(sendOrderMessage).not.toHaveBeenCalled();
  expect((await app.inject({ url: ordersPath + '/attention', headers: adminHeaders })).json().feedback).toBe(0);
});

const discounts = '/admin/shop/belgrade/discounts';
const issueGift = async (fields = {}, headers = adminHeaders) => app.inject({ method: 'POST', url: discounts, headers,
  payload: { name: 'Buyer', email: 'Buyer@example.com', phone: '+381 63 7654321', message: 'Спасибо!', kind: 'percent',
    amount: 10, expires: '2099-01-01', maxUses: 1, ...fields } });
const previewGift = async payload => (await buyerApp.inject({ method: 'POST',
  url: '/shop/belgrade/discount-preview', payload })).json().gift;
const listGifts = async () => (await app.inject({ url: discounts, headers: adminHeaders })).json().discounts;

const previewPhrase = async (phrase, subtotalRsd) => (await buyerApp.inject({ method: 'POST',
  url: '/shop/belgrade/discount-preview', payload: { phrase, subtotalRsd } })).json().promo;

for (const fulfillment of ['pickup', 'delivery']) for (const quantity of [1, 4]) {
  it('applies Threads once for ' + fulfillment + ' x' + quantity, async () => {
    const phrase = quantity === 1 ? 'Привет, мы из Тредс!' : ' ПРИВЕТ,   мы из   ТреДс ';
    const subtotal = quantity * 350;
    const label = 'Скидка из Threads −10%';
    expect(await previewPhrase('Привет, мы из Тред!', subtotal)).toBeNull();
    expect(await previewPhrase(phrase, subtotal)).toEqual({ label, saving: quantity * 35, percent: 10 });
    const payload = { ...await pickupRequest(), fulfillment, address: 'Test street 1',
      expectedSubtotalRsd: subtotal, items: [{ id: 'red-lentil-cutlets', quantity }],
      promo: { phrase, percent: 10, expectedRsd: quantity * 35 } };
    const result = await submitOrder(payload);
    expect(result.statusCode, result.body).toBe(201);
    const receipt = result.json();
    expect(receipt).toMatchObject({ subtotalRsd: quantity * 315, goodsDiscountRsd: quantity * 35, promoLabel: label });
    expect((await submitOrder(payload)).json()).toEqual(receipt);
    const tracked = await buyerApp.inject({ method: 'POST', url: '/shop/belgrade/order-status',
      payload: { token: receipt.trackingPath.split('#')[1] } });
    expect(tracked.json()).toMatchObject({ subtotalRsd: quantity * 315, promoLabel: label, totalRsd: receipt.totalRsd });
    const orders = (await app.inject({ url: ordersPath, headers: adminHeaders })).json().orders;
    expect(orders[0]).toMatchObject({ subtotalRsd: quantity * 315, promoLabel: label, goodsDiscountRsd: quantity * 35 });
    delete payload.promo;
    payload.requestId = randomUUID();
    expect((await submitOrder(payload)).json().subtotalRsd).toBe(quantity === 4 ? 1330 : 350);
  });
}

it('quotes and saves the same goods discount without discounting delivery', async () => {
  const zoned = Fastify();
  await zoned.register(registerShop, { database: db, enabled: true, telegramConfig: config, zonedDelivery: true });
  const zoneId = randomUUID();
  try {
    await query("INSERT INTO belgrade_delivery_zones(id,name,state,fee_rsd,rules) VALUES ($1,'Test','active',300,$2)",
      [zoneId, JSON.stringify([{ street: 'Test street', area: 'Test area' }])]);
    const deliveryAddress = { area: 'Test area', street: 'Test street', house: '1' };
    const promo = { phrase: 'Привет, мы из Тредс!', expectedRsd: 140, percent: 10 };
    const quote = (await zoned.inject({ method: 'POST', url: '/shop/belgrade/delivery-quote',
      payload: { ...deliveryAddress, subtotalRsd: 1400, packs: 4, promo } })).json();
    expect(quote).toMatchObject({ deliveryFeeRsd: 300, goodsDiscountRsd: 140, totalRsd: 1560 });
    const saved = await zoned.inject({ method: 'POST', url: '/shop/belgrade/orders', payload: {
      ...await pickupRequest(), fulfillment: 'delivery', deliveryAddress, deliveryQuoteKey: quote.key,
      items: [{ id: 'red-lentil-cutlets', quantity: 4 }], expectedSubtotalRsd: 1400, promo } });
    expect(saved.json()).toMatchObject({ deliveryFeeRsd: 300, subtotalRsd: 1260, totalRsd: 1560 });
  } finally {
    await zoned.close();
    await query('UPDATE belgrade_shop_orders SET delivery_zone_id=NULL WHERE delivery_zone_id=$1', [zoneId]);
    await query('DELETE FROM belgrade_delivery_zones WHERE id=$1', [zoneId]);
  }
});

it('allows only admins to manage phrases and rejects stale or forged discounts', async () => {
  const phrase = 'Тест!';
  const save = (enabled, headers = adminHeaders) => app.inject({ method: 'POST', url: discounts + '/phrases',
    headers, payload: { label: 'Тест', phrase, percent: 15, enabled } });
  expect((await save(true, {})).statusCode).toBe(401);
  expect((await save(true)).statusCode).toBe(200);
  expect(await previewPhrase('тест', 350)).toMatchObject({ saving: 53 });
  const payload = await pickupRequest();
  payload.promo = { phrase, percent: 15, expectedRsd: 1 };
  expect((await submitOrder(payload)).statusCode).toBe(409);
  await save(false);
  expect(await previewPhrase(phrase, 350)).toBeNull();
  payload.promo.expectedRsd = Math.round(payload.expectedSubtotalRsd * 0.15);
  expect((await submitOrder(payload)).statusCode).toBe(409);
});

it('stacks personal and volume discounts, rejects changed contacts, and spends once on commit', async () => {
  expect((await issueGift({}, {})).statusCode).toBe(401);
  expect((await issueGift({ expires: '2021-01-01' })).statusCode).toBe(400);
  const { id, code } = (await issueGift()).json();
  expect(await previewGift({ code })).toMatchObject({ id, amount: 10, remaining: 1 });
  expect(await previewGift({ code })).toMatchObject({ remaining: 1 });
  const payload = await pickupRequest(4);
  const personal = Math.round(payload.expectedSubtotalRsd / 10);
  payload.gift = { id, code, expectedRsd: personal };
  expect((await submitOrder({ ...payload, phone: '12345678' })).statusCode).toBe(409);
  expect((await submitOrder({ ...payload, gift: { id, code, expectedRsd: 1 } })).statusCode).toBe(409);
  expect((await listGifts())[0].uses).toBe(0);
  const result = await submitOrder(payload);
  expect(result.statusCode).toBe(201);
  const total = payload.expectedSubtotalRsd - personal - Math.round(payload.expectedSubtotalRsd / 20);
  expect(result.json()).toMatchObject({ totalRsd: total, personalDiscountRsd: personal });
  expect((await submitOrder(payload)).json().totalRsd).toBe(total);
  expect(await previewGift({ code })).toBeNull();
  expect((await submitOrder({ ...payload, requestId: randomUUID() })).statusCode).toBe(409);
  expect((await listGifts())[0]).toMatchObject({ uses: 1, status: 'used' });
});

it('finds a promised fixed amount on return and requires confirmation of the email', async () => {
  const { id } = (await issueGift({ kind: 'rsd', amount: 100, maxUses: 2 })).json();
  const payload = await pickupRequest();
  expect(await previewGift({ email: payload.email, phone: '111111111' })).toBeNull();
  expect(await previewGift({ email: payload.email, phone: payload.phone })).toEqual({ id, kind: 'rsd', amount: 100 });
  payload.gift = { id, expectedRsd: 100 };
  expect((await submitOrder(payload)).json().error).toBe('ORDER_VERIFICATION_REQUIRED');
  expect((await listGifts())[0].uses).toBe(0);
  payload.verificationCode = sendOrderVerification.mock.calls[0][1].code;
  expect((await submitOrder(payload)).json().totalRsd).toBe(payload.expectedSubtotalRsd-100);
  expect((await listGifts())[0]).toMatchObject({ uses: 1, status: 'active' });
});

it('delivers a gift to the source order only on explicit admin action and retries failures', async () => {
  const buyer = await order();
  await query('UPDATE belgrade_shop_orders SET phone=$2 WHERE id=$1', [buyer.id, '+381637654321']);
  const { id, code } = (await issueGift({ order: String(buyer.id) })).json();
  const deliver = channel => app.inject({ method: 'POST', url: discounts + '/' + id + '/send',
    headers: adminHeaders, payload: { channel } });
  expect(sendGiftEmail).not.toHaveBeenCalled();
  expect(sendGiftTelegram).not.toHaveBeenCalled();
  sendGiftEmail.mockRejectedValueOnce(Error('offline'));
  expect((await deliver('email')).statusCode).toBe(502);
  expect((await deliver('email')).statusCode).toBe(200);
  expect((await deliver('email')).statusCode).toBe(409);
  expect((await deliver('telegram')).statusCode).toBe(200);
  expect(sendGiftEmail).toHaveBeenLastCalledWith(buyer.email, expect.objectContaining({ code }));
  expect(sendGiftTelegram).toHaveBeenCalledWith(config.token, 301, expect.stringContaining(code), expect.any(Object),
    expect.stringContaining('/belgrade/yulia-writing.gif'));
  expect((await listGifts())[0].telegramSent).toBeTruthy();
});

it('deletes the selected order and its dependents only after an authorized, current request', async () => {
  const guest = await order();
  const other = await order();
  const product = 'cutlets-chickpea-mushroom-dill';
  const stock = async () => (await query('SELECT stock_packs FROM belgrade_shop_products WHERE id=$1', [product])).rows[0].stock_packs;
  const before = await stock();
  const url = ordersPath + '/' + guest.id;
  const remove = (headers = adminHeaders, version = guest.version) => app.inject({
    method: 'DELETE', url, headers, payload: { version }
  });
  await query(`INSERT INTO belgrade_shop_order_lines (order_id, product_id, quantity, unit_price_rsd, reserved_packs)
    VALUES ($1, $3, 3, 390, 2), ($2, $3, 1, 390, 1)`, [guest.id, other.id, product]);
  await query(`INSERT INTO belgrade_shop_order_events (order_id, order_version, actor_id, status)
    VALUES ($1, $2, $3, 'confirmed')`, [guest.id, guest.version, admin.id]);
  await query(`INSERT INTO belgrade_shop_notifications (order_id, order_version, channel, order_status)
    VALUES ($1, $2, 'admin_telegram', 'confirmed')`, [guest.id, guest.version]);
  await query(`INSERT INTO belgrade_shop_schedule_offers
    (order_id, order_version, proposed_by, fulfillment_date, fulfillment_time, fulfillment_time_end,
      delivery_fee_rsd, record_delivery_agreement)
    VALUES ($1, $2, $3, current_date, '11:00', '12:00', 200, false)`, [guest.id, guest.version, admin.id]);
  await query(`INSERT INTO belgrade_shop_couriers
    (order_id, invite_digest, invite_expires_at, tracking_expires_at, buyer_chat_id, buyer_message_id)
    VALUES ($1, 'fixture', now(), now() + interval '5 minutes', 301, 100)`, [guest.id]);

  await pg.exec('SET ROLE smartplate');
  try {
    expect((await remove({})).statusCode).toBe(401);
    const buyerToken = generateAccessToken({ id: randomUUID(), email: guest.email, role: 'user' });
    expect((await remove({ authorization: 'Bearer ' + buyerToken })).statusCode).toBe(403);
    expect((await app.inject({ method: 'DELETE', url, headers: adminHeaders })).statusCode).toBe(400);
    const stale = await remove(adminHeaders, guest.version + 1);
    expect(stale.statusCode).toBe(409);
    expect(stale.json()).toEqual({ error: 'ORDER_CHANGED' });
    expect(await stock()).toBe(before);

    const removed = await remove();
    expect(removed.statusCode).toBe(200);
    expect(removed.json()).toEqual({ deleted: true });
    expect((await remove()).statusCode).toBe(404);
    expect(await stock()).toBe(before + 2);
    for (const table of ['order_lines', 'order_events', 'notifications', 'schedule_offers', 'couriers']) {
      expect((await query(`SELECT 1 FROM belgrade_shop_${table} WHERE order_id=$1`, [guest.id])).rows).toEqual([]);
    }
    const mapStops = await query('SELECT chat_id::text, message_id::text FROM belgrade_shop_courier_map_stops');
    expect(mapStops.rows).toEqual([{ chat_id: '301', message_id: '100' }]);
    const list = await app.inject({ url: ordersPath, headers: adminHeaders });
    expect(list.json().orders).toMatchObject([{ orderNumber: String(other.id), items: [{ productId: product }] }]);
    const receipt = await buyerApp.inject({ method: 'POST', url: '/shop/belgrade/order-status',
      payload: { token: guest.tracking_token } });
    expect(receipt.statusCode).toBe(404);
  } finally {
    await pg.exec('RESET ROLE');
    await query('UPDATE belgrade_shop_products SET stock_packs=$2 WHERE id=$1', [product, before]);
  }
});

it.each([
  ['pending_confirmation', false, 2],
  ['confirmed', true, 0],
  ['completed', false, 0],
  ['cancelled', false, 0]
])('deletes a %s order with handover=%s and restores %i packs', async (status, handedOver, restored) => {
  const guest = await order({ status });
  const product = 'cutlets-chickpea-mushroom-dill';
  const stock = async () => (await query('SELECT stock_packs FROM belgrade_shop_products WHERE id=$1', [product])).rows[0].stock_packs;
  const before = await stock();
  await query(`INSERT INTO belgrade_shop_order_lines (order_id, product_id, quantity, unit_price_rsd, reserved_packs)
    VALUES ($1, $2, 3, 390, 2)`, [guest.id, product]);
  if (handedOver) {
    await query(`INSERT INTO belgrade_shop_couriers (order_id, invite_digest, invite_expires_at, handover_reported_at)
      VALUES ($1, 'fixture', now(), now())`, [guest.id]);
  }
  try {
    const result = await app.inject({ method: 'DELETE', url: ordersPath + '/' + guest.id,
      headers: adminHeaders, payload: { version: guest.version } });
    expect(result.statusCode).toBe(200);
    expect(await stock()).toBe(before + restored);
  } finally {
    await query('UPDATE belgrade_shop_products SET stock_packs=$2 WHERE id=$1', [product, before]);
  }
});

it.each(['whatsapp', 'viber', 'telegram'])('accepts a %s handle with a local phone and keeps the handle private', async contactChannel => {
  const { rows: [product] } = await query('SELECT id, unit_price_rsd FROM belgrade_shop_products WHERE id=$1',
    ['cutlets-chickpea-mushroom-dill']);
  const catalog = await buyerApp.inject({ method: 'GET', url: '/shop/belgrade/catalog' });
  expect(catalog.json().contactChannels).toContain(contactChannel);
  const payload = { requestId: randomUUID(), locale: 'ru', name: 'Customer', email: 'buyer@example.com',
    phone: '0600000000', fulfillment: 'pickup', contactConsent: true, contactChannel, contactHandle: '  @guest_order  ',
    expectedSubtotalRsd: product.unit_price_rsd, items: [{ id: product.id, quantity: 1 }] };
  const submit = () => buyerApp.inject({ method: 'POST', url: '/shop/belgrade/orders', payload });
  if (contactChannel !== 'telegram') {
    const phoneOnly = await buyerApp.inject({ method: 'POST', url: '/shop/belgrade/orders', payload: { ...payload, contactHandle: ' ' } });
    expect(phoneOnly.json().error).toBe('INVALID_ORDER');
  }
  const created = await submit();
  expect(created.statusCode).toBe(201);
  expect(created.json()).not.toHaveProperty('contactHandle');
  const { orderNumber, trackingPath, telegramLink } = created.json();
  expect(orderNumber).toMatch(/^BG-[0-9A-F]{6}$/);
  expect(telegramLink).toMatch(/^https:\/\/t\.me\/TestKitchenBot\?start=/);
  const token = trackingPath.split('#')[1];
  expect(token).not.toBe(payload.requestId);
  expect((await submit()).json()).toMatchObject({ orderNumber, trackingPath, telegramLink, contactChannel });
  const viewed = await buyerApp.inject({ method: 'POST', url: '/shop/belgrade/order-status', payload: { token } });
  expect(viewed.json()).not.toHaveProperty('contactHandle');
  expect(viewed.json()).toMatchObject({ orderNumber, contacts: { whatsapp: 'https://wa.me/381631666403', viber: 'https://viber.me/381631666403' } });
  expect(viewed.json().items).toEqual([{ unitPriceRsd: 390, name: 'Нутовые котлеты с грибами', quantity: 1,
    photo: '/images/recipes/cutlets-chickpea-mushroom-dill/cutlets-chickpea-mushroom-dill-cover.webp' }]);
  const listed = await app.inject({ method: 'GET', url: ordersPath, headers: adminHeaders });
  expect(listed.json().orders[0]).toMatchObject({
    publicCode: orderNumber, contactChannel, contactHandle: '@guest_order', trackingUrl: 'https://plate.voronova.online' + trackingPath
  });
  const sendEmail = vi.fn();
  await createDispatcher({ database: db, channels: ['email'], sendEmail, config })();
  expect(sendEmail).toHaveBeenCalledTimes(1);
  expect(sendEmail.mock.calls[0][7]).toBe(contactChannel === 'telegram' ? telegramLink : undefined);
});

it('returns saved checkout amounts and allows changing the view language without changing the order', async () => {
  const payload = await pickupRequest(4);
  const result = await submitOrder(payload);
  expect(result.statusCode).toBe(201);
  const token = result.json().trackingPath.split('#')[1];
  const status = locale => buyerApp.inject({ method: 'POST', url: '/shop/belgrade/order-status', payload: { token, locale } });
  const discount = Math.round(payload.expectedSubtotalRsd * 0.05);
  const ru = await status('ru');
  expect(ru.json()).toMatchObject({
    locale: 'en', goodsDiscountRsd: discount, subtotalRsd: payload.expectedSubtotalRsd - discount,
    items: [{ name: 'Фалафель из красной чечевицы', unitPriceRsd: payload.expectedSubtotalRsd / 4, quantity: 4 }]
  });
  expect((await status()).json().items[0].name).toBe('Red lentil falafel');
  expect((await status('invalid')).statusCode).toBe(400);
});

it('shows saved items for an older order, including unpublished products, in the order language', async () => {
  const guest = await order({ status: 'completed', chat: null, locale: 'sr-Latn' });
  const other = await order();
  await query(`INSERT INTO belgrade_shop_order_lines (order_id, product_id, quantity, unit_price_rsd, reserved_packs, product_names)
    VALUES ($1, 'cutlets-chicken-red-lentils', 2, 590, 0, '{"sr-Latn":"Pileće pljeskavice sa sočivom"}'),
      ($1, 'red-lentil-falafel', 5, 490, 0, NULL), ($2, 'red-lentil-cutlets', 1, 350, 0, NULL)`, [guest.id, other.id]);
  const view = token => buyerApp.inject({ method: 'POST', url: '/shop/belgrade/order-status', payload: { token } });
  const receipt = await view(guest.tracking_token);
  expect(receipt.statusCode).toBe(200);
  expect(receipt.headers['cache-control']).toBe('private, no-store');
  expect(receipt.json().items).toEqual([
    { name: 'Pileće pljeskavice sa sočivom', quantity: 2, unitPriceRsd: 590,
      photo: '/images/recipes/cutlets-chicken-red-lentils/cutlets-chicken-red-lentils-cover.webp' },
    { name: 'Falafel od crvenog sočiva', quantity: 5, unitPriceRsd: 490,
      photo: '/images/recipes/red-lentil-falafel/red-lentil-falafel-cover.webp' }
  ]);
  const missing = await view(randomUUID());
  expect(missing.statusCode).toBe(404);
  expect(missing.json()).toEqual({ error: 'ORDER_NOT_FOUND' });
});

it('includes all four products in admin and buyer notifications even without saved names', async () => {
  const guest = await order({ status: 'pending_confirmation', locale: 'en' });
  await query(`INSERT INTO belgrade_shop_order_lines (order_id, product_id, quantity, unit_price_rsd, reserved_packs, product_names)
    VALUES ($1, 'cutlets-chicken-red-lentils', 1, 590, 0, '{"ru":"Куриные котлеты (название при заказе)"}'),
      ($1, 'cutlets-chickpea-mushroom-dill', 2, 390, 0, NULL),
      ($1, 'cutlets-green-lentils-rice', 3, 350, 0, NULL),
      ($1, 'red-lentil-cutlets', 4, 350, 0, NULL)`, [guest.id]);
  const channels = ['admin_telegram', 'buyer_telegram', 'email'];
  await query(`INSERT INTO belgrade_shop_notifications (order_id, order_version, channel, order_status)
    SELECT $1, $2, channel, 'pending_confirmation' FROM unnest($3::text[]) AS channel`, [guest.id, guest.version, channels]);
  const sendTelegram = vi.fn();
  const sendEmail = vi.fn();
  await createDispatcher({ database: db, channels, sendTelegram, sendEmail, adminChat: config.adminChat })();

  const messageTo = chatId => sendTelegram.mock.calls.find(([id]) => id === chatId)?.[1].split('\n');
  expect(messageTo(config.adminChat)).toEqual(expect.arrayContaining([
    'Куриные котлеты (название при заказе) × 1', 'Нутовые котлеты с грибами × 2',
    'Котлеты из зелёной чечевицы с рисом × 3', 'Котлеты из красной чечевицы × 4'
  ]));
  const products = ['Chicken Patties with Red Lentils × 1', 'Chickpea and mushroom patties × 2',
    'Green lentil and rice patties × 3', 'Red lentil patties × 4'];
  expect(messageTo('301')).toEqual(expect.arrayContaining(products));
  expect(sendEmail.mock.calls[0]?.[2]).toEqual(expect.arrayContaining(products));
});

it.each(['pending_confirmation', 'confirmed'])('lets a buyer cancel a %s order once and tells the kitchen', async status => {
  const guest = await order({ status });
  const product = 'cutlets-chickpea-mushroom-dill';
  const stock = async id => (await query('SELECT stock_packs FROM belgrade_shop_products WHERE id=$1', [id])).rows[0].stock_packs;
  const before = await stock(product);
  const unreserved = await stock('red-lentil-cutlets');
  const reason = status === 'confirmed' ? 'Планы изменились' : undefined;
  await query(`INSERT INTO belgrade_shop_order_lines (order_id, product_id, quantity, unit_price_rsd, reserved_packs)
    VALUES ($1, $2, 3, 390, 2), ($1, 'red-lentil-cutlets', 1, 350, 0)`, [guest.id, product]);
  await query(`INSERT INTO belgrade_shop_notifications (order_id, order_version, channel, order_status)
    VALUES ($1, $2, 'admin_telegram', $3)`, [guest.id, guest.version, status]);
  const post = (suffix, payload = {}) => buyerApp.inject({ method: 'POST', url: '/shop/belgrade/order-status' + suffix,
    payload: { token: guest.tracking_token, ...payload } });
  try {
    expect((await post('')).json().canCancel).toBe(true);
    const cancelled = await post('/cancel', reason ? { reason: ' ' + reason + ' ' } : {});
    expect(cancelled.headers['cache-control']).toBe('private, no-store');
    expect(cancelled.json()).toEqual({ status: 'cancelled' });
    expect((await post('/cancel', { reason: 'Повтор запроса' })).json()).toEqual({ status: 'cancelled' });
    expect(await stock(product)).toBe(before + 2);
    expect(await stock('red-lentil-cutlets')).toBe(unreserved);
    const receipt = (await post('')).json();
    expect(receipt).toMatchObject({ status: 'cancelled', canCancel: false });
    expect(receipt).not.toHaveProperty('buyerCancellation');
    const admin = await app.inject({ url: ordersPath + '?order=' + guest.id, headers: adminHeaders });
    expect(admin.json().orders[0]).toMatchObject({ status: 'cancelled', buyerCancellation: { reason: reason ?? null } });
    const sent = vi.fn();
    await createDispatcher({ database: db, channels: ['admin_telegram'], sendTelegram: sent, adminChat: config.adminChat })();
    expect(sent).toHaveBeenCalledExactlyOnceWith(config.adminChat, 'Покупатель отменил заказ №' + guest.public_code +
      '\nhttps://plate.voronova.online/admin.html?tab=belgrade-orders&order=' + guest.id);
  } finally {
    await query('UPDATE belgrade_shop_products SET stock_packs=$2 WHERE id=$1', [product, before]);
  }
});

it('rejects cancellation with an unknown token or after courier handover', async () => {
  const guest = await order();
  await query(`INSERT INTO belgrade_shop_couriers (order_id, invite_digest, invite_expires_at, handover_reported_at)
    VALUES ($1, 'fixture', now(), now())`, [guest.id]);
  const post = (suffix, token) => buyerApp.inject({ method: 'POST', url: '/shop/belgrade/order-status' + suffix,
    payload: { token } });
  expect((await post('/cancel', randomUUID())).statusCode).toBe(404);
  expect((await post('', guest.tracking_token)).json().canCancel).toBe(false);
  const cancelled = await post('/cancel', guest.tracking_token);
  expect(cancelled.statusCode).toBe(409);
  expect(cancelled.json()).toEqual({ error: 'CANCELLATION_UNAVAILABLE' });
});

it('returns street suggestions for a single letter in the chosen district', async () => {
  const importId = 'a'.repeat(64);
  await query(`INSERT INTO belgrade_address_imports(id,streets_sha256,houses_sha256,source_srid) VALUES ($1,$1,$1,25834)`, [importId]);
  await query(`INSERT INTO belgrade_addresses
    (import_id,address_id,street_id,settlement_id,district,street,house,district_key,street_key,house_key,easting,northing)
    VALUES ($1,'1','1','1','Vračar','Krunska','12','vracar','krunska','12',1,1),
           ($1,'2','2','2','Zemun','Karađorđeva','3','zemun','karadjordjeva','3',1,1)`, [importId]);
  expect(await suggestAddresses(db, importId, { field: 'street', area: 'Vračar', query: 'K' }))
    .toEqual([{ value: 'Krunska' }]);
  expect(await suggestAddresses(db, importId, { field: 'street', area: 'Vračar', query: '' })).toEqual([]);
});

it('corrects only the third zone repeat rate for the December offer and leaves standard fees intact', async () => {
  const sql = readFileSync(new URL('../ops/belgrade-free-delivery-dec2026.sql', import.meta.url), 'utf8')
    .replace('now()', "TIMESTAMPTZ '2026-12-16 12:00:00+01'")
    .replace('BEGIN;', '').replace('COMMIT;', '');
  await query('BEGIN');
  try {
    await query("UPDATE belgrade_delivery_zones SET state='active'");
    await query('UPDATE belgrade_delivery_promotion SET enabled=true');
    await pg.exec(sql);
    await pg.exec(sql);
    const { rows: [promotion] } = await query('SELECT rates, version FROM belgrade_delivery_promotion');
    expect(promotion.version).toBe(2);
    expect(Object.values(promotion.rates)).toEqual(Array(3).fill({ first: 0, repeat: 0 }));
    const { rows } = await query('SELECT fee_rsd FROM belgrade_delivery_zones ORDER BY display_order');
    expect(rows.map(row => row.fee_rsd)).toEqual([300, 450, 600]);
  } finally {
    await query('ROLLBACK');
  }
});

it('advertises all orders only for a citywide promotion and observes Belgrade midnight and extensions', async () => {
  let now = new Date('2026-12-31T22:59:59Z');
  const shop = Fastify();
  await shop.register(registerShop, { database: db, enabled: true, telegramConfig: config,
    zonedDelivery: true, addressImportId: 'a'.repeat(64), now: () => now });
  const catalog = async () => {
    const response = await shop.inject({ url: '/shop/belgrade/catalog' });
    expect(response.statusCode).toBe(200);
    return response.json();
  };
  await query('BEGIN');
  try {
    await query("UPDATE belgrade_delivery_zones SET state='active'");
    await query(`UPDATE belgrade_delivery_promotion SET enabled=true, starts_on='2026-12-01', ends_on='2026-12-31',
      rates=(SELECT jsonb_object_agg(id, jsonb_build_object('first',0,'repeat',300)) FROM belgrade_delivery_zones)`);
    expect(await catalog()).toMatchObject({ freeDeliveryPromotionThrough: '2026-12-31', freeDeliveryAllOrders: false });
    await query(`UPDATE belgrade_delivery_promotion SET rates=(
      SELECT jsonb_object_agg(id, jsonb_build_object('first',0,'repeat',0)) FROM belgrade_delivery_zones)`);
    expect(await catalog()).toMatchObject({ freeDeliveryPromotionThrough: '2026-12-31', freeDeliveryAllOrders: true });
    now = new Date('2026-12-31T23:00:00Z');
    const expired = await catalog();
    expect(expired).not.toHaveProperty('freeDeliveryPromotionThrough');
    expect(expired).not.toHaveProperty('freeDeliveryAllOrders');
    await query("UPDATE belgrade_delivery_promotion SET ends_on='2027-01-15'");
    expect(await catalog()).toMatchObject({ freeDeliveryPromotionThrough: '2027-01-15', freeDeliveryAllOrders: true });
  } finally {
    await query('ROLLBACK');
    await shop.close();
  }
});

it('quotes zero for a known free zone without requiring first or repeat order history', async () => {
  const date = '2026-12-05';
  const promotion = { id: randomUUID(), enabled: true, startsOn: '2026-11-29', endsOn: '2026-12-31',
    rates: { free: { first: 0, repeat: 0 }, firstOnly: { first: 0, repeat: 300 } } };
  const quote = { kind: 'quoted', zoneId: 'free', deliveryFeeRsd: 400, standardDeliveryFeeRsd: 400 };
  expect(await applyPromotion(db, quote, null, promotion, date)).toMatchObject({
    kind: 'quoted', deliveryFeeRsd: 0, freeDeliveryThrough: promotion.endsOn,
    visit: null, rateReason: 'promotion_all', promotionId: promotion.id
  });
  expect(await applyPromotion(db, { ...quote, zoneId: 'firstOnly' }, null, promotion, date))
    .toMatchObject({ kind: 'manual', reason: 'promotion_address_review' });
  expect(await applyPromotion(db, { kind: 'manual', reason: 'unmatched' }, null, promotion, date))
    .toMatchObject({ kind: 'manual', reason: 'unmatched' });
  expect(await applyPromotion(db, quote, null, promotion, '2027-01-01')).toMatchObject({ kind: 'quoted', deliveryFeeRsd: 400 });
});

it('completes an agreed free delivery before its address is linked to the registry', async () => {
  const guest = await order();
  await query(`UPDATE belgrade_shop_orders SET delivery_fee_source='manual', delivery_fee_rsd=0,
    delivery_agreed_at=now(), fulfillment_date='2026-12-06', fulfillment_time='14:00', fulfillment_time_end='16:00'
    WHERE id=$1`, [guest.id]);
  const { rows: [promotion] } = await query('SELECT enabled FROM belgrade_delivery_promotion');
  await query('UPDATE belgrade_delivery_promotion SET enabled=true');
  try {
    const response = await app.inject({ method: 'PUT', url: ordersPath + '/' + guest.id,
      headers: adminHeaders, payload: { action: 'complete', version: guest.version } });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ status: 'completed', version: guest.version + 1 });

    const saved = await app.inject({ url: ordersPath + '?order=' + guest.id, headers: adminHeaders });
    expect(saved.json().orders[0]).toMatchObject({ status: 'completed', deliveryFeeRsd: 0,
      fulfillmentDate: '2026-12-06', fulfillmentTime: '14:00', fulfillmentTimeEnd: '16:00',
      address: guest.delivery_address, hasAddressHistory: false });
    const review = await app.inject({ url: '/admin/shop/belgrade/delivery/promotion-history', headers: adminHeaders });
    expect(review.json().orders).toContainEqual({ orderNumber: String(guest.id), publicCode: guest.public_code });
  } finally {
    await query('UPDATE belgrade_delivery_promotion SET enabled=$1', [promotion.enabled]);
  }
});

it('emails date choices and confirms one two-hour option for a free delivery without Telegram', async () => {
  const guest = await order({ status: 'pending_confirmation', chat: null });
  await query(`UPDATE belgrade_shop_orders SET delivery_email_availability='{}', delivery_fee_rsd=0 WHERE id=$1`, [guest.id]);
  const put = (action, version, payload) => app.inject({ method: 'PUT', url: ordersPath + '/' + guest.id,
    headers: adminHeaders, payload: { action, version, ...payload } });
  const buyerPost = (path, payload = {}) => buyerApp.inject({ method: 'POST', url: '/shop/belgrade/order-status' + path,
    payload: { token: guest.tracking_token, ...payload } });
  const listed = await app.inject({ method: 'GET', url: ordersPath + '?order=' + guest.id, headers: adminHeaders });
  const { today, dates } = listed.json().orders[0].deliveryDateOptions;
  const date = dates.find(day => day !== today);
  expect((await buyerPost('')).json()).toMatchObject({ emailAvailability: {}, canChooseDeliveryPreference: false });
  const proposedDates = await put('offer_dates', guest.version, { availability: { [date]: ['second'] } });
  expect(proposedDates.statusCode).toBe(200);
  const { version } = proposedDates.json();
  const sendEmail = vi.fn();
  const dispatch = createDispatcher({ database: db, channels: ['email'], sendEmail, sendTelegram: send });
  await dispatch();
  expect(sendEmail.mock.calls[0]?.[6]).toMatchObject({ heading: 'Выберите дату доставки', options: [expect.stringContaining('15:00–22:00')] });
  expect((await buyerPost('')).json()).toMatchObject({ emailAvailability: { [date]: ['second'] } });
  expect((await buyerPost('/delivery-preference', { date, offerVersion: version, preference: 'first' })).statusCode).toBe(409);
  expect((await buyerPost('/delivery-preference', { date, offerVersion: version, preference: 'second' })).statusCode).toBe(200);
  expect((await put('offer_schedule', version + 1, { fulfillmentTime: '16:00', fulfillmentTimeEnd: '17:00' })).statusCode).toBe(400);
  const proposedTimes = await put('offer_schedule', version + 1,
    { fulfillmentTime: '16:00', fulfillmentTimeEnd: '18:00', alternativeStart: '19:00' });
  expect(proposedTimes.statusCode).toBe(200);
  await query('UPDATE belgrade_shop_schedule_offers SET alternative_starts=NULL WHERE order_id=$1', [guest.id]);
  await dispatch();
  expect(sendEmail.mock.calls[1]?.[6]).toMatchObject({ options: [expect.any(String), '16:00–18:00', '19:00–21:00'] });
  const offerVersion = proposedTimes.json().version;
  expect((await buyerPost('/schedule', { version: offerVersion, accept: true, selectedStart: '17:00' })).statusCode).toBe(400);
  expect((await buyerPost('/schedule', { version: offerVersion, accept: true, selectedStart: '16:00' })).json()).toEqual({ outcome: 'accepted' });
  expect((await buyerPost('')).json()).toMatchObject({ status: 'confirmed', fulfillmentTime: '16:00',
    fulfillmentTimeEnd: '18:00', deliveryFeeRsd: 0, deliveryAddress: 'Delivery address' });
  await dispatch();
  expect(sendEmail).toHaveBeenCalledTimes(3);
  expect(sendEmail.mock.calls[2][2]).toEqual(expect.arrayContaining([
    'Адрес доставки · Delivery address',
    expect.arrayContaining([{ label: 'Доставка', value: '0 RSD' }])
  ]));
});

it('offers the delivery fee and interval together when the address requires a manual quote', async () => {
  const guest = await order({ status: 'pending_confirmation' });
  await query(`UPDATE belgrade_shop_orders SET delivery_fee_source='manual', delivery_fee_rsd=NULL WHERE id=$1`, [guest.id]);
  const put = (action, version, payload) => app.inject({ method: 'PUT', url: ordersPath + '/' + guest.id,
    headers: adminHeaders, payload: { action, version, ...payload } });
  const dates = (await put('offer_dates', guest.version, { includeToday: false })).json();
  const date = dates.offeredDeliveryDates[0];
  const buyerPost = (suffix, payload) => buyerApp.inject({ method: 'POST', url: '/shop/belgrade/order-status' + suffix,
    payload: { token: guest.tracking_token, ...payload } });
  expect((await buyerPost('/delivery-date', { date, offerVersion: dates.version })).statusCode).toBe(200);
  expect((await buyerPost('/delivery-preference', { date, preference: 'second' })).statusCode).toBe(200);
  const version = dates.version + 2;
  const interval = { fulfillmentTime: '16:00', fulfillmentTimeEnd: '18:00' };
  expect((await put('offer_schedule', version, interval)).json().error).toBe('DELIVERY_FEE_REQUIRED');
  const offer = (await put('offer_schedule', version, { ...interval, deliveryFeeRsd: 380 })).json();
  const plan = async () => (await app.inject({ method: 'GET', url: deliverySchedulePath + '?date=' + date,
    headers: adminHeaders })).json().orders;
  expect(await plan()).toEqual([]);
  expect((await buyerPost('', {})).json()).toMatchObject({ status: 'pending_confirmation', totalRsd: 780,
    scheduleOffer: { date, start: '16:00', end: '18:00', recordDeliveryAgreement: true, deliveryFeeRsd: 380 } });
  const sendTelegram = vi.fn();
  await createDispatcher({ database: db, channels: ['buyer_telegram'], sendTelegram })();
  expect(sendTelegram).toHaveBeenCalledWith('301', expect.stringContaining('Доставка стоит 380 RSD'), expect.any(Object));
  expect((await buyerPost('/schedule', { version: offer.version, accept: true })).json().outcome).toBe('accepted');
  expect((await query(`SELECT status, delivery_fee_rsd, delivery_agreed_at FROM belgrade_shop_orders WHERE id=$1`, [guest.id])).rows[0])
    .toMatchObject({ status: 'confirmed', delivery_fee_rsd: 380, delivery_agreed_at: expect.any(Date) });
  expect(await plan()).toMatchObject([{ orderNumber: String(guest.id), fulfillmentDate: date,
    fulfillmentTime: '16:00', fulfillmentTimeEnd: '18:00', deliveryFeeRsd: 380 }]);
});

it.each(['zone', 'manual'])('confirms a %s delivery agreed outside the order page', async feeSource => {
  const guest = await order({ status: 'pending_confirmation' });
  const manual = feeSource === 'manual';
  await query(`UPDATE belgrade_shop_orders SET contact_channel='telegram', delivery_fee_source=$2,
    delivery_fee_rsd=$3 WHERE id=$1`, [guest.id, feeSource, manual ? null : 200]);
  const put = (action, version, payload) => app.inject({ method: 'PUT', url: ordersPath + '/' + guest.id,
    headers: adminHeaders, payload: { action, version, ...payload } });
  const buyerPost = (suffix, payload) => buyerApp.inject({ method: 'POST', url: '/shop/belgrade/order-status' + suffix,
    payload: { token: guest.tracking_token, ...payload } });
  const dates = (await put('offer_dates', guest.version, { includeToday: false })).json();
  const date = dates.offeredDeliveryDates[0];
  await buyerPost('/delivery-date', { date, offerVersion: dates.version });
  await buyerPost('/delivery-preference', { date, preference: 'first' });
  const offered = (await put('offer_schedule', dates.version + 2, { fulfillmentTime: '11:00', fulfillmentTimeEnd: '12:00',
    ...(manual && { deliveryFeeRsd: 200 }) })).json();
  expect(offered.scheduleOffer.state).toBe('pending');

  const confirm = (extra, version = offered.version) => put('confirm_agreed_delivery', version, {
    fulfillmentDate: '2099-06-15', fulfillmentTime: '17:30', ...(manual && { deliveryFeeRsd: 350 }), ...extra
  });
  expect((await confirm({}, offered.version - 1)).json().error).toBe('ORDER_CHANGED');
  expect((await confirm({ fulfillmentDate: '2000-01-01', ...(manual && { deliveryAgreed: true }) })).json().error).toBe('SCHEDULE_IN_PAST');
  expect((await confirm({ fulfillmentTime: '07:00' })).json().error).toBe('SCHEDULE_OUTSIDE_DELIVERY_HOURS');
  if (manual) expect((await confirm({})).json().error).toBe('DELIVERY_AGREEMENT_REQUIRED');
  const saved = await confirm({ ...(manual && { deliveryAgreed: true }), ...(!manual && { fulfillmentTimeEnd: '18:30' }) });
  expect(saved.json()).toMatchObject({ status: 'confirmed', version: offered.version + 1 });
  const fee = manual ? 350 : 200;
  expect((await buyerPost('', {})).json()).toMatchObject({ status: 'confirmed', fulfillmentDate: '2099-06-15',
    fulfillmentTime: '17:30', fulfillmentTimeEnd: manual ? null : '18:30', scheduleOffer: null, deliveryFeeRsd: fee });
  expect((await buyerPost('/schedule', { version: offered.version, accept: true })).statusCode).toBe(409);
  const { rows: [stored] } = await query(`SELECT delivery_offer_rsd, delivery_agreed_at FROM belgrade_shop_orders WHERE id=$1`, [guest.id]);
  expect(stored).toEqual(manual ? { delivery_offer_rsd: fee, delivery_agreed_at: expect.any(Date) }
    : { delivery_offer_rsd: null, delivery_agreed_at: null });
  const { rows: notices } = await query(`SELECT order_version, state, event_kind FROM belgrade_shop_notifications
    WHERE order_id=$1 AND channel='email' ORDER BY order_version`, [guest.id]);
  expect(notices).toEqual([{ order_version: offered.version, state: 'skipped', event_kind: 'schedule_offer' },
    { order_version: offered.version + 1, state: 'pending', event_kind: 'status' }]);
});

it('includes the saved delivery address before confirmation and in order history', async () => {
  const view = token => buyerApp.inject({ method: 'POST', url: '/shop/belgrade/order-status', payload: { token } });
  for (const status of ['pending_confirmation', 'confirmed', 'completed', 'cancelled']) {
    const guest = await order({ status, chat: null });
    const receipt = await view(guest.tracking_token);
    expect(receipt.statusCode).toBe(200);
    expect(receipt.headers['cache-control']).toBe('private, no-store');
    expect(receipt.json()).toMatchObject({ status, deliveryAddress: guest.delivery_address });
  }
});

it('lets a guest view and confirm a proposed time without linking a Telegram account', async () => {
  const guest = await order({ status: 'pending_confirmation', fulfillment: 'pickup', chat: null });
  const view = token => buyerApp.inject({ method: 'POST', url: '/shop/belgrade/order-status', payload: { token } });
  const respond = (version, accept) => buyerApp.inject({ method: 'POST', url: '/shop/belgrade/order-status/schedule',
    payload: { token: guest.tracking_token, version, accept } });
  const propose = version => app.inject({ method: 'PUT', url: ordersPath + '/' + guest.id,
    headers: adminHeaders, payload: { action: 'offer_schedule', version,
      fulfillmentDate: '2099-06-15', fulfillmentTime: '12:00', fulfillmentTimeEnd: '14:00' } });

  const receipt = await view(guest.tracking_token);
  expect(receipt.statusCode).toBe(200);
  expect(receipt.headers['cache-control']).toBe('private, no-store');
  expect(receipt.json()).toMatchObject({ orderNumber: guest.public_code, totalRsd: 400, scheduleOffer: null });
  for (const key of ['name', 'email', 'phone', 'address', 'deliveryAddress', 'trackingToken', 'requestId']) {
    expect(receipt.json()).not.toHaveProperty(key);
  }
  expect((await view(randomUUID())).statusCode).toBe(404);

  const first = await propose(1);
  expect(first.statusCode).toBe(200);
  const version = first.json().version;
  expect((await view(guest.tracking_token)).json().scheduleOffer).toMatchObject({ version, start: '12:00', end: '14:00' });
  const sendEmail = vi.fn();
  const dispatch = createDispatcher({ database: db, channels: ['email'], sendEmail, sendTelegram: send });
  await dispatch();
  expect(sendEmail.mock.calls[0]?.[5]).toMatch(new RegExp('/belgrade/order.html#' + guest.tracking_token + '$'));
  expect(sendEmail.mock.calls[0][6]).toEqual({
    question: 'Подходит ли вам это время получения?', time: '15 июня 2099 г. · 12:00–14:00 (по Белграду)'
  });
  expect(sendEmail.mock.calls[0][2].join('\n')).not.toContain('Сараевская');
  sendEmail.mockClear();

  expect((await respond(version, false)).json()).toEqual({ outcome: 'declined' });
  expect((await view(guest.tracking_token)).json()).toMatchObject({ waitingForNewTime: true, scheduleOffer: null });
  expect((await respond(version, true)).statusCode).toBe(409);
  const second = await propose(version + 1);
  expect(second.statusCode).toBe(200);
  const currentVersion = second.json().version;
  expect((await respond(currentVersion, true)).json()).toEqual({ outcome: 'accepted' });
  expect((await respond(currentVersion, true)).json()).toEqual({ outcome: 'accepted' });
  expect((await view(guest.tracking_token)).json()).toMatchObject({
    status: 'confirmed', fulfillmentDate: '2099-06-15', fulfillmentTime: '12:00', fulfillmentTimeEnd: '14:00', scheduleOffer: null
  });
  await dispatch();
  await dispatch();
  expect(sendEmail).toHaveBeenCalledExactlyOnceWith(guest.email, expect.stringContaining(guest.public_code), expect.arrayContaining([
    'Адрес самовывоза: Белград, Савски-Венац, ул. Сараевская, д. 36.',
    expect.stringContaining('напишите нам за час до приезда')
  ]), expect.any(String), 'ru', expect.any(String), null);
});

function hook(payload, secret = config.secret) {
  return app.inject({ method: 'POST', url: webhookPath, headers: { 'x-telegram-bot-api-secret-token': secret },
    payload: { update_id: ++updateId, ...payload } });
}

const chat = id => ({ type: 'private', id });
const incoming = (id, data) => ({ chat: chat(id), from: { id }, ...data });
const join = (id, link) => hook({ message: incoming(id, { text: '/start ' + new URL(link).searchParams.get('start') }) });

it.each(['bot', 'website', 'counteroffer'])('sends an agreed pickup to linked Telegram after confirmation via %s', async source => {
  const guest = await order({ status: 'pending_confirmation', fulfillment: 'pickup', chat: null, locale: 'sr-Latn' });
  expect((await join(301, buyerLink(guest, guest.request_id, config))).statusCode).toBe(200);
  const sendEmail = vi.fn(), sendTelegram = vi.fn();
  const dispatch = createDispatcher({ database: db, channels: ['email', 'buyer_telegram'], sendEmail, sendTelegram });
  await dispatch();
  sendTelegram.mockClear();
  const change = payload => app.inject({ method: 'PUT', url: ordersPath + '/' + guest.id, headers: adminHeaders, payload });
  const date = '2099-06-15';
  const offer = await change({ action: 'offer_schedule', version: guest.version,
    fulfillmentDate: date, fulfillmentTime: '12:00', fulfillmentTimeEnd: '14:00' });
  expect(offer.statusCode).toBe(200);
  const { version } = offer.json();
  const respond = payload => buyerApp.inject({ method: 'POST', url: '/shop/belgrade/order-status/schedule',
    payload: { token: guest.tracking_token, version, ...payload } });
  await dispatch();
  expect(sendTelegram.mock.calls[0][1]).not.toContain('Sarajevska');
  expect(sendEmail.mock.calls[0][2].join('\n')).not.toContain('Sarajevska');
  sendTelegram.mockClear();
  sendEmail.mockClear();

  if (source === 'bot') {
    const accept = () => hook({ callback_query: { id: 'pickup-confirm', from: { id: 301 },
      message: { chat: chat(301), message_id: 50 }, data: `bgtime:yes:${guest.id}:${version}` } });
    expect((await accept()).statusCode).toBe(200);
    expect((await accept()).statusCode).toBe(200);
  } else if (source === 'website') {
    expect((await respond({ accept: true })).json()).toEqual({ outcome: 'accepted' });
  } else {
    expect((await respond({ accept: false, counter: { date, start: '15:00' } })).json()).toEqual({ outcome: 'buyer_proposed' });
    expect((await change({ action: 'accept_buyer_schedule', version: version + 1 })).json().status).toBe('confirmed');
  }

  await dispatch();
  await dispatch();
  expect(sendTelegram).toHaveBeenCalledExactlyOnceWith('301',
    expect.stringContaining('Adresa za preuzimanje: Beograd, Savski venac, Sarajevska 36.'),
    { inline_keyboard: [[{ text: 'Pišite nam', url: 'https://t.me/VoronovaKitchen_Belgrade' }]] });
  expect(sendTelegram.mock.calls[0][1]).toContain('sat vremena pre dolaska');
  expect(sendEmail).not.toHaveBeenCalled();
});

it('explains how to start, confirms linking and stopping, and directs regular messages to kitchen support', async () => {
  const guest = await order({ status: 'pending_confirmation', chat: null });
  const write = (id, text) => hook({ message: { ...incoming(id, { text, message_id: 150 }), from: { id, language_code: 'ru' } } });
  expect((await write(301, 'Здравствуйте')).json()).toMatchObject({ method: 'sendMessage',
    text: expect.stringContaining('откройте бота по ссылке из вашего заказа') });
  expect((await write(301, '/start old-link')).json().text).toContain('Эта ссылка не открыла заказ');
  const link = buyerLink(guest, guest.request_id, config);
  for (let attempt = 0; attempt < 2; attempt++) {
    const linked = (await join(301, link)).json();
    expect(linked.text).toContain('Уведомления об этом заказе подключены');
    expect(linked.reply_markup.inline_keyboard[0][0].url).toContain(guest.tracking_token);
  }
  const otherChat = (await join(302, link)).json();
  expect(JSON.stringify(otherChat)).not.toContain(guest.tracking_token);
  expect((await query(`SELECT 1 FROM belgrade_shop_notifications WHERE order_id=$1 AND channel='buyer_telegram'`, [guest.id])).rowCount).toBe(1);
  const pending = (await write(301, 'Когда ждать доставку?')).json();
  expect(pending.text).toContain('ожидает подтверждения');
  expect(pending.reply_markup.inline_keyboard[0]).toContainEqual({ text: 'Написать нам', url: 'https://t.me/VoronovaKitchen_Belgrade' });
  expect((await write(301, '/stop')).json().text).toContain('в Telegram отключены');
  expect((await write(301, 'Что с заказом?')).json().text).toContain('откройте бота по ссылке из вашего заказа');
});

it('still accepts Telegram links for orders with a longer public code', async () => {
  const guest = await order({ status: 'pending_confirmation', chat: null });
  const { rows: [olderOrder] } = await query(`UPDATE belgrade_shop_orders SET public_code=$2 WHERE id=$1 RETURNING *`,
    [guest.id, 'BG-123456ABCDEF']);
  const linked = (await join(301, buyerLink(olderOrder, olderOrder.request_id, config))).json();
  expect(linked.text).toContain('Уведомления об этом заказе подключены');
  expect(linked.reply_markup.inline_keyboard[0][0].url).toContain(olderOrder.tracking_token);
});

it('offers only the admin’s dates and asks for the delivery half after the buyer picks a date', async () => {
  const guest = await order({ status: 'pending_confirmation', chat: null });
  const put = (action, payload) => app.inject({ method: 'PUT', url: ordersPath + '/' + guest.id,
    headers: adminHeaders, payload: { action, version: guest.version, ...payload } });
  await join(301, buyerLink(guest, guest.request_id, config));
  const notify = vi.fn();
  const dispatch = createDispatcher({ database: db,
    channels: ['buyer_telegram', 'buyer_delivery_dates', 'buyer_delivery_preference', 'admin_telegram'],
    sendTelegram: notify, adminChat: config.adminChat });
  await dispatch();
  expect(notify).toHaveBeenCalledExactlyOnceWith('301', expect.stringContaining('Ваш заказ получен и ожидает подтверждения.'));
  await dispatch();
  expect(notify).toHaveBeenCalledTimes(1);
  const listed = async () => (await app.inject({ url: ordersPath + '?order=' + guest.id, headers: adminHeaders })).json().orders[0];
  const { today, dates } = (await listed()).deliveryDateOptions;
  const offered = dates.filter(date => date !== today);
  expect(offered).toHaveLength(2);
  expect((await put('offer_schedule', { fulfillmentDate: offered[0], fulfillmentTime: '15:00' })).json().error)
    .toBe('DELIVERY_DATE_AND_PREFERENCE_REQUIRED');
  const includingToday = (await put('offer_dates', { includeToday: true })).json();
  if (dates.includes(today)) {
    expect(includingToday.offeredDeliveryDates).toEqual([today, ...offered]);
    await dispatch();
    expect(notify.mock.lastCall[2].inline_keyboard[0]).toHaveLength(3);
  } else {
    expect(includingToday.error).toBe('TODAY_DELIVERY_CLOSED');
  }
  const dateOffer = (await put('offer_dates', { includeToday: false, version: includingToday.version ?? guest.version })).json();
  expect(dateOffer.offeredDeliveryDates).toEqual(offered);
  expect(dateOffer.deliveryDatesNotification).toBe('pending');
  expect((await put('offer_dates', { includeToday: false, version: dateOffer.version })).json()).toEqual(dateOffer);
  await dispatch();
  const dateButtons = offered.map(date => ({
    text: date.split('-').reverse().join('.'), callback_data: `bgdate:${guest.id}:${dateOffer.version}:${date}`
  }));
  expect(notify).toHaveBeenLastCalledWith('301', expect.stringContaining('Выберите дату доставки.'), { inline_keyboard: [dateButtons] });
  expect(await listed()).toMatchObject({ deliveryDatesNotification: 'sent', version: dateOffer.version });
  expect((await put('offer_dates', { includeToday: false, version: dateOffer.version })).json())
    .toMatchObject({ deliveryDatesNotification: 'sent', version: dateOffer.version });
  const click = (from, data, messageId = 20) => hook({ callback_query: {
    id: 'choice-click', from: { id: from, language_code: 'ru' }, message: { chat: chat(from), message_id: messageId }, data
  } });
  await click(302, dateButtons[0].callback_data);
  expect(send).not.toHaveBeenCalled();
  if (includingToday.version) {
    await click(301, `bgdate:${guest.id}:${includingToday.version}:${offered[0]}`);
    expect((await listed()).deliveryDate).toBeNull();
  }
  const date = offered[0];
  const callback = preference => `bgpref:${preference}:${guest.id}:${date}`;
  expect((await click(301, callback('first'), 21)).json()).toMatchObject({
    text: expect.stringContaining('Этот выбор больше недоступен'), show_alert: true
  });
  expect((await listed()).deliveryPreference).toBeNull();
  expect((await click(301, dateButtons[0].callback_data)).json().text).toContain(dateButtons[0].text);
  expect(send).toHaveBeenLastCalledWith('editMessageText', expect.objectContaining({
    text: expect.stringContaining('Теперь выберите первую или вторую половину дня')
  }));
  expect((await click(301, dateButtons[1].callback_data)).json()).toMatchObject({
    text: expect.stringContaining(dateButtons[0].text), show_alert: true
  });
  expect((await listed()).deliveryDate).toBe(date);
  await dispatch();
  const preferenceMarkup = notify.mock.lastCall[2];
  expect(preferenceMarkup).toEqual({
    inline_keyboard: [
      [{ text: expect.stringContaining('08:00–15:00'), callback_data: callback('first') }],
      [{ text: expect.stringContaining('15:00–22:00'), callback_data: callback('second') }]
    ]
  });
  expect((await click(301, callback('second'), 21)).json().text).toContain('Учтём ваше пожелание');
  await click(301, callback('first'), 21);
  expect(send).toHaveBeenLastCalledWith('editMessageText', expect.objectContaining({
    text: expect.stringContaining('15:00–22:00'), reply_markup: { inline_keyboard: [] }
  }));
  expect(await listed()).toMatchObject({ deliveryDate: date, deliveryPreference: 'second', canChooseDeliveryPreference: false });
  await dispatch();
  expect(notify).toHaveBeenLastCalledWith(config.adminChat, expect.stringContaining('Покупатель выбрал ' + dateButtons[0].text));
  const ready = await listed();
  expect(ready.deliveryScheduleWindow).toEqual({ start: '15:00', end: '22:00' });
  const propose = (start, end) => put('offer_schedule', { version: ready.version, fulfillmentTime: start, fulfillmentTimeEnd: end });
  expect((await propose('14:45', '15:30')).json().error).toBe('SCHEDULE_OUTSIDE_DELIVERY_PREFERENCE');
  const secondHalf = await propose('15:00', '16:15');
  expect(secondHalf.statusCode).toBe(200);
  const counter = (start, end) => buyerApp.inject({ method: 'POST', url: '/shop/belgrade/order-status/schedule',
    payload: { token: guest.tracking_token, version: secondHalf.json().version, accept: false, counter: { start, end } } });
  expect((await counter('12:00', '13:15')).json()).toEqual({ error: 'SCHEDULE_OUTSIDE_DELIVERY_PREFERENCE' });
  expect((await counter('20:45', '22:00')).json()).toEqual({ outcome: 'buyer_proposed' });
});

it('records the delivery window from the private order page and enforces delivery hours on scheduling', async () => {
  const guest = await order({ status: 'pending_confirmation', chat: null });
  const receipt = () => buyerApp.inject({ method: 'POST', url: '/shop/belgrade/order-status', payload: { token: guest.tracking_token } });
  const prefer = preference => buyerApp.inject({ method: 'POST', url: '/shop/belgrade/order-status/delivery-preference',
    payload: { token: guest.tracking_token, preference } });
  const change = (action, version, start, end) => app.inject({ method: 'PUT', url: ordersPath + '/' + guest.id,
    headers: adminHeaders, payload: { action, version, fulfillmentDate: '2099-06-15', fulfillmentTime: start, fulfillmentTimeEnd: end } });
  expect((await receipt()).json()).toMatchObject({ canChooseDeliveryPreference: true,
    deliveryHours: { start: '08:00', split: '15:00', end: '22:00' } });
  expect((await prefer('any')).json()).toEqual({ deliveryPreference: 'any' });
  expect((await prefer('second')).json()).toEqual({ deliveryPreference: 'any' });
  expect((await change('offer_schedule', guest.version, '07:59', '14:00')).json()).toEqual({ error: 'SCHEDULE_OUTSIDE_DELIVERY_HOURS' });
  expect((await change('confirm', guest.version, '12:00', '22:01')).json()).toEqual({ error: 'SCHEDULE_OUTSIDE_DELIVERY_HOURS' });
  const offered = await change('offer_schedule', guest.version, '08:00', '22:00');
  expect(offered.statusCode).toBe(200);
  const { version } = offered.json();
  const reply = counter => buyerApp.inject({ method: 'POST', url: '/shop/belgrade/order-status/schedule',
    payload: { token: guest.tracking_token, version, accept: !counter, counter } });
  expect((await reply({ date: '2099-06-15', start: '22:01' })).json()).toEqual({ error: 'SCHEDULE_OUTSIDE_DELIVERY_HOURS' });
  await query(`UPDATE belgrade_shop_schedule_offers SET fulfillment_time='07:30' WHERE order_id=$1`, [guest.id]);
  expect((await receipt()).json().scheduleOffer.canAccept).toBe(false);
  expect((await reply()).json()).toEqual({ error: 'SCHEDULE_OUTSIDE_DELIVERY_HOURS' });
  expect((await reply({ date: '2099-06-15', start: '20:30', end: '22:00' })).json()).toEqual({ outcome: 'buyer_proposed' });
  const confirmed = await app.inject({ method: 'PUT', url: ordersPath + '/' + guest.id, headers: adminHeaders,
    payload: { action: 'accept_buyer_schedule', version: version + 1 } });
  expect(confirmed.json().status).toBe('confirmed');
  expect((await receipt()).json()).toMatchObject({ fulfillmentTime: '20:30', fulfillmentTimeEnd: '22:00' });
});

it.each(['buyer', 'admin'])('sends a delivery interval and confirms the agreement through the %s', async confirmation => {
  const guest = await order({ status: 'pending_confirmation', chat: null });
  await query("UPDATE belgrade_shop_orders SET contact_channel='telegram' WHERE id=$1", [guest.id]);
  const adminPut = (action, version, payload = {}) => app.inject({ method: 'PUT', url: ordersPath + '/' + guest.id,
    headers: adminHeaders, payload: { action, version, ...payload } });
  const buyerPost = (suffix = '', payload = {}) => buyerApp.inject({ method: 'POST',
    url: '/shop/belgrade/order-status' + suffix, payload: { token: guest.tracking_token, ...payload } });
  const dateOffer = (await adminPut('offer_dates', guest.version, { includeToday: false })).json();
  const [date, otherDate] = dateOffer.offeredDeliveryDates;
  expect((await buyerPost()).json()).toMatchObject({ deliveryDates: [date, otherDate], canChooseDeliveryPreference: false });
  const chooseDate = (day, offerVersion) => buyerPost('/delivery-date', { date: day, offerVersion });
  expect((await chooseDate(date, guest.version)).statusCode).toBe(409);
  expect((await chooseDate(date, dateOffer.version)).json()).toEqual({ deliveryDate: date });
  await join(301, buyerLink(guest, guest.request_id, config));
  const selectHalf = () => buyerPost('/delivery-preference', { date, preference: 'first' });
  expect((await selectHalf()).json()).toEqual({ deliveryPreference: 'first' });
  const ready = (await app.inject({ url: ordersPath + '?order=' + guest.id, headers: adminHeaders })).json().orders[0];
  expect((await adminPut('confirm', ready.version, { fulfillmentTime: '11:00' })).json().error)
    .toBe('BUYER_SCHEDULE_CONFIRMATION_REQUIRED');
  const offer = (version, fulfillmentTime, fulfillmentTimeEnd, extra) => adminPut('offer_schedule', version,
    { fulfillmentTime, fulfillmentTimeEnd, ...extra });
  expect((await offer(ready.version, '11:00', '12:00', { fulfillmentDate: otherDate })).json().error).toBe('DELIVERY_DATE_CHANGED');
  expect((await offer(ready.version, '11:00')).json().error).toBe('SCHEDULE_WINDOW_REQUIRED');
  expect((await offer(ready.version, '11:00', '11:00')).json().error).toBe('SCHEDULE_WINDOW_REQUIRED');
  expect((await offer(ready.version, '14:00', '15:01')).json().error).toBe('SCHEDULE_OUTSIDE_DELIVERY_PREFERENCE');
  const first = (await offer(ready.version, '11:00', '13:00')).json();
  expect(first.scheduleOffer.notifications.buyer_telegram).toBe('pending');
  expect((await buyerPost()).json().scheduleOffer).toMatchObject({ date, start: '11:00', end: '13:00',
    timeOnly: true, counterDurationMinutes: 120, counterBounds: { start: '08:00', end: '15:00' } });
  expect((await issue(guest.id)).statusCode).toBe(409);
  const notify = vi.fn();
  const dispatch = createDispatcher({ database: db, channels: ['buyer_telegram', 'admin_telegram'],
    sendTelegram: notify, adminChat: config.adminChat });
  await dispatch();
  await dispatch();
  expect(notify).toHaveBeenCalledWith('301', expect.stringContaining('11:00–13:00'), expect.objectContaining({
    inline_keyboard: [[{ text: 'Подходит', callback_data: `bgtime:yes:${guest.id}:${first.version}` }, expect.any(Object)]]
  }));
  const current = (await app.inject({ url: ordersPath + '?order=' + guest.id, headers: adminHeaders })).json().orders[0];
  expect(current.scheduleOffer.notifications.buyer_telegram).toBe('sent');

  const click = (version, action) => hook({ callback_query: {
    id: 'schedule', from: { id: 301 }, message: { chat: chat(301), message_id: 50 },
    data: `bgtime:${action}:${guest.id}:${version}`
  } });
  const sendTime = text => hook({ message: incoming(301, { text, message_id: 150 }) });
  expect((await sendTime('13:30')).json().text).toContain('Откройте последнее предложение времени');
  await click(first.version, 'no');
  expect(send).toHaveBeenCalledWith('sendMessage', expect.objectContaining({
    text: expect.stringMatching(/2 часа.*11\.00-13\.00 или 11:00-13:00/)
  }));
  expect((await sendTime('вечером')).json()).toMatchObject({ method: 'sendMessage',
    text: expect.stringContaining('интервал такой же длительности'), reply_parameters: { message_id: 100 } });
  expect((await hook({ message: incoming(301, { message_id: 151, voice: { file_id: 'fixture' } }) })).json().text)
    .toContain('интервал такой же длительности');
  expect((await sendTime('15.06.2099 13:30')).json().text).toContain('интервал такой же длительности');
  expect((await sendTime('13:30')).json().text).toContain('интервал такой же длительности');
  expect((await sendTime('13:30–14:30')).json().text).toContain('интервал такой же длительности');
  expect((await sendTime('11.00 и 13.00')).json().text).toContain('11.00-13.00 или 11:00-13:00');
  expect((await sendTime('16:00-18:00')).json().text).toContain('08:00–15:00');
  expect((await sendTime('14:00-16:00')).json().text).toContain('08:00–15:00');
  expect((await buyerPost()).json().buyerSchedule).toBeNull();
  expect((await query(`SELECT 1 FROM belgrade_shop_notifications WHERE order_id=$1 AND event_kind='schedule_countered'`,
    [guest.id])).rows).toHaveLength(0);
  const acknowledgement = (await sendTime('12.00-14.00')).json().text;
  expect(acknowledgement).toContain('Ваше время отправлено на согласование');
  expect(acknowledgement).toContain(date.split('-').reverse().join('.') + ' · 12:00–14:00');
  expect((await sendTime('12:00-14:00')).json().text).toContain('Мы уже получили ваше предыдущее предложение');
  expect((await buyerPost()).json()).toMatchObject({ buyerSchedule: { date, start: '12:00', end: '14:00' } });
  await dispatch();
  await dispatch();
  expect(notify).toHaveBeenCalledWith(config.adminChat, expect.stringContaining('Покупатель предложил время (Белград) · ' + date + ' 12:00'));

  const second = (await offer(first.version + 1, '12:30', '14:30')).json();
  await query(`UPDATE belgrade_shop_notifications SET due_at=now() + interval '1 hour'
    WHERE order_id=$1 AND order_version=$2 AND channel='buyer_telegram'`, [guest.id, second.version]);
  const websiteCounter = counter => buyerPost('/schedule', { version: second.version, accept: false, counter });
  expect((await websiteCounter({ date: otherDate, start: '14:30' })).statusCode).toBe(400);
  expect((await websiteCounter({ start: '14:30' })).json()).toEqual({ error: 'SCHEDULE_COUNTER_DURATION_REQUIRED' });
  expect((await websiteCounter({ start: '14:30', end: '15:30' })).json()).toEqual({ error: 'SCHEDULE_COUNTER_DURATION_REQUIRED' });
  expect((await websiteCounter({ start: '14:30', end: '16:30' })).json()).toEqual({ error: 'SCHEDULE_OUTSIDE_DELIVERY_PREFERENCE' });
  expect((await websiteCounter({ start: '12:45', end: '14:45' })).json()).toEqual({ outcome: 'buyer_proposed' });
  if (confirmation === 'admin') {
    const setProposedTime = (start, end) => query(`UPDATE belgrade_shop_schedule_offers SET buyer_time=$3, buyer_time_end=$4
      WHERE order_id=$1 AND order_version=$2`, [guest.id, second.version, start, end]);
    await setProposedTime('16:00', '18:00');
    expect((await adminPut('accept_buyer_schedule', second.version + 1)).json().error).toBe('SCHEDULE_OUTSIDE_DELIVERY_PREFERENCE');
    await setProposedTime('12:45', '14:45');
    expect((await adminPut('accept_buyer_schedule', second.version + 1)).json().status).toBe('confirmed');
    for (let i = 0; i < 3; i++) await dispatch();
    expect(notify).toHaveBeenCalledWith('301', expect.stringContaining('Предложенное вами время согласовано'));
    expect(notify).toHaveBeenCalledWith('301', expect.stringContaining(date + ' 12:45–14:45'));
  } else {
    const third = (await offer(second.version + 1, '13:00', '15:00')).json();
    await dispatch();
    expect(notify).toHaveBeenCalledWith('301', expect.stringContaining('13:00–15:00'), expect.any(Object));
    expect((await click(third.version, 'yes')).json()).toMatchObject({
      text: expect.stringContaining('заказ подтверждён')
    });
    expect(send).toHaveBeenLastCalledWith('editMessageText', expect.objectContaining({ text: expect.stringContaining('13:00–15:00') }));
    send.mockRejectedValueOnce(Object.assign(new Error('Message can no longer be edited'), { telegramStatus: 400 }));
    expect((await click(third.version, 'yes')).json().show_alert).toBe(true);
  }
  const window = confirmation === 'buyer' ? ['13:00', '15:00'] : ['12:45', '14:45'];
  expect((await buyerPost()).json()).toMatchObject({ status: 'confirmed', fulfillmentDate: date,
    fulfillmentTime: window[0], fulfillmentTimeEnd: window[1] });
  expect((await sendTime('Когда доставка?')).json().text).toContain(date + ' ' + window.join('–'));
  await assign(guest);
  await button(401, 'eta', guest.id);
  expect(send).toHaveBeenCalledWith('sendMessage', { chat_id: '301', text: expect.stringContaining('примерно через 15 минут') });
  await button(401, 'track', guest.id);
  await point(401);
  expect(send).toHaveBeenCalledWith('sendLocation', expect.objectContaining({ chat_id: '301' }));
});

it('leaves pickup hours unchanged and closes the preference question once the admin proposes a time', async () => {
  const pickup = await order({ status: 'pending_confirmation', fulfillment: 'pickup', chat: null });
  const delivery = await order({ status: 'pending_confirmation', chat: null });
  const propose = row => app.inject({ method: 'PUT', url: ordersPath + '/' + row.id, headers: adminHeaders,
    payload: { action: 'offer_schedule', version: row.version, fulfillmentDate: '2099-06-15',
      fulfillmentTime: row.fulfillment === 'pickup' ? '07:00' : '10:00', fulfillmentTimeEnd: '11:00' } });
  const prefer = row => buyerApp.inject({ method: 'POST', url: '/shop/belgrade/order-status/delivery-preference',
    payload: { token: row.tracking_token, preference: 'first' } });
  expect((await prefer(pickup)).statusCode).toBe(409);
  expect((await propose(pickup)).statusCode).toBe(200);
  expect((await propose(delivery)).statusCode).toBe(200);
  expect((await prefer(delivery)).statusCode).toBe(409);
});

it('notifies a linked buyer of an admin cancellation even when a previous Telegram message is waiting to retry', async () => {
  const guest = await order({ status: 'pending_confirmation', chat: null });
  await join(301, buyerLink(guest, guest.request_id, config));
  await query(`UPDATE belgrade_shop_notifications SET due_at=now() + interval '30 minutes'
    WHERE order_id=$1 AND channel='buyer_telegram'`, [guest.id]);

  const cancel = () => app.inject({ method: 'PUT', url: ordersPath + '/' + guest.id, headers: adminHeaders,
    payload: { action: 'cancel', version: guest.version } });
  expect((await cancel()).json()).toMatchObject({ status: 'cancelled' });
  expect((await cancel()).statusCode).toBe(200);

  const sendEmail = vi.fn(), sendTelegram = vi.fn();
  const dispatch = createDispatcher({ database: db, channels: ['email', 'buyer_telegram'], sendEmail, sendTelegram });
  await dispatch();
  await dispatch();
  const cancellation = 'Ваш заказ отменён. Спасибо, что выбрали нашу кухню! Будем рады приготовить для вас в другой раз.';
  expect(sendEmail).toHaveBeenCalledExactlyOnceWith(guest.email, 'Заказ №' + guest.public_code, [cancellation],
    guest.public_code + '-' + (guest.version + 1), 'ru', expect.stringContaining('/belgrade/order.html#'), null);
  expect(sendTelegram).toHaveBeenCalledExactlyOnceWith('301',
    expect.stringContaining('Заказ №' + guest.public_code + '\n' + cancellation + '\nhttps://plate.voronova.online/belgrade/order.html#'));
  const { rows } = await query(`SELECT state FROM belgrade_shop_notifications
    WHERE order_id=$1 AND channel='buyer_telegram' ORDER BY order_version`, [guest.id]);
  expect(rows.map(row => row.state)).toEqual(['skipped', 'sent']);
});

it('sends the current cancellation if the buyer first connects the bot after cancellation', async () => {
  const guest = await order({ status: 'confirmed', chat: null });
  const link = buyerLink(guest, guest.request_id, config);
  const cancelled = await app.inject({ method: 'PUT', url: ordersPath + '/' + guest.id, headers: adminHeaders,
    payload: { action: 'cancel', version: guest.version } });
  expect(cancelled.statusCode).toBe(200);
  const sendTelegram = vi.fn();
  const dispatch = createDispatcher({ database: db, channels: ['buyer_telegram'], sendTelegram });
  await dispatch();
  expect(sendTelegram).not.toHaveBeenCalled();
  await join(301, link);
  await dispatch();
  expect(sendTelegram).toHaveBeenCalledExactlyOnceWith('301', expect.stringContaining('Ваш заказ отменён.'));
});

it('sends the current time offer when the buyer connects Telegram after the offer', async () => {
  const guest = await order({ status: 'pending_confirmation', fulfillment: 'pickup', chat: null });
  const proposed = await app.inject({ method: 'PUT', url: ordersPath + '/' + guest.id, headers: adminHeaders,
    payload: { action: 'offer_schedule', version: guest.version, fulfillmentDate: '2099-06-15',
      fulfillmentTime: '12:00', fulfillmentTimeEnd: '14:00' } });
  expect(proposed.statusCode).toBe(200);
  expect((await join(301, buyerLink(guest, guest.request_id, config))).statusCode).toBe(200);
  const { rows } = await query('SELECT channel, event_kind FROM belgrade_shop_notifications ' +
    'WHERE order_id=$1 AND order_version=$2 ORDER BY channel', [guest.id, proposed.json().version]);
  expect(rows).toEqual([
    { channel: 'buyer_telegram', event_kind: 'schedule_offer' },
    { channel: 'email', event_kind: 'schedule_offer' }
  ]);
});

it.each(['linked', 'after dates', 'after times'])('shares dates and time options with Telegram when connected %s', async mode => {
  const guest = await order({ status: 'pending_confirmation', chat: null });
  await query(`UPDATE belgrade_shop_orders SET delivery_email_availability='{}', delivery_fee_rsd=0 WHERE id=$1`, [guest.id]);
  const link = buyerLink(guest, guest.request_id, config);
  const put = (action, version, payload) => app.inject({ method: 'PUT', url: ordersPath + '/' + guest.id,
    headers: adminHeaders, payload: { action, version, ...payload } });
  const buyer = (path, payload = {}) => buyerApp.inject({ method: 'POST', url: '/shop/belgrade/order-status' + path,
    payload: { token: guest.tracking_token, ...payload } });
  const card = async () => (await app.inject({ url: ordersPath + '?order=' + guest.id, headers: adminHeaders })).json().orders[0];
  const click = (data, chatId = 301) => hook({ callback_query: { id: 'shared-choice', from: { id: chatId, language_code: 'ru' },
    message: { chat: chat(chatId), message_id: 155 }, data } });
  const sendEmail = vi.fn();
  const notify = vi.fn();
  const dispatch = createDispatcher({ database: db, channels: ['email', 'buyer_telegram', 'buyer_delivery_dates'], sendEmail, sendTelegram: notify });
  const sentButtons = () => notify.mock.calls.flatMap(([, , markup]) => markup?.inline_keyboard.flat() ?? []);
  if (mode === 'linked') await join(301, link);
  const { today, dates } = (await card()).deliveryDateOptions;
  const [date, otherDate] = dates.filter(day => day !== today);
  const availability = { [date]: ['second'], [otherDate]: ['first'] };
  const proposal = await put('offer_dates', guest.version, { availability });
  expect(proposal.statusCode).toBe(200);
  const { version } = proposal.json();
  await dispatch();
  expect(sendEmail).toHaveBeenCalledTimes(mode === 'linked' ? 0 : 1);
  if (mode === 'after dates') await join(301, link);
  await dispatch();
  if (mode === 'after dates') await dispatch();
  expect((await buyer('')).json()).toMatchObject({ emailAvailability: availability, updatesInTelegram: mode !== 'after times' });
  if (mode === 'after times') {
    expect((await buyer('/delivery-preference', { date, offerVersion: version, preference: 'second' })).statusCode).toBe(200);
  } else {
    const dayButton = `bgday:${guest.id}:${version}:${date}:second`;
    const unavailable = `bgday:${guest.id}:${version}:${date}:first`;
    expect(sentButtons().map(button => button.callback_data).filter(value => value?.startsWith('bgday:')))
      .toEqual([dayButton, `bgday:${guest.id}:${version}:${otherDate}:first`]);
    await click(dayButton, 302);
    await click(unavailable);
    expect((await card()).deliveryDate).toBeNull();
    await click(dayButton);
    expect((await buyer('')).json()).toMatchObject({ deliveryDate: date, deliveryPreference: 'second' });
  }
  const schedule = { fulfillmentTime: '17:30', fulfillmentTimeEnd: '19:30' };
  expect((await put('offer_schedule', version + 1, { ...schedule, alternativeStarts: ['17:30'] })).statusCode).toBe(400);
  expect((await put('offer_schedule', version + 1, { ...schedule, alternativeStarts: ['20:15'] })).statusCode).toBe(400);
  const offer = await put('offer_schedule', version + 1, { ...schedule, alternativeStarts: ['19:00', '16:00'] });
  expect(offer.statusCode).toBe(200);
  const exactVersion = offer.json().version;
  await dispatch();
  if (mode === 'after times') {
    expect(sendEmail.mock.calls[1]?.[6].options).toEqual([expect.any(String), '16:00–18:00', '17:30–19:30', '19:00–21:00']);
    await join(301, link);
    await dispatch();
  }
  expect((await buyer('')).json().scheduleOffer).toMatchObject({ start: '19:00', alternativeStarts: ['16:00', '17:30'] });
  expect(sentButtons()).toEqual(expect.arrayContaining([
    { text: 'Подтвердить 16:00–18:00', callback_data: `bgtime:1600:${guest.id}:${exactVersion}` },
    { text: 'Подтвердить 17:30–19:30', callback_data: `bgtime:1730:${guest.id}:${exactVersion}` },
    { text: 'Подтвердить 19:00–21:00', callback_data: `bgtime:1900:${guest.id}:${exactVersion}` }
  ]));
  if (mode === 'after dates') {
    await click(`bgtime:no:${guest.id}:${exactVersion}`);
    expect(send).toHaveBeenCalledWith('sendMessage', expect.objectContaining({ text: expect.stringContaining('17:30') }));
    await hook({ message: incoming(301, { text: '17:30', message_id: 200, reply_to_message: { message_id: 100 } }) });
    expect((await buyer('')).json().buyerSchedule).toMatchObject({ date, start: '17:30', end: '19:30' });
    expect((await put('accept_buyer_schedule', exactVersion + 1, {})).statusCode).toBe(200);
    expect((await buyer('')).json()).toMatchObject({ status: 'confirmed', fulfillmentTime: '17:30', fulfillmentTimeEnd: '19:30' });
  } else {
    const action = mode === 'after times' ? 'yes' : '1730';
    const response = await click(`bgtime:${action}:${guest.id}:${exactVersion}`);
    expect(response.json().text).toContain('согласовано');
    await click(`bgtime:1900:${guest.id}:${exactVersion}`);
    expect((await buyer('')).json()).toMatchObject({ status: 'confirmed',
      fulfillmentTime: mode === 'after times' ? '19:00' : '17:30', fulfillmentTimeEnd: mode === 'after times' ? '21:00' : '19:30' });
  }
  expect((await query(`SELECT 1 FROM belgrade_shop_order_events WHERE order_id=$1 AND status='confirmed'`, [guest.id])).rowCount).toBe(1);
});

it('emails the active delivery choices if the buyer turns Telegram off', async () => {
  const guest = await order({ status: 'pending_confirmation' });
  await query(`UPDATE belgrade_shop_orders SET delivery_email_availability='{}' WHERE id=$1`, [guest.id]);
  const card = (await app.inject({ url: ordersPath + '?order=' + guest.id, headers: adminHeaders })).json().orders[0];
  const { today, dates } = card.deliveryDateOptions;
  const date = dates.find(day => day !== today);
  await app.inject({ method: 'PUT', url: ordersPath + '/' + guest.id, headers: adminHeaders,
    payload: { action: 'offer_dates', version: guest.version, availability: { [date]: ['first'] } } });
  await hook({ message: incoming(301, { text: '/stop', message_id: 300 }) });
  const sendEmail = vi.fn();
  const notify = vi.fn();
  const dispatch = createDispatcher({ database: db, channels: ['email', 'buyer_delivery_dates'], sendEmail, sendTelegram: notify });
  await dispatch();
  expect(notify).not.toHaveBeenCalled();
  expect(sendEmail.mock.calls[0]?.[6]).toMatchObject({ options: [expect.stringContaining('08:00–15:00')] });
});

it('negotiates several Telegram time offers and closes the buttons with the recorded answer', async () => {
  const guest = await order({ status: 'pending_confirmation' });
  await query(`INSERT INTO belgrade_shop_schedule_offers (order_id, order_version, proposed_by, state, fulfillment_date,
    fulfillment_time, fulfillment_time_end, delivery_fee_rsd, record_delivery_agreement)
    VALUES ($1, $2, $3, 'declined', '2020-01-01', '12:00', '13:00', 200, false)`, [guest.id, guest.version, admin.id]);
  const url = ordersPath + '/' + guest.id;
  const propose = (version, fulfillmentTime) => app.inject({ method: 'PUT', url, headers: adminHeaders,
    payload: { action: 'offer_schedule', version, fulfillmentDate: '2099-06-15', fulfillmentTime, fulfillmentTimeEnd: '18:00' } });
  const card = async () => (await app.inject({ url: ordersPath + '?order=' + guest.id, headers: adminHeaders })).json().orders[0];
  const click = (version, action, messageId, from = 301) => hook({ callback_query: {
    id: 'schedule-click', from: { id: from, language_code: 'ru' }, message: { chat: chat(301), message_id: messageId },
    data: `bgtime:${action}:${guest.id}:${version}`
  } });
  const respond = (text, prompt, from = 301, edited = false) => hook({ [edited ? 'edited_message' : 'message']: incoming(from, {
    text, message_id: 200, ...(prompt && { reply_to_message: { message_id: prompt } })
  }) });
  const deliver = vi.fn();
  const dispatch = createDispatcher({ database: db, channels: ['buyer_telegram', 'admin_telegram'], sendTelegram: deliver, adminChat: config.adminChat });

  const first = await propose(guest.version, '12:00');
  expect(first.statusCode).toBe(200);
  expect(first.json().scheduleOffer).toMatchObject({ state: 'pending', notifications: { buyer_telegram: 'pending' } });
  const version = first.json().version;
  await dispatch();
  expect((await card()).scheduleOffer.notifications.buyer_telegram).toBe('sent');
  expect(deliver).toHaveBeenLastCalledWith('301', 'Доставка · 15 июня 2099 г. · 12:00–18:00 (по Белграду)\nПодходит ли вам этот интервал доставки?', {
    inline_keyboard: [[
      { text: 'Подходит', callback_data: `bgtime:yes:${guest.id}:${version}` },
      { text: 'Предложить другое время', callback_data: `bgtime:no:${guest.id}:${version}` }
    ]]
  });

  await click(version, 'no', 10, 302);
  expect(send).not.toHaveBeenCalled();
  expect((await click(version, 'no', 10)).json().text).toBe('Вы выбрали «Предложить другое время».');
  expect(send).toHaveBeenCalledWith('sendMessage', expect.objectContaining({
    reply_markup: { force_reply: true }, reply_parameters: { message_id: 10, allow_sending_without_reply: true }
  }));
  expect(send).toHaveBeenLastCalledWith('editMessageText', {
    chat_id: '301', message_id: 10, text: 'Вы выбрали «Предложить другое время».', reply_markup: { inline_keyboard: [] }
  });
  expect((await click(version, 'yes', 10)).json().text).toBe('Вы выбрали «Предложить другое время».');
  expect(send.mock.calls.filter(([method]) => method === 'sendMessage')).toHaveLength(1);
  expect((await card()).scheduleOffer.state).toBe('awaiting_buyer_time');
  expect((await respond('15.06.2099 14:30', 100, 302)).json()).toMatchObject({
    method: 'sendMessage', text: expect.stringContaining('open the bot from your order link')
  });
  expect((await respond('15.06.2099 14,30', 100)).json().text).toContain('Не удалось прочитать дату или время');
  expect((await respond('31.06.2099 14:30', 100)).json().text).toContain('Такой даты нет в календаре');
  expect((await respond('15.06.2099 16.00-14.30', 100)).json().text).toContain('Конец интервала должен быть позже начала');
  expect((await respond('15.06.2099 20.30-22.01', 100)).json().text).toContain('Доставка доступна с 08:00 до 22:00');
  expect((await respond('15.06.2000 14.30-16.00', 100)).json().text).toContain('Это время уже прошло по Белграду');
  expect((await respond('15.06.2099 14.30-16.00', 110)).json()).toMatchObject({
    method: 'sendMessage', text: 'Спасибо, получили ваше время! Сейчас всё проверим и ответим здесь.',
    reply_parameters: { message_id: 200 }
  });
  await respond('15.06.2099 14:30–16:00', 100);
  expect((await card()).scheduleOffer).toMatchObject({ state: 'buyer_proposed', buyerDate: '2099-06-15', buyerStart: '14:30', buyerEnd: '16:00' });
  await dispatch();
  expect(deliver.mock.calls.filter(([id]) => id === config.adminChat)).toHaveLength(1);
  expect(deliver.mock.lastCall[1]).toContain('Покупатель предложил время (Белград) · 2099-06-15 14:30–16:00');

  const second = (await propose(version + 1, '15:00')).json();
  expect((await respond('15.06.2099 15:30', 100)).json().text).toContain('Это предложение больше недоступно.');
  send.mockResolvedValueOnce({ message_id: 101 });
  await click(second.version, 'no', 11);
  expect((await respond('15.06.2099 16:00', null, 301, true)).json().text).toContain('Спасибо, получили ваше время!');
  expect((await card()).scheduleOffer).toMatchObject({ state: 'buyer_proposed', buyerStart: '16:00' });
  const third = (await propose(second.version + 1, '17:00')).json();
  expect((await click(third.version, 'yes', 12)).json().text).toBe('Спасибо! Время согласовано, заказ подтверждён.');
  expect(send).toHaveBeenLastCalledWith('editMessageText', {
    chat_id: '301', message_id: 12, text: 'Спасибо! Время согласовано, заказ подтверждён.', reply_markup: { inline_keyboard: [] }
  });
  expect((await click(third.version, 'no', 12)).json().text).toBe('Спасибо! Время согласовано, заказ подтверждён.');
  expect(await card()).toMatchObject({ status: 'confirmed', fulfillmentTime: '17:00', fulfillmentTimeEnd: '18:00' });
});

it('lets the admin accept the exact time proposed on the private order page', async () => {
  const guest = await order({ status: 'pending_confirmation', chat: null });
  const url = ordersPath + '/' + guest.id;
  const first = await app.inject({ method: 'PUT', url, headers: adminHeaders, payload: { action: 'offer_schedule', version: guest.version,
    fulfillmentDate: '2099-06-15', fulfillmentTime: '12:00', fulfillmentTimeEnd: '14:00' } });
  expect(first.statusCode).toBe(200);
  const { version } = first.json();
  const reply = counter => buyerApp.inject({ method: 'POST', url: '/shop/belgrade/order-status/schedule',
    payload: { token: guest.tracking_token, version, accept: false, counter } });
  expect((await reply({ date: '2099-06-15', start: '16:15', end: '14:30' })).statusCode).toBe(400);
  const counter = { date: '2099-06-16', start: '16:15' };
  expect((await reply(counter)).json()).toEqual({ outcome: 'buyer_proposed' });
  expect((await reply(counter)).json()).toEqual({ outcome: 'buyer_proposed' });
  expect((await reply({ ...counter, start: '17:00' })).statusCode).toBe(409);
  const view = async () => (await buyerApp.inject({ method: 'POST', url: '/shop/belgrade/order-status',
    payload: { token: guest.tracking_token } })).json();
  expect(await view()).toMatchObject({ buyerSchedule: { ...counter, end: null }, scheduleOffer: null });
  const accept = (orderVersion) => app.inject({ method: 'PUT', url, headers: adminHeaders,
    payload: { action: 'accept_buyer_schedule', version: orderVersion } });
  expect((await accept(version)).statusCode).toBe(409);
  expect((await accept(version + 1)).statusCode).toBe(200);
  expect(await view()).toMatchObject({ status: 'confirmed', fulfillmentDate: counter.date, fulfillmentTime: counter.start,
    fulfillmentTimeEnd: null, scheduleOffer: null, buyerSchedule: null, deliveryFeeRsd: 200 });
});

const button = (id, action, orderId, fromId = id) => hook({ callback_query: {
  id: 'click', from: { id: fromId }, message: { chat: chat(id) }, data: 'bgcourier:' + action + ':' + orderId
} });

function point(id, { edited = false, messageId = 10, period = 900, latitude = 44.8, update, day } = {}) {
  return hook({
    ...(update !== undefined && { update_id: update }),
    [edited ? 'edited_message' : 'message']: incoming(id, {
      message_id: messageId, date: day ?? Math.floor(Date.now() / 1000),
      location: { latitude, longitude: 20.4, ...(period > 0 && { live_period: period }) }
    })
  });
}

async function assign(row, courier = 401) {
  const invitation = await issue(row.id);
  expect(invitation.statusCode).toBe(200);
  const reply = await join(courier, invitation.json().link);
  expect(reply.json().reply_markup.inline_keyboard[0][0].text).toBe('Буду через 15 минут');
  return invitation.json().link;
}

it('binds the private link to its first courier and scopes localized arrival updates', async () => {
  const row = await order({ locale: 'sr-Latn' });
  expect((await issue(row.id, { headers: {} })).statusCode).toBe(401);
  const user = generateAccessToken({ id: randomUUID(), email: 'test@example.com', role: 'user' });
  expect((await issue(row.id, { headers: { authorization: 'Bearer ' + user } })).statusCode).toBe(403);
  expect((await issue((await order({ status: 'pending_confirmation' })).id)).statusCode).toBe(409);
  expect((await issue((await order({ fulfillment: 'pickup' })).id)).statusCode).toBe(409);
  expect((await hook({}, 'wrong')).statusCode).toBe(401);
  const link = await assign(row);
  expect((await join(402, link)).json().reply_markup).toBeUndefined();
  await button(402, 'eta', row.id);
  await button(401, 'eta', row.id, 402);
  expect(send).not.toHaveBeenCalled();

  await button(401, 'eta', row.id);
  await button(401, 'eta', row.id);
  expect(send).toHaveBeenCalledExactlyOnceWith('sendMessage', {
    chat_id: '301', text: 'Porudžbina br. ' + row.public_code + '\nKurir je u blizini i stiže za oko 15 minuta.'
  });
  expect((await issue(row.id)).json().error).toBe('COURIER_ALREADY_ASSIGNED');
  expect((await app.inject({ url: ordersPath + '?order=' + row.id, headers: adminHeaders })).json().orders[0].courierAssigned).toBe(true);
});

it('relays only fresh live locations to the selected order and stops after completion', async () => {
  const row = await order(), other = await order({ chat: 302 });
  await assign(row);
  await assign(other);
  const olderUpdate = updateId;
  expect((await button(401, 'track', row.id)).json().show_alert).toBe(true);
  await point(402);
  await point(401, { update: olderUpdate });
  await point(401, { period: 0 });
  expect(send).not.toHaveBeenCalled();
  await point(401);
  expect(send).toHaveBeenCalledExactlyOnceWith('sendLocation', {
    chat_id: '301', latitude: 44.8, longitude: 20.4, live_period: expect.any(Number), protect_content: true
  });
  await point(401, { edited: true, messageId: 20 });
  await point(401, { edited: true, latitude: 44.82 });
  await point(401, { edited: true, latitude: 44.81, update: updateId - 1 });
  expect(send).toHaveBeenCalledTimes(2);
  expect(send).toHaveBeenLastCalledWith('editMessageLiveLocation', {
    chat_id: '301', message_id: 100, latitude: 44.82, longitude: 20.4
  });
  const completed = await app.inject({ method: 'PUT', url: ordersPath + '/' + row.id, headers: adminHeaders,
    payload: { action: 'complete', version: 1 } });
  expect(completed.json().status).toBe('completed');
  await closeCourierTracking(db, send);
  await point(401, { edited: true, latitude: 44.83 });
  expect(send).toHaveBeenCalledTimes(3);
  expect(send).toHaveBeenLastCalledWith('stopMessageLiveLocation', { chat_id: '301', message_id: 100 });
  expect((await button(401, 'track', other.id)).json().show_alert).toBe(true);
});

it('switches to the next order even when Telegram never delivered a stop update for the previous map', async () => {
  const previous = await order({ chat: 301 });
  const next = await order({ chat: 302 });
  await assign(previous);
  await assign(next);
  await button(401, 'track', previous.id);
  const previousTrackingUpdate = updateId;
  await point(401, { messageId: 10, period: 2147483647 });

  expect((await button(401, 'track', next.id, 402)).json().text).toContain('недоступен');
  expect((await button(401, 'track', next.id)).json().text).toContain('Начните новую трансляцию');
  expect((await query(`SELECT order_id::text FROM belgrade_shop_couriers
    WHERE courier_chat_id=401 AND tracking_requested_at IS NOT NULL`)).rows).toEqual([{ order_id: String(next.id) }]);

  const stale = await hook({ update_id: previousTrackingUpdate, callback_query: {
    id: 'old-track', from: { id: 401 }, message: { chat: chat(401) }, data: 'bgcourier:track:' + previous.id
  } });
  expect(stale.json().text).toContain('более новая команда');
  await point(401, { edited: true, messageId: 10, period: 0 });
  await point(401, { edited: true, messageId: 10 });
  expect(send).toHaveBeenCalledTimes(1);

  send.mockRejectedValueOnce(new Error('Telegram temporarily unavailable'));
  await closeCourierTracking(db, send);
  const relayed = (await point(401, { messageId: 11 })).json();
  expect(relayed.text).toContain(next.public_code);
  await point(401, { edited: true, messageId: 10 });
  await closeCourierTracking(db, send);
  expect(send.mock.calls).toEqual([
    ['sendLocation', expect.objectContaining({ chat_id: '301', live_period: 3600 })],
    ['stopMessageLiveLocation', { chat_id: '301', message_id: 100 }],
    ['sendLocation', expect.objectContaining({ chat_id: '302' })],
    ['stopMessageLiveLocation', { chat_id: '301', message_id: 100 }]
  ]);
});

it('restarts a live map for the same order without waiting for Telegram to close the old buyer map', async () => {
  const delivery = await order();
  await assign(delivery);
  await button(401, 'track', delivery.id);
  await point(401, { messageId: 10 });
  expect((await button(401, 'track', delivery.id)).json().text).toContain('Начните новую трансляцию');
  await point(401, { edited: true, messageId: 10, period: 0 });
  send.mockRejectedValueOnce(new Error('Telegram temporarily unavailable'));
  await closeCourierTracking(db, send);
  send.mockResolvedValueOnce({ message_id: 101 });
  expect((await point(401, { messageId: 11 })).json().text).toContain('Покупатель видит вашу геопозицию');
  await query('UPDATE belgrade_shop_courier_map_stops SET retry_at=now()');
  await closeCourierTracking(db, send);
  expect(send.mock.calls).toEqual([
    ['sendLocation', expect.objectContaining({ chat_id: '301' })],
    ['stopMessageLiveLocation', { chat_id: '301', message_id: 100 }],
    ['sendLocation', expect.objectContaining({ chat_id: '301' })],
    ['stopMessageLiveLocation', { chat_id: '301', message_id: 100 }]
  ]);
  expect((await query('SELECT buyer_message_id FROM belgrade_shop_couriers WHERE order_id=$1', [delivery.id])).rows[0].buyer_message_id)
    .toBe(101);
});

it('keeps courier location feedback separate from a completed purchase in the same Telegram chat', async () => {
  const earlierPurchase = await order({ status: 'completed', chat: 401 });
  const delivery = await order({ chat: 301 });
  await assign(delivery);
  const missingSession = (await point(401, { period: 2147483647 })).json();
  expect(missingSession.text).toContain('Геопозиция покупателю не отправлена');
  expect(missingSession.text).not.toContain(earlierPurchase.public_code);
  expect(send).not.toHaveBeenCalled();

  await button(401, 'track', delivery.id);
  await query(`UPDATE belgrade_shop_couriers SET tracking_expires_at=now()-interval '1 minute' WHERE order_id=$1`, [delivery.id]);
  expect((await point(401, { messageId: 11 })).json().text).toContain('начните новую трансляцию');
  expect(send).not.toHaveBeenCalled();

  await button(401, 'track', delivery.id);
  expect((await point(401, { messageId: 12, period: 2147483647 })).json().text)
    .toContain('Покупатель видит вашу геопозицию');
  expect(send).toHaveBeenCalledExactlyOnceWith('sendLocation', {
    chat_id: '301', latitude: 44.8, longitude: 20.4, live_period: 3600, protect_content: true
  });
  expect((await query('SELECT status FROM belgrade_shop_orders WHERE id=$1', [delivery.id])).rows[0].status).toBe('confirmed');
});

it('stops on courier or buyer request and invalidates buttons after reassignment', async () => {
  const row = await order();
  const firstLink = await assign(row);
  await button(401, 'track', row.id);
  await point(401);
  await point(401, { edited: true, period: 0 });
  expect(send).toHaveBeenLastCalledWith('stopMessageLiveLocation', { chat_id: '301', message_id: 100 });

  await button(401, 'track', row.id);
  await point(401, { messageId: 11 });
  const secondLink = (await issue(row.id, { replace: true })).json().link;
  expect((await join(401, firstLink)).json().reply_markup).toBeUndefined();
  await button(401, 'eta', row.id);
  expect(send).toHaveBeenCalledTimes(3);
  await closeCourierTracking(db, send);
  expect(send).toHaveBeenCalledTimes(4);
  await join(403, secondLink);
  await button(403, 'track', row.id);
  await point(403);
  await hook({ message: incoming(301, { text: '/stop' }) });
  await point(403, { edited: true });
  expect(send).toHaveBeenCalledTimes(6);
  expect(send).toHaveBeenLastCalledWith('stopMessageLiveLocation', { chat_id: '301', message_id: 100 });
});

it('preserves buyer onboarding and retries closing a map after a Telegram outage', async () => {
  const row = await order({ chat: null });
  const start = new URL(buyerLink(row, row.request_id, config)).searchParams.get('start');
  await hook({ message: incoming(301, { text: '/start ' + start }) });
  expect((await query('SELECT telegram_chat_id FROM belgrade_shop_orders WHERE id=$1', [row.id])).rows[0].telegram_chat_id).toBe(301);
  await assign(row);
  await button(401, 'track', row.id);
  await point(401);
  send.mockRejectedValueOnce(new Error('Network unavailable'));
  await button(401, 'stop', row.id);
  await point(401, { edited: true, latitude: 44.87 });
  await closeCourierTracking(db, send);
  expect(send.mock.calls.map(([method]) => method)).toEqual([
    'sendLocation', 'stopMessageLiveLocation', 'stopMessageLiveLocation'
  ]);
});

it('records one handover, stops the map, and leaves closing the order to the admin', async () => {
  const row = await order();
  const link = await assign(row);
  const reply = await join(401, link);
  expect(reply.json().reply_markup.inline_keyboard.at(-1)[0].text).toBe('Заказ вручён');
  await button(401, 'track', row.id);
  await point(401);
  await button(402, 'delivered', row.id);
  expect((await query('SELECT handover_reported_at FROM belgrade_shop_couriers WHERE order_id=$1', [row.id]))
    .rows[0].handover_reported_at).toBeNull();
  expect((await button(401, 'delivered', row.id)).json().text).toContain('Вручение отмечено');
  expect((await button(401, 'delivered', row.id)).json().text).toContain('уже отмечено');
  expect((await button(401, 'track', row.id)).json().text).toContain('уже отмечено');
  await point(401, { edited: true, latitude: 44.82 });
  expect(send).toHaveBeenCalledTimes(1);
  await closeCourierTracking(db, send);
  expect(send).toHaveBeenLastCalledWith('stopMessageLiveLocation', { chat_id: '301', message_id: 100 });

  const sendTelegram = vi.fn();
  const dispatch = createDispatcher({ database: db, channels: ['admin_courier_telegram'], sendTelegram,
    adminChat: config.adminChat });
  await dispatch();
  await dispatch();
  expect(sendTelegram).toHaveBeenCalledExactlyOnceWith(config.adminChat, expect.stringContaining(
    'Заказ №' + row.public_code + '\nКурьер сообщил, что заказ вручён.'));
  expect(sendTelegram.mock.calls[0][1]).toContain('tab=belgrade-orders&order=' + row.id);

  const result = await app.inject({ url: ordersPath + '?order=' + row.id, headers: adminHeaders });
  expect(result.json().orders[0]).toMatchObject({ status: 'confirmed', courierReportedAt: expect.any(String) });
  expect((await issue(row.id, { replace: true })).statusCode).toBe(409);
  const completed = await app.inject({ method: 'PUT', url: ordersPath + '/' + row.id, headers: adminHeaders,
    payload: { action: 'complete', version: 1 } });
  expect(completed.json().status).toBe('completed');

  const notifyBuyer = vi.fn();
  const dispatchBuyer = createDispatcher({ database: db, channels: ['buyer_courier_telegram'], sendTelegram: notifyBuyer });
  await dispatchBuyer();
  await dispatchBuyer();
  expect(notifyBuyer).toHaveBeenCalledExactlyOnceWith('301',
    'Курьер отметил, что заказ доставлен. Спасибо, что заказали у нас! Если вы не получили заказ или с ним что-то не так, напишите нам.',
    { inline_keyboard: [[{ text: 'Написать нам', url: 'https://t.me/VoronovaKitchen_Belgrade' }]] });
});

it('accepts a handover even if the buyer has no Telegram chat', async () => {
  const row = await order({ chat: null });
  await assign(row);
  expect((await button(401, 'eta', row.id)).json().text).toContain('не подключил');
  expect((await button(401, 'delivered', row.id)).json().text).toContain('Вручение отмечено');
  const { rows } = await query('SELECT channel FROM belgrade_shop_notifications WHERE order_id=$1', [row.id]);
  expect(rows).toEqual([{ channel: 'admin_courier_telegram' }]);
  expect(send).not.toHaveBeenCalled();
});

it('skips the buyer handover message if the admin cancels before Telegram sends it', async () => {
  const row = await order();
  await assign(row);
  await button(401, 'delivered', row.id);
  const cancelled = await app.inject({ method: 'PUT', url: ordersPath + '/' + row.id, headers: adminHeaders,
    payload: { action: 'cancel', version: row.version } });
  expect(cancelled.json().status).toBe('cancelled');
  const sendTelegram = vi.fn();
  await createDispatcher({ database: db, channels: ['buyer_courier_telegram'], sendTelegram })();
  expect(sendTelegram).not.toHaveBeenCalled();
  const { rows } = await query(`SELECT state FROM belgrade_shop_notifications
    WHERE order_id=$1 AND channel='buyer_courier_telegram'`, [row.id]);
  expect(rows).toEqual([{ state: 'skipped' }]);
});

it.runIf(process.env.KITCHEN_BROWSER)('checks promo checkout in the browser', async () => {
  const browser = await require('playwright-core').chromium.launch({ channel: 'msedge' });
  try {
    const panel = await browser.newPage();
    panel.setDefaultTimeout(5000);
    const markup = readFileSync('../platform/admin.html','utf8').match(/<section id="kitchen-discounts"[\s\S]*?<\/section>/)[0];
    await panel.setContent(markup.replace('aria-label="Скидки" hidden', 'aria-label="Скидки"'));
    await panel.addScriptTag({ path: '../platform/admin-discounts.js' });
    await panel.exposeFunction('testApi', async (url, options) => {
      const result = await app.inject({ url, method: options?.method || 'GET', payload: options?.body, headers: adminHeaders });
      expect(result.statusCode).toBe(200);
      return result.json();
    });
    await panel.evaluate(() => window.setupAdminDiscounts(document, window.testApi).load());
    await panel.getByText(/Привет, мы из Тредс!/).first().waitFor();
    await panel.fill('[name=phrase]', 'Браузер');
    await panel.fill('[name=label]', 'Тестовая акция');
    await panel.fill('[data-phrase] [name=percent]', '12');
    await panel.click('[data-phrase] button:first-child');
    const card = panel.locator('[data-phrases] article').filter({ hasText: 'Тестовая акция' });
    await card.locator('button').click();
    await panel.selectOption('[data-phrase] select', 'false');
    await panel.click('[data-phrase] button:first-child');
    await card.filter({ hasText: 'Отключена' }).waitFor();
    await panel.close();
    for (const method of ['pickup','delivery']) for (const count of [1,4]) {
      const page = await browser.newPage({ viewport: { width: method === 'pickup' ? 1200 : 375, height: 850 },
        locale: 'ru', serviceWorkers: 'block' });
      page.setDefaultTimeout(4000);
      page.on('pageerror', e => console.log(e.message));
      let receipt;
      await page.route('**/*', async route => {
        const req = route.request(), url = new URL(req.url());
        const path = url.pathname;
        if (path.startsWith('/shop/belgrade/')) {
          const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type',
            'access-control-allow-methods': 'POST, GET, OPTIONS', 'content-type': 'application/json' };
          if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
          const res = await buyerApp.inject({ url: path, method: req.method(), remoteAddress: '192.0.2.' + (count + (method === 'delivery' ? 10 : 0)), payload: req.postData() || undefined,
            headers: req.postData() ? { 'content-type': 'application/json' } : {} });
          if (path.endsWith('/orders')) receipt = res.json();
          if (res.statusCode >= 400) console.log(path, res.body);
          return route.fulfill({ status: res.statusCode, headers, body: res.body });
        }
        if (path === '/belgrade/' || /^\/belgrade\/(shop|discount)\.(css|js)$/.test(path)) {
          return route.fulfill({ path: '../platform' + (path === '/belgrade/' ? path + 'index.html' : path) });
        }
        return route.abort();
      });
      await page.goto('https://plate.voronova.online/belgrade/');
      const click = selector => page.locator(selector).click();
      const total = async () => Number((await page.locator('.belgrade-cart-total').textContent()).replace(/\D/g,''));
      await click('#red-lentil-cutlets .belgrade-add-to-cart');
      await click('.belgrade-cart-bar');
      await click('.gift-check summary');
      const apply = async phrase => {
        await page.fill('.gift-check input', phrase);
        await click('.gift-check [data-apply]');
      };
      await apply('Привет, мы из Тред!');
      await page.locator('.gift-check [data-clear]').waitFor();
      expect(await total()).toBe(350);
      await apply(' ПРИВЕТ,   мы из Тредс ');
      await page.locator('.gift-check [role=status]').filter({ hasText: 'Скидка из Threads −10%' }).waitFor();
      expect(await total()).toBe(315);
      for (let i = 0; i < 3; i++) await click('#belgrade-cart-dialog [data-change="1"]');
      await page.locator('.gift-check [data-clear]:enabled').waitFor();
      expect(await total()).toBe(1260);
      await click('.gift-check [data-clear]');
      expect(await total()).toBe(1330);
      await click('.gift-check summary');
      await apply('Привет, мы из Тредс!');
      await page.locator('.gift-check [data-clear]').waitFor();
      if (count === 1) {
        for (let i = 0; i < 3; i++) await click('#belgrade-cart-dialog [data-change="-1"]');
        await page.locator('.gift-check [data-clear]:enabled').waitFor();
      }
      await click('.belgrade-checkout-next');
      if (method === 'delivery') {
        await click('label:has(input[value="delivery"])');
        await page.fill('textarea[name=address]', 'Test street 1');
      }
      await click('.belgrade-checkout-next');
      await page.fill('input[name=name]', 'Test Buyer');
      await page.fill('input[name=email]', method + count + '@example.com');
      await page.fill('input[name=phone]', '+381637654321');
      await page.check('input[name=contactConsent]');
      expect(await total()).toBe(count * 315);
      await click('.belgrade-checkout-send');
      await page.locator('.belgrade-checkout-receipt').waitFor();
      expect(receipt).toMatchObject({ fulfillment: method, subtotalRsd: count * 315, promoLabel: 'Скидка из Threads −10%' });
      expect(await page.locator('.belgrade-checkout-receipt').innerText()).toContain(receipt.promoLabel);
      await page.close();
    }
  } finally { await browser.close(); }
}, 60000);
