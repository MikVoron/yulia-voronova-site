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

const pg = new PGlite();
const query = (sql, params) => pg.query(sql, params);
const db = { query, pool: { connect: async () => ({ query, release() {} }) } };
const config = { buyerEnabled: true, adminEnabled: true, adminChat: '-501',
  secret: 'local-test-webhook-secret-only-for-validation', username: 'TestKitchenBot' };
const send = vi.fn(async () => ({ message_id: 100 }));
const admin = { id: randomUUID(), email: 'admin@example.com', role: 'admin' };
const ordersPath = '/admin/shop/belgrade/orders';
const webhookPath = '/shop/belgrade/telegram/webhook';
let adminHeaders, app, buyerApp, updateId = 0;

beforeAll(async () => {
  await pg.exec('CREATE ROLE smartplate');
  const dir = new URL('../migrations/', import.meta.url);
  for (const filename of readdirSync(dir).filter(name => /^0[456]\d_belgrade_/.test(name)).sort()) {
    await pg.exec(readFileSync(new URL(filename, dir), 'utf8'));
  }
  vi.stubEnv('JWT_SECRET', 'isolated-courier-jwt-secret-only-for-validation');
  vi.spyOn(identityDb, 'query').mockImplementation(async (sql, [id]) => ({ rows: [
    sql.includes('is_blocked') ? { is_blocked: false } : { role: id === admin.id ? 'admin' : 'user' }
  ] }));
  adminHeaders = { authorization: 'Bearer ' + generateAccessToken(admin) };
  app = Fastify();
  app.addHook('onRoute', createAdminRouteGuard(requireAdmin));
  await app.register(registerAdmin, { database: db, telegramConfig: config });
  registerTelegramWebhook(app, { db, config, send });
  await app.ready();
  buyerApp = Fastify();
  await buyerApp.register(registerShop, { database: db, enabled: true, telegramConfig: config, contactLinks: contactLinks({}) });
  await buyerApp.ready();
});

beforeEach(async () => {
  send.mockReset().mockResolvedValue({ message_id: 100 });
  await pg.exec('TRUNCATE belgrade_shop_orders CASCADE');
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

it.each(['viber', 'telegram'])('returns the same private link on retry and saves %s as the preferred chat', async contactChannel => {
  const { rows: [product] } = await query('SELECT id, unit_price_rsd FROM belgrade_shop_products WHERE published AND orderable AND pickup_allowed LIMIT 1');
  const catalog = await buyerApp.inject({ method: 'GET', url: '/shop/belgrade/catalog' });
  expect(catalog.json().contactChannels).toContain(contactChannel);
  const payload = { requestId: randomUUID(), locale: 'ru', name: 'Customer', email: 'buyer@example.com',
    phone: contactChannel === 'telegram' ? '0600000000' : '+381600000000', fulfillment: 'pickup', contactConsent: true, contactChannel,
    expectedSubtotalRsd: product.unit_price_rsd, items: [{ id: product.id, quantity: 1 }] };
  const submit = () => buyerApp.inject({ method: 'POST', url: '/shop/belgrade/orders', payload });
  const created = await submit();
  expect(created.statusCode).toBe(201);
  const { orderNumber, trackingPath, telegramLink } = created.json();
  expect(telegramLink).toMatch(/^https:\/\/t\.me\/TestKitchenBot\?start=/);
  const token = trackingPath.split('#')[1];
  expect(token).not.toBe(payload.requestId);
  expect((await submit()).json()).toMatchObject({ orderNumber, trackingPath, telegramLink, contactChannel });
  const viewed = await buyerApp.inject({ method: 'POST', url: '/shop/belgrade/order-status', payload: { token } });
  expect(viewed.json()).toMatchObject({ orderNumber, contacts: { whatsapp: 'https://wa.me/380631666403', viber: 'https://viber.me/380631666403' } });
  const listed = await app.inject({ method: 'GET', url: ordersPath, headers: adminHeaders });
  expect(listed.json().orders[0]).toMatchObject({
    publicCode: orderNumber, contactChannel, trackingUrl: 'https://plate.voronova.online' + trackingPath
  });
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
  for (const key of ['name', 'email', 'phone', 'address', 'trackingToken', 'requestId']) expect(receipt.json()).not.toHaveProperty(key);
  expect((await view(randomUUID())).statusCode).toBe(404);

  const first = await propose(1);
  expect(first.statusCode).toBe(200);
  const version = first.json().version;
  expect((await view(guest.tracking_token)).json().scheduleOffer).toMatchObject({ version, start: '12:00', end: '14:00' });
  const sendEmail = vi.fn();
  const dispatch = createDispatcher({ database: db, channels: ['email'], sendEmail, sendTelegram: send });
  await dispatch();
  expect(sendEmail.mock.calls[0]?.[5]).toMatch(new RegExp('/belgrade/order.html#' + guest.tracking_token + '$'));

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
});

function hook(payload, secret = config.secret) {
  return app.inject({ method: 'POST', url: webhookPath, headers: { 'x-telegram-bot-api-secret-token': secret },
    payload: { update_id: ++updateId, ...payload } });
}

const chat = id => ({ type: 'private', id });
const incoming = (id, data) => ({ chat: chat(id), from: { id }, ...data });
const join = (id, link) => hook({ message: incoming(id, { text: '/start ' + new URL(link).searchParams.get('start') }) });

it('asks for the preferred delivery window after the Telegram order receipt and shows the answer in admin', async () => {
  const guest = await order({ status: 'pending_confirmation', chat: null });
  await join(301, buyerLink(guest, guest.request_id, config));
  const notify = vi.fn();
  const dispatch = createDispatcher({ database: db, channels: ['buyer_telegram', 'buyer_delivery_preference'], sendTelegram: notify });
  await dispatch();
  expect(notify).toHaveBeenCalledExactlyOnceWith('301', expect.stringContaining('Ваш заказ получен и ожидает подтверждения.'));
  await dispatch();
  expect(notify).toHaveBeenLastCalledWith('301', expect.stringContaining('В какое время вам удобнее принять доставку?'), {
    inline_keyboard: [
      [{ text: '08:00–15:00', callback_data: `bgpref:first:${guest.id}` }],
      [{ text: '15:00–22:00', callback_data: `bgpref:second:${guest.id}` }],
      [{ text: 'Любое время', callback_data: `bgpref:any:${guest.id}` }]
    ]
  });
  const choose = (from, preference) => hook({ callback_query: {
    id: 'preference-click', from: { id: from, language_code: 'ru' }, message: { chat: chat(from), message_id: 20 },
    data: `bgpref:${preference}:${guest.id}`
  } });
  await choose(302, 'first');
  expect(send).not.toHaveBeenCalled();
  expect((await choose(301, 'second')).json().text).toContain('Учтём ваше пожелание');
  await choose(301, 'first');
  expect(send).toHaveBeenLastCalledWith('editMessageText', expect.objectContaining({
    text: expect.stringContaining('15:00–22:00'), reply_markup: { inline_keyboard: [] }
  }));
  const listed = await app.inject({ url: ordersPath + '?order=' + guest.id, headers: adminHeaders });
  expect(listed.json().orders[0]).toMatchObject({ deliveryPreference: 'second', version: guest.version, canChooseDeliveryPreference: false });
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
    guest.public_code + '-' + (guest.version + 1), 'ru', expect.stringContaining('/belgrade/order.html#'));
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

it('negotiates several Telegram time offers and closes the buttons with the recorded answer', async () => {
  const guest = await order({ status: 'pending_confirmation' });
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
  expect(deliver).toHaveBeenLastCalledWith('301', 'Доставка · 15 июня 2099 г. · 12:00–18:00 (по Белграду)\nПодходит ли вам это время получения?', {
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
  expect((await respond('15.06.2099 14:30', 100, 302)).json()).toEqual({ ok: true });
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
  expect((await respond('15.06.2099 15:30', 100)).json().text).toBe('Это предложение больше недоступно.');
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
  expect((await button(401, 'track', other.id)).json().text).toContain('другого заказа');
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
