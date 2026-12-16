const { createHmac, randomUUID, timingSafeEqual } = require('node:crypto');
const { respondToSchedule, scheduleTimePattern, deliveryHours, withinDeliveryHours,
  deliveryPreferenceAvailable, saveDeliveryPreference, deliveryDateRequired, openDeliveryDates, openEmailAvailability,
  enqueueDeliveryDates, enqueueDeliveryPreference, saveDeliveryDate, timeWindowMinutes, deliveryPreferenceWindow,
  twoHourEnd, scheduleAlternativeStarts } = require('./belgrade-schedule');
const { trackingUrl, orderProductName } = require('./belgrade-order-tracking');
const { handleCourierUpdate, closeCourierTracking } = require('./belgrade-courier');
const preferenceRanges = { first: `${deliveryHours.start}–${deliveryHours.split}`, second: `${deliveryHours.split}–${deliveryHours.end}` };
const kitchenContact = 'https://t.me/VoronovaKitchen_Belgrade';

const copy = {
  ru: {
    title: 'Заказ №', pending_confirmation: 'Ваш заказ получен и ожидает подтверждения.',
    confirmed: 'Ваш заказ подтверждён.', completed: 'Ваш заказ выдан.',
    cancelled: 'Ваш заказ отменён. Спасибо, что выбрали нашу кухню! Будем рады приготовить для вас в другой раз.',
    courierHandover: 'Курьер отметил, что заказ доставлен. Спасибо, что заказали у нас! Если вы не получили заказ или с ним что-то не так, напишите нам.',
    handoverContact: 'Написать нам', viewOrder: 'Открыть заказ',
    datePrompt: 'Выберите дату доставки.', dateSaved: 'Дата доставки',
    dateNext: 'Теперь выберите первую или вторую половину дня в следующем сообщении.',
    dateUnavailable: 'Этот вариант даты больше недоступен. Проверьте последнее сообщение или откройте страницу заказа.',
    exactTimePrompt: 'Какое время вам подойдёт? Отправьте время по Белграду, например 18:00.',
    exactTimeFormat: 'Введите только время, например 18:00.',
    windowPrompt: (duration, example, dotted) =>
      `Предложите интервал такой же длительности (${duration}). Напишите начало и конец через дефис, например ${dotted} или ${example}.`,
    withinHalf: ({ start, end }) => `Весь интервал должен быть в пределах выбранной половины дня: ${start}–${end} по Белграду.`,
    exactTimeSent: 'Ваше время отправлено на согласование. Скоро ответим здесь.',
    courierUpdates: 'Здесь появится геопозиция курьера или сообщение, что он будет у вас примерно через 15 минут.',
    preferencePrompt: 'В какое время вам удобнее принять доставку? Время по Белграду.',
    preferenceHalves: { first: 'Первая половина дня', second: 'Вторая половина дня' },
    preferenceSaved: 'Спасибо! Учтём ваше пожелание, когда предложим интервал доставки.',
    preferenceUnavailable: 'Этот выбор больше недоступен. Проверьте последнее сообщение или откройте страницу заказа.',
    trackingStarted: 'Уведомления об этом заказе подключены. Обновления будут приходить сюда.',
    trackingStopped: 'Уведомления о ваших заказах в Telegram отключены. Статус можно проверить по ссылке на заказ.',
    trackingLinkUnavailable: 'Эта ссылка не открыла заказ. Проверьте статус по ссылке на заказ или напишите нам.',
    trackingLinkNeeded: 'Чтобы получать уведомления, откройте бота по ссылке из вашего заказа. Если у вас вопрос, напишите нам.',
    useOrderButtons: 'Для выбора даты, половины дня или времени используйте кнопки в последнем сообщении по вашему заказу.',
    useScheduleButtons: 'Откройте последнее предложение времени. Нажмите «Подходит» или «Предложить другое время».',
    preferenceAny: 'Любое время',
    preferenceEmail: 'На странице заказа можно указать, в какое время вам удобнее принять доставку.',
    items: 'Сумма товаров', total: 'Итого', pendingFee: 'стоимость уточняется',
    offer: 'Рассчитали стоимость доставки. Подходит ли вам предложенная сумма?',
    offerTitle: 'Согласование доставки',
    offerContact: 'Напишите нам в Telegram, чтобы подтвердить сумму: https://t.me/+380631666403',
    schedule: 'Дата и время получения (Белград)', pickup: 'Самовывоз', delivery: 'Доставка',
    pickupAddress: 'Адрес самовывоза: Белград, Савски-Венац, ул. Сараевская, д. 36.',
    pickupReminder: 'Пожалуйста, напишите нам за час до приезда, во сколько вы будете. Так мы успеем подготовить заказ к выдаче.',
    scheduleQuestion: 'Подходит ли вам это время получения?',
    scheduleFee: fee => `Доставка стоит ${fee} RSD. Подтверждая интервал или предлагая другой, вы соглашаетесь с этой стоимостью.`,
    deliveryWindowQuestion: 'Подходит ли вам этот интервал доставки?',
    scheduleYes: 'Подходит', scheduleNo: 'Предложить другое время',
    schedulePrompt: 'Укажите дату в формате ДД.ММ.ГГГГ и время по Белграду. Например, 18:00 или 18.00–19.00.',
    scheduleRetry: 'Отправьте исправленное время ответом на исходный запрос.',
    scheduleChooseOrder: 'У вас несколько заказов на согласовании. Ответьте на сообщение, в котором мы попросили время для нужного заказа.',
    scheduleAlreadyProposed: 'Мы уже получили ваше предыдущее предложение. Проверим его и ответим здесь.',
    scheduleZone: 'по Белграду',
    scheduleErrors: {
      format: 'Не удалось прочитать дату или время.', date: 'Такой даты нет в календаре.',
      window: 'Конец интервала должен быть позже начала.', past: 'Это время уже прошло по Белграду. Укажите более позднее время.',
      deliveryHours: `Доставка доступна с ${deliveryHours.start} до ${deliveryHours.end} по Белграду.`
    },
    scheduleResults: {
      accepted: 'Спасибо! Время согласовано, заказ подтверждён.',
      declined: 'Вы уже запросили другое время.',
      awaiting_buyer_time: 'Вы выбрали «Предложить другое время».',
      buyer_proposed: 'Спасибо, получили ваше время! Сейчас всё проверим и ответим здесь.',
      buyer_accepted: 'Предложенное вами время согласовано, заказ подтверждён.',
      unavailable: 'Это предложение больше недоступно. Проверьте последнее сообщение или откройте страницу заказа.'
    },
    telegramClosing: {
      pending_confirmation: 'Спасибо за заказ! Напишем здесь, когда подтвердим детали.',
      confirmed: 'Спасибо, что выбрали нашу кухню! До встречи.',
      completed: 'Спасибо за заказ и приятного аппетита! Будем рады приготовить для вас снова.'
    }
  },
  'sr-Latn': {
    title: 'Porudžbina br. ', pending_confirmation: 'Vaša porudžbina je primljena i čeka potvrdu.',
    confirmed: 'Vaša porudžbina je potvrđena.', completed: 'Vaša porudžbina je preuzeta.',
    cancelled: 'Vaša porudžbina je otkazana. Hvala što ste izabrali našu kuhinju! Rado ćemo kuvati za vas drugom prilikom.',
    courierHandover: 'Kurir je označio da je porudžbina dostavljena. Hvala što ste poručili kod nas! Ako niste primili porudžbinu ili nešto nije u redu, pišite nam.',
    handoverContact: 'Pišite nam', viewOrder: 'Otvori porudžbinu',
    datePrompt: 'Izaberite datum dostave.', dateSaved: 'Datum dostave',
    dateNext: 'Sada izaberite prvi ili drugi deo dana u sledećoj poruci.',
    dateUnavailable: 'Ovaj datum više nije dostupan. Proverite poslednju poruku ili stranicu porudžbine.',
    exactTimePrompt: 'Koje vam vreme odgovara? Pošaljite vreme po Beogradu, na primer 18:00.',
    exactTimeFormat: 'Unesite samo vreme, na primer 18:00.',
    windowPrompt: (duration, example, dotted) => `Predložite interval istog trajanja (${duration}). Razdvojite početak i kraj crticom, na primer ${dotted} ili ${example}.`,
    withinHalf: ({ start, end }) => `Ceo interval mora biti u izabranom delu dana: ${start}–${end} po beogradskom vremenu.`,
    exactTimeSent: 'Vaš predlog vremena je poslat na potvrdu. Uskoro ćemo vam se javiti ovde.',
    courierUpdates: 'Ovde ćemo vam poslati lokaciju kurira ili poruku da stiže za oko 15 minuta.',
    preferencePrompt: 'Kada vam više odgovara dostava? Vreme je po Beogradu.',
    preferenceHalves: { first: 'Prvi deo dana', second: 'Drugi deo dana' },
    preferenceSaved: 'Hvala! Predložićemo interval dostave prema vašem izboru.',
    preferenceUnavailable: 'Ovaj izbor više nije dostupan. Proverite poslednju poruku ili stranicu porudžbine.',
    trackingStarted: 'Obaveštenja za ovu porudžbinu su uključena. Stizaće vam ovde.',
    trackingStopped: 'Telegram obaveštenja o porudžbinama su isključena. Status možete proveriti preko linka za porudžbinu.',
    trackingLinkUnavailable: 'Preko ovog linka nismo mogli da otvorimo porudžbinu. Proverite status na stranici porudžbine ili nam pišite.',
    trackingLinkNeeded: 'Za obaveštenja otvorite bot preko linka iz porudžbine. Ako imate pitanje, pišite nam.',
    useOrderButtons: 'Za izbor datuma, dela dana ili termina koristite dugmad u poslednjoj poruci za vašu porudžbinu.',
    useScheduleButtons: 'Otvorite poslednji predlog termina. Izaberite „Odgovara mi“ ili „Predloži drugi termin“.',
    preferenceAny: 'Bilo koje vreme',
    preferenceEmail: 'Na stranici porudžbine možete izabrati vreme koje vam odgovara za dostavu.',
    items: 'Cena proizvoda', total: 'Ukupno', pendingFee: 'cena će biti potvrđena',
    offer: 'Izračunali smo cenu dostave. Da li vam odgovara predloženi iznos?',
    offerTitle: 'Dogovor o dostavi',
    offerContact: 'Pišite nam na Telegramu da potvrdite iznos: https://t.me/+380631666403',
    schedule: 'Datum i vreme preuzimanja (Beograd)', pickup: 'Lično preuzimanje', delivery: 'Dostava',
    pickupAddress: 'Adresa za preuzimanje: Beograd, Savski venac, Sarajevska 36.',
    pickupReminder: 'Molimo vas da nam sat vremena pre dolaska javite kada planirate da preuzmete porudžbinu kako bismo je pripremili za preuzimanje.',
    scheduleQuestion: 'Da li vam odgovara ovaj termin?',
    scheduleFee: fee => `Dostava košta ${fee} RSD. Potvrdom ili predlaganjem drugog termina prihvatate ovu cenu.`,
    deliveryWindowQuestion: 'Da li vam odgovara ovaj interval dostave?',
    scheduleYes: 'Odgovara mi', scheduleNo: 'Predloži drugi termin',
    schedulePrompt: 'Unesite datum u formatu DD.MM.GGGG i vreme po Beogradu, na primer 18:00 ili 18.00–19.00.',
    scheduleRetry: 'Pošaljite ispravljeni termin kao odgovor na prvobitnu poruku.',
    scheduleChooseOrder: 'Imate više porudžbina za koje dogovaramo termin. Odgovorite na poruku za željenu porudžbinu.',
    scheduleAlreadyProposed: 'Već smo primili vaš prethodni predlog. Proverićemo ga i javiti vam se ovde.',
    scheduleZone: 'po Beogradu',
    scheduleErrors: {
      format: 'Nismo mogli da pročitamo datum ili vreme.', date: 'Taj datum ne postoji u kalendaru.',
      window: 'Kraj intervala mora biti posle početka.', past: 'To vreme je već prošlo po Beogradu. Unesite kasniji termin.',
      deliveryHours: `Dostava je dostupna od ${deliveryHours.start} do ${deliveryHours.end} po Beogradu.`
    },
    scheduleResults: {
      accepted: 'Hvala! Termin je dogovoren i porudžbina je potvrđena.',
      declined: 'Već ste zatražili drugi termin.',
      awaiting_buyer_time: 'Izabrali ste da predložite drugi termin.',
      buyer_proposed: 'Hvala, primili smo vaš predlog! Proverićemo da li nam termin odgovara i javiti vam se ovde.',
      buyer_accepted: 'Vaš termin je prihvaćen i porudžbina je potvrđena.',
      unavailable: 'Ovaj termin više nije dostupan. Proverite poslednju poruku ili stranicu porudžbine.'
    },
    telegramClosing: {
      pending_confirmation: 'Hvala na porudžbini! Javićemo vam ovde čim potvrdimo detalje.',
      confirmed: 'Hvala što ste izabrali našu kuhinju! Vidimo se.',
      completed: 'Hvala na porudžbini i prijatno! Rado ćemo ponovo kuvati za vas.'
    }
  },
  en: {
    title: 'Order #', pending_confirmation: 'Your order was received and is awaiting confirmation.',
    confirmed: 'Your order is confirmed.', completed: 'Your order has been handed over.',
    cancelled: 'Your order has been cancelled. Thank you for choosing our kitchen! We’d love to cook for you another time.',
    courierHandover: 'The courier marked your order as delivered. Thanks for ordering from us! If you haven’t received your order or something isn’t right, please message us.',
    handoverContact: 'Message us', viewOrder: 'Open order',
    datePrompt: 'Choose a delivery date.', dateSaved: 'Delivery date',
    dateNext: 'Now choose the first or second half of the day in the next message.',
    dateUnavailable: 'This date option is no longer available. Check the latest message or open your order page.',
    exactTimePrompt: 'What time works for you? Send a time in Belgrade time, for example 18:00.',
    exactTimeFormat: 'Enter only the time, for example 18:00.',
    windowPrompt: (duration, example, dotted) => `Suggest a window of the same length (${duration}). Separate the start and end with a hyphen, for example ${dotted} or ${example}.`,
    withinHalf: ({ start, end }) => `The entire window must fall within the part of the day you chose: ${start}–${end} Belgrade time.`,
    exactTimeSent: 'Your proposed time was sent for approval. We’ll reply here soon.',
    courierUpdates: 'You’ll see the courier’s location here or get a message when they’re about 15 minutes away.',
    preferencePrompt: 'Which time of day works best for delivery? Times are in Belgrade time.',
    preferenceHalves: { first: 'First half of the day', second: 'Second half of the day' },
    preferenceSaved: 'Thanks! We’ll suggest a delivery window based on your preference.',
    preferenceUnavailable: 'This option is no longer available. Check the latest message or open your order page.',
    trackingStarted: 'Notifications for this order are on. You’ll get updates here.',
    trackingStopped: 'Telegram notifications for your orders are off. Use your order link to check the status.',
    trackingLinkUnavailable: 'This link couldn’t open an order. Check your order page or message us.',
    trackingLinkNeeded: 'To receive updates, open the bot from your order link. If you have a question, message us.',
    useOrderButtons: 'Use the buttons in the latest message for your order to choose a date, part of the day, or time.',
    useScheduleButtons: 'Open the latest time offer and choose “Works for me” or “Suggest another time”.',
    preferenceAny: 'Any time',
    preferenceEmail: 'Open your order to tell us what time of day works best for delivery.',
    items: 'Items subtotal', total: 'Total', pendingFee: 'fee to be confirmed',
    offer: 'We’ve calculated the delivery fee. Does the proposed total work for you?',
    offerTitle: 'Delivery fee for approval',
    offerContact: 'Message us on Telegram to confirm the amount: https://t.me/+380631666403',
    schedule: 'Collection or delivery time (Belgrade)', pickup: 'Pickup', delivery: 'Delivery',
    pickupAddress: 'Pickup address: Sarajevska 36, Savski Venac, Belgrade.',
    pickupReminder: 'Please let us know your expected arrival time an hour before you come so we can have your order ready for pickup.',
    scheduleQuestion: 'Does this time work for you?',
    scheduleFee: fee => `Delivery costs ${fee} RSD. By confirming or suggesting another time, you agree to this fee.`,
    deliveryWindowQuestion: 'Does this delivery window work for you?',
    scheduleYes: 'Works for me', scheduleNo: 'Suggest another time',
    schedulePrompt: 'Enter the date as DD.MM.YYYY, followed by the time in Belgrade, for example 18:00 or 18.00–19.00.',
    scheduleRetry: 'Reply to the original prompt with the corrected time.',
    scheduleChooseOrder: 'You have more than one order awaiting a time. Reply to the message asking for a time for the order you want.',
    scheduleAlreadyProposed: 'We already received your earlier suggestion. We’ll check it and get back to you here.',
    scheduleZone: 'Belgrade time',
    scheduleErrors: {
      format: 'We couldn’t read the date or time.', date: 'That date doesn’t exist on the calendar.',
      window: 'The time range must end after it starts.', past: 'That time has already passed in Belgrade. Enter a later time.',
      deliveryHours: `Delivery is available from ${deliveryHours.start} to ${deliveryHours.end} Belgrade time.`
    },
    scheduleResults: {
      accepted: 'Thank you! The time is agreed and your order is confirmed.',
      declined: 'You already requested a different time.',
      awaiting_buyer_time: 'You chose to suggest another time.',
      buyer_proposed: 'Thanks, we got your suggested time! We’ll check whether it works and get back to you here.',
      buyer_accepted: 'Your proposed time was accepted and your order is confirmed.',
      unavailable: 'This offer is no longer available. Check the latest message or open your order page.'
    },
    telegramClosing: {
      pending_confirmation: "Thanks for your order! We'll message you here once we've confirmed the details.",
      confirmed: 'Thanks for choosing our kitchen! See you soon.',
      completed: "Thanks for your order! Enjoy your meal. We'd love to cook for you again."
    }
  }
};

function telegramConfig() {
  const token = process.env.BELGRADE_TELEGRAM_BOT_TOKEN || '';
  const secret = process.env.BELGRADE_TELEGRAM_WEBHOOK_SECRET || '';
  const username = process.env.BELGRADE_TELEGRAM_BOT_USERNAME || '';
  const adminChat = process.env.BELGRADE_TELEGRAM_ADMIN_CHAT_ID || '';
  const enabled = process.env.BELGRADE_NOTIFICATIONS_ENABLED === 'true';
  return {
    token, secret, username, adminChat,
    adminEnabled: enabled && Boolean(token) && /^-?\d{1,16}$/.test(adminChat),
    buyerEnabled: enabled && Boolean(token) && /^[A-Za-z0-9_-]{32,256}$/.test(secret) && /^[A-Za-z0-9_]{5,32}$/.test(username)
  };
}

/** Store the event alongside the order change. The worker only reads committed events. */
async function enqueue(client, orderId, channels) {
  await client.query(`INSERT INTO belgrade_shop_notifications
      (order_id, order_version, channel, order_status, delivery_fee_rsd, fulfillment_date, fulfillment_time, fulfillment_time_end, event_kind)
    SELECT o.id, o.version, channel, o.status,
      CASE WHEN o.status = 'pending_confirmation' THEN coalesce(o.delivery_offer_rsd, o.delivery_fee_rsd) ELSE o.delivery_fee_rsd END,
      o.fulfillment_date, o.fulfillment_time, o.fulfillment_time_end,
      CASE WHEN o.status = 'pending_confirmation' AND o.delivery_offer_rsd IS NOT NULL THEN 'delivery_offer' ELSE 'status' END
    FROM belgrade_shop_orders o CROSS JOIN unnest($2::text[]) AS channel
    WHERE o.id = $1 AND (channel NOT IN ('buyer_telegram', 'buyer_courier_telegram') OR o.telegram_chat_id IS NOT NULL)
    ON CONFLICT DO NOTHING`, [orderId, channels]);
}

function enqueueScheduleConfirmation(client, { id, fulfillment, telegramLinked }, buyerEnabled, channels = ['email', 'buyer_telegram']) {
  if (fulfillment === 'pickup') channels = [buyerEnabled && telegramLinked ? 'buyer_telegram' : 'email'];
  return enqueue(client, id, channels);
}

async function enqueueScheduleOffer(client, orderId, channels) {
  const result = await client.query(`INSERT INTO belgrade_shop_notifications
      (order_id, order_version, channel, order_status, delivery_fee_rsd, fulfillment_date, fulfillment_time, fulfillment_time_end, event_kind)
    SELECT o.id, o.version, channel, o.status, s.delivery_fee_rsd, s.fulfillment_date, s.fulfillment_time, s.fulfillment_time_end, 'schedule_offer'
    FROM belgrade_shop_orders o JOIN belgrade_shop_schedule_offers s ON s.order_id=o.id AND s.order_version=o.version
    CROSS JOIN unnest($2::text[]) AS channel
    WHERE o.id=$1 AND o.status='pending_confirmation' AND s.state='pending'
      AND ((s.fulfillment_date + s.fulfillment_time) AT TIME ZONE 'Europe/Belgrade') > now()
    ON CONFLICT DO NOTHING RETURNING channel`, [orderId, channels]);
  return result.rows.length > 0;
}

function signature(orderId, requestId, secret) {
  return createHmac('sha256', secret).update('belgrade-order:' + orderId + ':' + requestId).digest('base64url');
}

function equalSecret(left, right) {
  if (typeof left !== 'string' || typeof right !== 'string') return false;
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

function buyerLink(order, requestId, config = telegramConfig()) {
  if (!config.buyerEnabled || order.telegram_chat_id || order.telegram_linked_at ||
      Date.now() - new Date(order.created_at).getTime() > 48 * 60 * 60 * 1000) return undefined;
  const start = order.public_code + '_' + signature(order.id, requestId, config.secret);
  return 'https://t.me/' + config.username + '?start=' + start;
}

function registerTelegramWebhook(fastify, { db, config, send = (method, body) => telegramRequest(config.token, method, body) }) {
  const handoverChannels = config.adminEnabled ? ['admin_courier_telegram', 'buyer_courier_telegram'] : ['buyer_courier_telegram'];
  const enqueueHandover = (client, id) => enqueue(client, id, handoverChannels);
  fastify.post('/shop/belgrade/telegram/webhook', { bodyLimit: 64 * 1024 }, async (request, reply) => {
    if (!config.buyerEnabled) return reply.code(404).send();
    if (!equalSecret(request.headers['x-telegram-bot-api-secret-token'], config.secret)) {
      return reply.code(401).send();
    }
    const courierResult = await handleCourierUpdate(db, request.body, send, enqueueHandover);
    if (courierResult) return courierResult;
    if (request.body?.callback_query) {
      const callback = request.body.callback_query;
      if (typeof callback.data !== 'string') return unavailableCallback(callback);
      if (callback.data.startsWith('bgdate:')) return deliveryDateCallback(db, callback, send);
      if (callback.data.startsWith('bgpref:')) return deliveryPreferenceCallback(db, callback, send);
      if (callback.data.startsWith('bgday:')) return deliveryDayCallback(db, callback, send);
      return scheduleCallback(db, callback, send);
    }
    const edited = !request.body?.message && Boolean(request.body?.edited_message);
    const message = request.body?.message ?? request.body?.edited_message;
    if (message?.chat?.type !== 'private' || !Number.isSafeInteger(message.chat.id) || message.chat.id <= 0 ||
        message.from?.id !== message.chat.id) return { ok: true };

    const chatId = String(message.chat.id);
    const value = typeof message.text === 'string' ? message.text.trim() : '';
    const text = copy[telegramLocale(message.from)];
    if (edited) return scheduleReply(db, chatId, message);
    if (value === '/stop') {
      const client = await db.pool.connect();
      try {
        await client.query('BEGIN');
        const { rows } = await client.query(`UPDATE belgrade_shop_orders SET telegram_chat_id = NULL, telegram_username = NULL
          WHERE telegram_chat_id = $1 RETURNING id, status, locale, delivery_email_availability IS NOT NULL AS shared_scheduling`, [chatId]);
        for (const order of rows.filter(order => order.shared_scheduling && order.status === 'pending_confirmation')) {
          if (!await enqueueScheduleOffer(client, order.id, ['email'])) await enqueueDeliveryDates(client, order.id, false);
        }
        await client.query('COMMIT');
        const responseCopy = rows.length === 1 ? copy[rows[0].locale] : text;
        return buyerMessage(chatId, responseCopy.trackingStopped, responseCopy);
      } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        throw error;
      } finally {
        client.release();
      }
    }
    const match = /^\/start (BG-[0-9A-F]{6}(?:[0-9A-F]{6})?|[1-9][0-9]{0,17})_([A-Za-z0-9_-]{43})$/.exec(value);
    if (!match) {
      if (value.startsWith('/start ')) return buyerMessage(chatId, text.trackingLinkUnavailable, text);
      if (value === '/start' || value === '/help') return buyerGuidance(db, chatId, message.from);
      return scheduleReply(db, chatId, message);
    }
    const [, reference, supplied] = match;
    const column = reference.startsWith('BG-') ? 'public_code' : 'id';
    const username = /^[A-Za-z0-9_]{5,32}$/.test(message.from.username ?? '') ? message.from.username : null;
    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');
      const { rows: [order] } = await client.query(`SELECT id, request_id, locale, tracking_token, telegram_chat_id
        FROM belgrade_shop_orders WHERE ${column} = $1 AND (telegram_chat_id=$2 OR
          (telegram_chat_id IS NULL AND telegram_linked_at IS NULL AND created_at > now() - interval '48 hours'))
        FOR UPDATE`, [reference, chatId]);
      const linked = order && equalSecret(supplied, signature(order.id, order.request_id, config.secret));
      if (linked && !order.telegram_chat_id) {
        await client.query(`UPDATE belgrade_shop_orders SET telegram_chat_id = $2, telegram_username = $3,
          telegram_linked_at = now() WHERE id = $1`, [order.id, chatId, username]);
        if (!await enqueueScheduleOffer(client, order.id, ['buyer_telegram'])) {
          await enqueue(client, order.id, ['buyer_telegram']);
          await enqueueDeliveryDates(client, order.id);
          await enqueueDeliveryPreference(client, order.id);
        }
      }
      await client.query('COMMIT');
      if (!linked) return buyerMessage(chatId, text.trackingLinkUnavailable, text);
      const responseCopy = copy[order.locale];
      return buyerMessage(chatId, responseCopy.trackingStarted, responseCopy, order.tracking_token);
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  });
}

function privateCallbackChatId(callback) {
  const { chat, message_id: messageId } = callback.message ?? {};
  if (chat?.type === 'private' && Number.isSafeInteger(chat.id) && chat.id > 0 && callback.from?.id === chat.id &&
      Number.isSafeInteger(messageId) && messageId > 0) return String(chat.id);
}

async function editCallbackMessage(send, callback, chatId, text) {
  try {
    await send('editMessageText', {
      chat_id: chatId, message_id: callback.message.message_id, text, reply_markup: { inline_keyboard: [] }
    });
  } catch (error) {
    if (!error.telegramUnchanged) {
      if (error.telegramStatus === 400 || error.telegramStatus === 403) return false;
      throw error;
    }
  }
  return true;
}

function telegramLocale(sender) {
  return { ru: 'ru', sr: 'sr-Latn' }[sender?.language_code?.split('-')[0]] ?? 'en';
}

function buyerMessage(chatId, message, text, trackingToken) {
  const buttons = [{ text: text.handoverContact, url: kitchenContact }];
  if (trackingToken) buttons.unshift({ text: text.viewOrder, url: trackingUrl(trackingToken) });
  return { method: 'sendMessage', chat_id: chatId, text: message, reply_markup: { inline_keyboard: [buttons] } };
}

function orderButton(row, text) {
  return { text: text.viewOrder, url: trackingUrl(row.tracking_token) };
}

function telegramDeliveryDays(row, text) {
  const buttons = Object.entries(row.email_availability).sort().flatMap(([date, periods]) =>
    periods.map(period => [{
      text: numericDate(date) + ' · ' + preferenceRanges[period],
      callback_data: `bgday:${row.order_id}:${row.delivery_dates_version}:${date}:${period}`
    }]));
  const localized = emailSchedulingCopy[row.locale];
  return {
    text: [text.title + row.public_code, localized.botDatesIntro, text.scheduleZone].join('\n'),
    markup: { inline_keyboard: [...buttons, [orderButton(row, text)]] }
  };
}

function telegramScheduleOffer(row, text) {
  const shared = row.email_scheduling;
  const callbackData = action => ['bgtime', action, row.order_id, row.order_version].join(':');
  const lines = [text[row.fulfillment] + ' · ' + (shared ?
    emailDate(row.fulfillment_date, row.locale, true) + ' (' + text.scheduleZone + ')' : localizedScheduleWindow(row, text)),
  shared ? emailSchedulingCopy[row.locale].windows : scheduleQuestion(row, text)];
  if (row.delivery_fee_source === 'manual') lines.push(text.scheduleFee(row.delivery_fee_rsd));
  const windows = shared ? [
    ...(row.alternative_starts ?? []).map(start => [start, twoHourEnd(start)]),
    [row.fulfillment_time, row.fulfillment_time_end]
  ].map(([start, end]) => [{
    text: emailSchedulingCopy[row.locale].accept + ' ' + start + '–' + end,
    callback_data: callbackData(start.replace(':', ''))
  }]) : [[{ text: text.scheduleYes, callback_data: callbackData('yes') }]];
  const other = { text: shared ? emailSchedulingCopy[row.locale].counter : text.scheduleNo, callback_data: callbackData('no') };
  const buttons = shared ? [...windows, [other, orderButton(row, text)]] : [[...windows[0], other]];
  return { text: lines.join('\n'), markup: { inline_keyboard: buttons } };
}

function unavailableCallback(callback) {
  if (typeof callback.id !== 'string') return { ok: true };
  return { method: 'answerCallbackQuery', callback_query_id: callback.id, show_alert: true,
    text: copy[telegramLocale(callback.from)].scheduleResults.unavailable };
}

function numericDate(date) {
  return date.split('-').reverse().join('.');
}

function counterWindowPrompt(locale, minutes, bounds) {
  const units = [[Math.floor(minutes / 60), 'hour'], [minutes % 60, 'minute']];
  const duration = units.filter(([value]) => value).map(([value, unit]) =>
    new Intl.NumberFormat(locale, { style: 'unit', unit, unitDisplay: 'long' }).format(value)).join(' ');
  const time = value => [Math.floor(value / 60), value % 60].map(part => String(part).padStart(2, '0')).join(':');
  const latestStart = Number(bounds.end.slice(0, 2)) * 60 - minutes;
  const sampleStart = bounds.start === deliveryHours.split ? 18 * 60 : 11 * 60;
  const start = Math.min(sampleStart, latestStart);
  const end = start + minutes;
  const example = `${time(start)}-${time(end)}`;
  const text = copy[locale];
  return [text.windowPrompt(duration, example, example.replaceAll(':', '.')), text.withinHalf(bounds)].join('\n');
}

function deliveryCounterPrompt(locale, bounds) {
  return [emailSchedulingCopy[locale].counterPrompt, copy[locale].withinHalf(bounds)].join('\n');
}

async function deliveryDateCallback(db, callback, send) {
  const match = /^bgdate:([1-9][0-9]{0,17}):([1-9][0-9]{0,9}):([0-9]{4}-[0-9]{2}-[0-9]{2})$/.exec(callback.data);
  if (typeof callback.id !== 'string' || !match) return unavailableCallback(callback);
  const [, id, rawVersion, date] = match;
  const chatId = privateCallbackChatId(callback);
  const order = chatId ? await saveDeliveryDate(db, { id, chatId, date, offerVersion: Number(rawVersion) }) : null;
  const text = copy[order?.locale ?? telegramLocale(callback.from)];
  const selected = order?.delivery_selected_date ?? order?.selectedDate;
  const feedback = selected ? `${text.dateSaved} · ${numericDate(selected)}` : text.dateUnavailable;
  const edited = order?.delivery_selected_date && await editCallbackMessage(send, callback, chatId,
    feedback + '\n' + (order.delivery_preference ? text.preferenceSaved : text.dateNext));
  return { method: 'answerCallbackQuery', callback_query_id: callback.id, text: feedback, show_alert: !edited };
}

async function deliveryPreferenceCallback(db, callback, send) {
  const match = /^bgpref:(first|second|any):([1-9][0-9]{0,17})(?::([0-9]{4}-[0-9]{2}-[0-9]{2}))?$/.exec(callback.data);
  if (typeof callback.id !== 'string' || !match) return unavailableCallback(callback);
  const [, preference, id, date] = match;
  const chatId = privateCallbackChatId(callback);
  const order = chatId ? await saveDeliveryPreference(db, { id, chatId, preference, date }) : null;
  const text = copy[order?.locale ?? telegramLocale(callback.from)];
  const feedback = order?.delivery_preference ? text.preferenceSaved : text.preferenceUnavailable;
  let edited = false;
  if (order?.delivery_preference) {
    const selected = preferenceRanges[order.delivery_preference] ?? text.preferenceAny;
    edited = await editCallbackMessage(send, callback, chatId, selected + '\n' + feedback);
  }
  return { method: 'answerCallbackQuery', callback_query_id: callback.id, text: feedback, show_alert: !edited };
}

async function deliveryDayCallback(db, callback, send) {
  const match = /^bgday:([1-9][0-9]{0,17}):([1-9][0-9]{0,9}):([0-9]{4}-[0-9]{2}-[0-9]{2}):(first|second)$/.exec(callback.data);
  if (typeof callback.id !== 'string' || !match) return unavailableCallback(callback);
  const [, id, rawVersion, date, preference] = match;
  const chatId = privateCallbackChatId(callback);
  const offerVersion = Number(rawVersion);
  const order = chatId && offerVersion <= 2147483647
    ? await saveDeliveryPreference(db, { id, chatId, date, preference, offerVersion }) : null;
  const locale = order?.locale ?? telegramLocale(callback.from);
  const text = copy[locale];
  const saved = Boolean(order?.delivery_preference);
  const feedback = saved ? text.preferenceSaved : text.dateUnavailable;
  const edited = saved && await editCallbackMessage(send, callback, chatId,
    [numericDate(date) + ' · ' + preferenceRanges[preference] + ' (' + text.scheduleZone + ')',
      emailSchedulingCopy[locale].preferenceSaved].join('\n'));
  return { method: 'answerCallbackQuery', callback_query_id: callback.id, text: feedback, show_alert: !edited };
}

async function scheduleCallback(db, callback, send) {
  const match = /^bgtime:(yes|no|[0-9]{4}):([1-9][0-9]{0,17}):([1-9][0-9]{0,9})$/.exec(callback.data ?? '');
  if (typeof callback.id !== 'string' || !match) return unavailableCallback(callback);
  const [, action, id, rawVersion] = match;
  const chatId = privateCallbackChatId(callback);
  const version = Number(rawVersion);
  let result = { outcome: 'unavailable' };
  let edited = false;
  if (chatId && version <= 2147483647) {
    const selectedStart = action.length === 4 ? action.slice(0, 2) + ':' + action.slice(2) : undefined;
    result = await recordTelegramSchedule(db, { id, version, chatId, accept: action !== 'no', selectedStart,
      promptBuyer: action === 'no' ? async (locale, fulfillment, fixedDate, windowMinutes, bounds, agreementFee, shared) => {
        const text = copy[locale];
        const instruction = shared ? deliveryCounterPrompt(locale, bounds) : windowMinutes ?
          counterWindowPrompt(locale, windowMinutes, bounds) : text.exactTimePrompt;
        const prompt = await send('sendMessage', {
          chat_id: chatId, text: [fixedDate ? `${text.dateSaved} · ${numericDate(fixedDate)}\n${instruction}` : text.schedulePrompt,
            ...(fulfillment === 'delivery' && !windowMinutes ? [bounds ? text.withinHalf(bounds) : text.scheduleErrors.deliveryHours] : []),
            ...(agreementFee === null ? [] : [text.scheduleFee(agreementFee)])].join('\n'),
          reply_markup: { force_reply: true },
          reply_parameters: { message_id: callback.message.message_id, allow_sending_without_reply: true }
        });
        if (!Number.isSafeInteger(prompt?.message_id) || prompt.message_id <= 0) throw new Error('Telegram schedule prompt was not created');
        return prompt.message_id;
      } : undefined
    });
    if (result.outcome === 'outside_delivery_hours') {
      return { method: 'answerCallbackQuery', callback_query_id: callback.id,
        text: copy[result.locale].scheduleErrors.deliveryHours, show_alert: true };
    }
    if (result.outcome === 'invalid_time') return unavailableCallback(callback);
    if (result.found) {
      const text = copy[result.locale];
      const feedback = text.scheduleResults[result.outcome];
      const time = result.start + (result.end ? '–' + result.end : '');
      edited = await editCallbackMessage(send, callback, chatId, result.outcome === 'accepted' && result.fixedDate ?
        [feedback, `${text.delivery} · ${numericDate(result.fixedDate)} · ${time} (${text.scheduleZone})`, text.courierUpdates].join('\n') : feedback);
    }
  }
  return { method: 'answerCallbackQuery', callback_query_id: callback.id,
    text: copy[result.locale ?? telegramLocale(callback.from)].scheduleResults[result.outcome], show_alert: !edited };
}

const telegramTimePattern = scheduleTimePattern('[:.]');
const replyTime = new RegExp('^(\\d{2})\\.(\\d{2})\\.(\\d{4})\\s+(' + telegramTimePattern +
  ')(?:\\s*[-–—]\\s*(' + telegramTimePattern + '))?$');

const clockTime = '(?:[0-9]|[01][0-9]|2[0-3])[:.][0-5][0-9]';
const timeReply = new RegExp(`^(?:(?:с|od|from)\\s+)?(${clockTime})(?:\\s*(?:[-–—]|\\s(?:до|do|to)\\s)\\s*(${clockTime}))?$`, 'iu');
const normalizeClock = value => value?.replace('.', ':').padStart(5, '0');

async function buyerGuidance(db, chatId, sender) {
  const { rows: [order, other] } = await db.query(`SELECT o.locale, o.status, o.public_code, o.tracking_token,
      o.id AS order_id, o.version AS order_version, o.fulfillment, o.delivery_fee_source,
      o.delivery_email_availability IS NOT NULL AS email_scheduling, ${openEmailAvailability} AS email_availability,
      o.delivery_dates_version, cardinality(${openDeliveryDates}) AS open_dates, o.delivery_preference,
      o.delivery_selected_date::text, o.delivery_selected_date=ANY(${openDeliveryDates}) AS selected_date_open,
      o.fulfillment_date::text, left(o.fulfillment_time::text,5) AS fulfillment_time,
      left(o.fulfillment_time_end::text,5) AS fulfillment_time_end,
      s.state AS schedule_state, s.time_only, s.telegram_prompt_message_id,
      s.fulfillment_date::text AS offer_date, left(s.fulfillment_time::text,5) AS offer_start,
      left(s.fulfillment_time_end::text,5) AS offer_end,
      ${scheduleAlternativeStarts('s', true)} AS alternative_starts,
      CASE WHEN s.record_delivery_agreement THEN s.delivery_fee_rsd END AS agreement_fee
    FROM belgrade_shop_orders o
    LEFT JOIN belgrade_shop_schedule_offers s ON s.order_id=o.id AND o.status='pending_confirmation' AND (
      (s.order_version=o.version AND s.state='pending' AND (s.telegram_prompt_message_id IS NOT NULL OR
        ((s.fulfillment_date + s.fulfillment_time) AT TIME ZONE 'Europe/Belgrade') > now()))
      OR (s.order_version=o.version-1 AND s.state='buyer_proposed'))
    WHERE o.telegram_chat_id=$1
    ORDER BY (o.status='pending_confirmation') DESC, o.id DESC LIMIT 2`, [chatId]);
  const text = copy[order?.locale ?? telegramLocale(sender)];
  if (!order) return buyerMessage(chatId, text.trackingLinkNeeded, text);
  if (order.status === 'pending_confirmation' && other?.status === 'pending_confirmation') {
    return buyerMessage(chatId, text.useOrderButtons, text);
  }
  let feedback = text[order.status];
  if (order.status === 'pending_confirmation') {
    if (order.schedule_state === 'buyer_proposed') feedback = text.scheduleAlreadyProposed;
    else if (order.telegram_prompt_message_id) {
      const minutes = order.time_only && timeWindowMinutes(order.offer_start, order.offer_end);
      feedback = order.email_scheduling ? deliveryCounterPrompt(order.locale, deliveryPreferenceWindow(order.delivery_preference)) :
        minutes ? counterWindowPrompt(order.locale, minutes, deliveryPreferenceWindow(order.delivery_preference)) :
        order.time_only ? text.exactTimePrompt : text.schedulePrompt;
      if (order.agreement_fee !== null) feedback += '\n' + text.scheduleFee(order.agreement_fee);
    }
    else if (order.email_scheduling && order.schedule_state === 'pending') {
      const offer = telegramScheduleOffer({ ...order, fulfillment_date: order.offer_date,
        fulfillment_time: order.offer_start, fulfillment_time_end: order.offer_end, delivery_fee_rsd: order.agreement_fee }, text);
      return { method: 'sendMessage', chat_id: chatId, text: offer.text, reply_markup: offer.markup };
    }
    else if (order.schedule_state === 'pending') feedback = text.useScheduleButtons;
    else if (order.delivery_selected_date && !order.selected_date_open) feedback = text.dateUnavailable;
    else if (order.delivery_preference) feedback = text.preferenceSaved;
    else if (order.delivery_selected_date) feedback = text.preferencePrompt + '\n' + text.useOrderButtons;
    else if (order.email_scheduling && Object.keys(order.email_availability).length) {
      const dates = telegramDeliveryDays(order, text);
      return { method: 'sendMessage', chat_id: chatId, text: dates.text, reply_markup: dates.markup };
    }
    else if (order.email_scheduling && order.delivery_dates_version) feedback = text.dateUnavailable;
    else if (order.delivery_dates_version) feedback = order.open_dates
      ? text.datePrompt + '\n' + text.useOrderButtons : text.dateUnavailable;
    else feedback += '\n' + text.telegramClosing.pending_confirmation;
  } else if (order.status === 'confirmed' && order.fulfillment_date && order.fulfillment_time) {
    feedback += '\n' + text.schedule + ' · ' + scheduleWindow(order);
  }
  return buyerMessage(chatId, text.title + order.public_code + '\n' + feedback, text, order.tracking_token);
}

async function scheduleReply(db, chatId, message) {
  let promptMessageId = message.reply_to_message?.message_id;
  const value = typeof message.text === 'string' ? message.text.trim() : '';
  const match = replyTime.exec(value);
  const datedCounter = match ? {
    date: `${match[3]}-${match[2]}-${match[1]}`, start: match[4].replace('.', ':'), end: match[5]?.replace('.', ':')
  } : {};
  const times = timeReply.exec(value);
  const counter = timeOnly => timeOnly ? { start: normalizeClock(times?.[1]), end: normalizeClock(times?.[2]) } : datedCounter;
  let result = Number.isSafeInteger(promptMessageId) && promptMessageId > 0
    ? await recordTelegramSchedule(db, { chatId, promptMessageId, counter }) : null;
  if (!result?.found) {
    if (!Number.isSafeInteger(message.message_id) || message.message_id <= 0) {
      return buyerGuidance(db, chatId, message.from);
    }
    const { rows: prompts } = await db.query(`SELECT s.telegram_prompt_message_id, o.locale
      FROM belgrade_shop_orders o JOIN belgrade_shop_schedule_offers s ON s.order_id=o.id AND s.order_version=o.version
      WHERE o.telegram_chat_id=$1 AND o.status='pending_confirmation' AND s.state='pending'
         AND s.telegram_prompt_message_id < $2 ORDER BY s.telegram_prompt_message_id DESC LIMIT 2`, [chatId, message.message_id]);
    if (!prompts.length) return buyerGuidance(db, chatId, message.from);
    if (prompts.length > 1) return { method: 'sendMessage', chat_id: chatId, text: copy[prompts[0].locale].scheduleChooseOrder };
    promptMessageId = prompts[0].telegram_prompt_message_id;
    result = await recordTelegramSchedule(db, { chatId, promptMessageId, counter });
    if (!result.found) return buyerGuidance(db, chatId, message.from);
  }
  const text = copy[result.locale];
  let feedback = text.scheduleResults[result.outcome];
  if (result.outcome === 'buyer_proposed') {
    if (result.alreadyProposed) feedback = text.scheduleAlreadyProposed;
    else if (result.fixedDate) feedback = text.exactTimeSent + '\n' + numericDate(result.fixedDate) + ' · ' +
      [result.start, result.end].filter(Boolean).join('–') + ' (' + text.scheduleZone + ')';
  }
  const invalidTime = result.outcome === 'invalid_time';
  if (invalidTime) {
    const needsFormatHelp = ['format', 'duration', 'deliveryPreference'].includes(result.reason);
    const correction = needsFormatHelp && result.sharedScheduling ? deliveryCounterPrompt(result.locale, result.bounds) :
      needsFormatHelp && result.windowMinutes ? counterWindowPrompt(result.locale, result.windowMinutes, result.bounds) :
      result.reason === 'deliveryPreference' ? text.withinHalf(result.bounds) :
        result.reason === 'format' && result.fixedDate ? text.exactTimeFormat : text.scheduleErrors[result.reason];
    feedback = [correction,
      ...(result.reason === 'format' && !result.fixedDate ? [text.schedulePrompt] : []), text.scheduleRetry].join('\n\n');
  }
  const response = invalidTime ? buyerMessage(chatId, feedback, text) : { method: 'sendMessage', chat_id: chatId, text: feedback };
  return { ...response, reply_parameters: {
    message_id: invalidTime ? Number(promptMessageId) : message.message_id ?? Number(promptMessageId),
    allow_sending_without_reply: true
  } };
}

async function recordTelegramSchedule(db, response) {
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');
    const result = await respondToSchedule(client, response);
    if (result.confirmed) await enqueueScheduleConfirmation(client, result, true, ['email']);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

function scheduleWindow(row) {
  return row.fulfillment_date + ' ' + row.fulfillment_time + (row.fulfillment_time_end ? '–' + row.fulfillment_time_end : '');
}

function scheduleQuestion(row, text) {
  return row.fulfillment === 'delivery' && row.fulfillment_time_end ? text.deliveryWindowQuestion : text.scheduleQuestion;
}

function localizedScheduleWindow(row, text) {
  const date = new Intl.DateTimeFormat(row.locale, { dateStyle: 'long', timeZone: 'UTC' })
    .format(new Date(row.fulfillment_date + 'T00:00:00Z'));
  const time = row.fulfillment_time + (row.fulfillment_time_end ? '–' + row.fulfillment_time_end : '');
  return `${date} · ${time} (${text.scheduleZone})`;
}

const emailSchedulingCopy = {
  ru: { dates: 'Выберите дату доставки', windows: 'Выберите время доставки', thanks: 'Спасибо, что выбрали нашу кухню!',
    datesIntro: 'Спасибо, что заказали у нас! После выбора даты и половины дня мы пришлём двухчасовые варианты доставки.',
    botDatesIntro: 'Спасибо за заказ! Выберите дату и половину дня. Затем предложим двухчасовые варианты доставки.',
    preferenceSaved: 'Спасибо! Сохранили ваше пожелание и подберём двухчасовые интервалы.',
    accept: 'Подтвердить', counter: 'Предложить другое время', counterPrompt: 'Укажите начало двухчасового интервала, например 17:30.',
    windowsIntro: 'На странице заказа выберите время или предложите своё.', address: 'Адрес доставки' },
  'sr-Latn': { dates: 'Izaberite datum dostave', windows: 'Izaberite vreme dostave', thanks: 'Hvala što ste izabrali našu kuhinju!',
    datesIntro: 'Hvala na porudžbini! Kada izaberete datum i deo dana, poslaćemo vam dvočasovne termine.',
    botDatesIntro: 'Hvala na porudžbini! Izaberite datum i deo dana, pa ćemo ponuditi dvočasovne termine.',
    preferenceSaved: 'Hvala! Sačuvali smo vaš izbor i ponudićemo dvočasovne termine.',
    accept: 'Potvrdi', counter: 'Predloži drugo vreme', counterPrompt: 'Unesite početak dvočasovnog termina, na primer 17:30.',
    windowsIntro: 'Na stranici porudžbine izaberite termin ili predložite drugi.', address: 'Adresa dostave' },
  en: { dates: 'Choose your delivery date', windows: 'Choose your delivery time', thanks: 'Thank you for ordering from our kitchen!',
    datesIntro: 'Thanks for your order! Once you choose a date and part of the day, we’ll email you two-hour delivery options.',
    botDatesIntro: 'Thanks for your order! Choose a date and part of the day, and we’ll send you two-hour options.',
    preferenceSaved: 'Thanks! We saved your choice and will send you two-hour options.',
    accept: 'Confirm', counter: 'Suggest another time', counterPrompt: 'Enter the start of a two-hour window, for example 17:30.',
    windowsIntro: 'Choose a time or suggest another on your order page.', address: 'Delivery address' }
};

function emailDate(date, locale, weekday = false) {
  return new Intl.DateTimeFormat(locale, { timeZone: 'UTC', day: 'numeric', month: 'long',
    ...(weekday && { weekday: 'long' }) }).format(new Date(date + 'T00:00:00Z'));
}

function emailSchedulingMessage(row, text) {
  const localized = emailSchedulingCopy[row.locale];
  if (row.event_kind === 'delivery_dates_email') {
    return { label: localized.dates, heading: localized.dates, intro: localized.datesIntro,
      options: Object.entries(row.email_availability).sort().map(([date, periods]) =>
        emailDate(date, row.locale, true) + ' · ' + periods.map(period => preferenceRanges[period]).join(' / ') + ' (' + text.scheduleZone + ')') };
  }
  if (row.event_kind !== 'schedule_offer') return null;
  const options = (row.alternative_starts ?? []).map(start => start + '–' + twoHourEnd(start));
  options.push(row.fulfillment_time + '–' + row.fulfillment_time_end);
  return { label: localized.windows, heading: localized.windows, intro: localized.windowsIntro,
    options: [emailDate(row.fulfillment_date, row.locale, true) + ' (' + text.scheduleZone + ')', ...options] };
}

function customerMessage(row, email = false) {
  const text = copy[row.locale];
  const format = new Intl.NumberFormat(row.locale);
  const money = value => format.format(value) + ' RSD';
  const offer = row.event_kind === 'delivery_offer';
  const emailChoice = row.email_scheduling ? emailSchedulingMessage(row, text) : null;
  const title = text.title + row.public_code + (emailChoice ? ' · ' + emailChoice.label : offer ? ' · ' + text.offerTitle :
    row.email_scheduling && row.order_status === 'confirmed' ? ' · ' + text.confirmed : '');
  const scheduleOffer = row.event_kind === 'schedule_offer' ? {
    question: scheduleQuestion(row, text), time: localizedScheduleWindow(row, text),
    ...(row.delivery_fee_source === 'manual' && { feeNote: text.scheduleFee(row.delivery_fee_rsd) })
  } : null;
  const lines = scheduleOffer ? [] : [offer ? text.offer :
    row.buyer_time_accepted ? text.scheduleResults.buyer_accepted : text[row.order_status]];
  if (row.email_scheduling && row.event_kind === 'status' && !offer) {
    const localized = emailSchedulingCopy[row.locale];
    if (row.order_status === 'pending_confirmation') lines.push(localized.thanks);
    if (row.order_status === 'confirmed') {
      lines.push(localized.thanks);
      if (row.fulfillment_date && row.fulfillment_time) lines.push(localizedScheduleWindow(row, text));
      if (row.delivery_address) lines.push(localized.address + ' · ' + row.delivery_address);
    }
  }
  if (row.order_status !== 'cancelled') {
    const subtotal = { label: text.items, value: money(row.subtotal_rsd) };
    const delivery = { label: text.delivery, value: row.delivery_fee_rsd === null ? text.pendingFee : money(row.delivery_fee_rsd) };
    const total = row.delivery_fee_rsd === null ? null : { label: text.total, value: money(row.subtotal_rsd + row.delivery_fee_rsd), total: true };
    const isDelivery = row.fulfillment === 'delivery';
    const products = productLines(row, row.locale);
    if (email) {
      lines.push([subtotal, ...(isDelivery ? [delivery] : []), ...(total ? [total] : [])], ...products);
      if (!isDelivery) lines.push(text.pickup);
    } else {
      lines.push(subtotal.label + ' · ' + subtotal.value, ...products);
      lines.push(isDelivery ? delivery.label + ' · ' + delivery.value : text.pickup);
      if (total) lines.push(total.label + ' · ' + total.value);
    }
    if (row.fulfillment_date && !scheduleOffer && !(row.email_scheduling && row.order_status === 'confirmed')) lines.push(text.schedule + ' · ' + scheduleWindow(row));
    if (row.pickup_schedule_agreed) lines.push(text.pickupAddress, text.pickupReminder);
  }
  return { title, lines: row.event_kind === 'delivery_dates_email' ? [] : lines, scheduleOffer: emailChoice ?
    { ...emailChoice, feeNote: scheduleOffer?.feeNote } : scheduleOffer };
}

function productLines(row, locale) {
  return (row.product_lines ?? []).map(line => {
    const name = orderProductName(line.id, locale, line.names?.[locale] ?? line.catalog_names?.[locale]?.name);
    return `${name} × ${line.quantity}`;
  });
}

function deliveryFailure(error) {
  const status = error.responseCode;
  if (status >= 400 && status < 500) return 'pending';
  if (status >= 500 && status < 600) return 'failed';
  if (['EDNS', 'ENOTFOUND', 'EAI_AGAIN', 'ECONNREFUSED'].includes(error.code) || error.command === 'CONN') return 'pending';
  if (error.telegramStatus === 429) return 'pending';
  if (error.telegramStatus >= 400 && error.telegramStatus < 500) return 'failed';
  return 'uncertain';
}

async function telegramRequest(token, method, body) {
  const response = await fetch('https://api.telegram.org/bot' + token + '/' + method, {
    method: 'POST', signal: AbortSignal.timeout(12000), headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body)
  });
  const data = await response.json();
  if (!response.ok || !data.ok) {
    const error = new Error('Telegram delivery failed');
    error.telegramStatus = data.error_code ?? response.status;
    error.telegramUnchanged = error.telegramStatus === 400 && /^Bad Request: message is not modified\b/i.test(data.description ?? '');
    throw error;
  }
  return data.result;
}

async function telegramGift(token, chatId, caption, replyMarkup, animation) {
  const emphasis = 'В знак благодарности буду рада сделать для вас скидку';
  const offset = caption.indexOf(emphasis);
  await telegramRequest(token, 'sendAnimation', {
    ...(offset >= 0 && { caption_entities: [{ type: 'bold', offset, length: emphasis.length }] }),
    chat_id: chatId, animation, caption, reply_markup: replyMarkup
  });
}

async function telegramSend(token, chatId, text, replyMarkup) {
  await telegramRequest(token, 'sendMessage', {
    chat_id: chatId, text, link_preview_options: { is_disabled: true }, reply_markup: replyMarkup
  });
}

function createDispatcher({ database, channels, sendEmail, sendTelegram, adminChat, config = telegramConfig(), log = console }) {
  return async function dispatch() {
    if (!channels.length) return;
    await database.query(`UPDATE belgrade_shop_notifications n
      SET state=CASE WHEN n.state='sending' THEN 'uncertain' ELSE 'skipped' END, lease_until=NULL
      FROM belgrade_shop_orders o WHERE o.id=n.order_id AND n.channel=ANY($1::text[]) AND (
        (n.state='sending' AND n.lease_until < now()) OR
        (n.state='pending' AND n.event_kind='schedule_offer' AND (n.order_version<>o.version OR o.status<>'pending_confirmation'
          OR ((n.fulfillment_date + n.fulfillment_time) AT TIME ZONE 'Europe/Belgrade') <= now())))`, [channels]);
    const lease = randomUUID();
    const { rows } = await database.query(`WITH next AS (
        SELECT n.order_id, n.order_version, n.channel FROM belgrade_shop_notifications n
        WHERE n.state = 'pending' AND n.due_at <= now() AND n.channel = ANY($1::text[])
          AND NOT EXISTS (SELECT 1 FROM belgrade_shop_notifications prior
            WHERE prior.order_id = n.order_id AND prior.state IN ('pending', 'sending') AND (
              (prior.channel = n.channel AND prior.order_version < n.order_version) OR
               (n.channel IN ('buyer_delivery_dates', 'buyer_delivery_preference') AND prior.channel = 'buyer_telegram')))
        ORDER BY n.due_at, n.order_id, n.order_version LIMIT 10 FOR UPDATE SKIP LOCKED
      )
      UPDATE belgrade_shop_notifications n SET state = 'sending', attempts = n.attempts + 1,
        lease_token = $2, lease_until = now() + interval '10 minutes'
      FROM next, belgrade_shop_orders o
      WHERE n.order_id = next.order_id AND n.order_version = next.order_version AND n.channel = next.channel AND o.id = n.order_id
      RETURNING n.order_id::text, n.order_version, n.channel, n.order_status, n.event_kind, n.delivery_fee_rsd, n.attempts,
        n.fulfillment_date::text, left(n.fulfillment_time::text,5) AS fulfillment_time,
        left(n.fulfillment_time_end::text,5) AS fulfillment_time_end,
        o.version AS current_version, o.status AS current_status,
        ((n.fulfillment_date + n.fulfillment_time) AT TIME ZONE 'Europe/Belgrade') > now() AS upcoming,
        o.public_code, o.email, o.locale, o.fulfillment, o.subtotal_rsd, o.delivery_fee_source, o.telegram_chat_id::text,
        o.tracking_token, o.contact_channel, o.request_id, o.created_at, o.telegram_linked_at,
        o.delivery_email_availability IS NOT NULL AS email_scheduling,
        ${openEmailAvailability} AS email_availability,
        (SELECT ${scheduleAlternativeStarts('s', true)} FROM belgrade_shop_schedule_offers s
          WHERE s.order_id=o.id AND s.order_version=n.order_version) AS alternative_starts,
        (${deliveryPreferenceAvailable}) AS preference_available,
         (${deliveryDateRequired}) AS delivery_date_required, (${openDeliveryDates})::text[] AS delivery_dates,
        o.delivery_dates_version, o.delivery_selected_date::text, o.delivery_preference,
         (n.order_status='confirmed' AND EXISTS (SELECT 1 FROM belgrade_shop_schedule_offers s
           WHERE s.order_id=o.id AND s.order_version=n.order_version-2 AND s.time_only AND s.state='buyer_accepted')) AS buyer_time_accepted,
         (o.fulfillment='pickup' AND n.order_status='confirmed' AND EXISTS (SELECT 1 FROM belgrade_shop_schedule_offers s
           WHERE s.order_id=o.id AND ((s.order_version=n.order_version-1 AND s.state='accepted') OR
             (s.order_version=n.order_version-2 AND s.state='buyer_accepted')))) AS pickup_schedule_agreed,
        o.delivery_address, o.delivery_zone_name, o.delivery_visit,
        (SELECT jsonb_agg(jsonb_build_object('id', l.product_id, 'names', l.product_names,
          'catalog_names', p.details -> 'texts', 'quantity', l.quantity) ORDER BY l.product_id)
          FROM belgrade_shop_order_lines l LEFT JOIN belgrade_shop_products p ON p.id=l.product_id
          WHERE l.order_id=o.id) AS product_lines`, [channels, lease]);

    for (const row of rows) {
      let state = 'sent';
      const scheduleAvailable = row.current_version === row.order_version && row.current_status === 'pending_confirmation' &&
        row.upcoming && withinDeliveryHours(row.fulfillment, row.fulfillment_time, row.fulfillment_time_end);
      try {
        if (row.channel === 'email') {
          if ((row.event_kind === 'schedule_offer' && !scheduleAvailable) ||
              (row.event_kind === 'delivery_dates_email' && (row.current_status !== 'pending_confirmation' ||
                row.delivery_dates_version !== row.order_version || row.delivery_selected_date || !Object.keys(row.email_availability).length))) {
            state = 'skipped';
          } else {
            const { title, lines, scheduleOffer } = customerMessage(row, true);
            if (row.order_status === 'pending_confirmation' && row.event_kind === 'status' && row.preference_available) {
              lines.push(copy[row.locale].preferenceEmail);
            }
            const telegramLink = row.order_version === 1 && row.event_kind === 'status' &&
              row.order_status === 'pending_confirmation' && row.contact_channel === 'telegram'
              ? buyerLink({ ...row, id: row.order_id }, row.request_id, config) : undefined;
            await sendEmail(row.email, title, lines, row.public_code + '-' + row.order_version,
              row.locale, trackingUrl(row.tracking_token), scheduleOffer, ...(telegramLink ? [telegramLink] : []));
          }
        } else if (row.channel === 'buyer_delivery_dates') {
          if (!row.telegram_chat_id || !row.delivery_date_required || row.delivery_selected_date ||
              row.delivery_dates_version !== row.order_version ||
              (row.email_scheduling ? !Object.keys(row.email_availability).length : !row.delivery_dates.length)) {
            state = 'skipped';
          } else if (row.email_scheduling) {
            const dates = telegramDeliveryDays(row, copy[row.locale]);
            await sendTelegram(row.telegram_chat_id, dates.text, dates.markup);
          } else {
            const text = copy[row.locale];
            await sendTelegram(row.telegram_chat_id, text.title + row.public_code + '\n' + text.datePrompt, {
              inline_keyboard: [row.delivery_dates.map(date => ({ text: numericDate(date),
                callback_data: `bgdate:${row.order_id}:${row.order_version}:${date}` }))]
            });
          }
        } else if (row.channel === 'buyer_delivery_preference') {
          if (!row.telegram_chat_id || !row.preference_available || !row.fulfillment_date ||
              row.fulfillment_date !== row.delivery_selected_date) {
            state = 'skipped';
          } else {
            const text = copy[row.locale];
            await sendTelegram(row.telegram_chat_id, [
              text.title + row.public_code, text.dateSaved + ' · ' + numericDate(row.fulfillment_date), text.preferencePrompt
            ].join('\n'), {
              inline_keyboard: Object.entries(preferenceRanges).map(([preference, range]) => [{
                text: text.preferenceHalves[preference] + ' · ' + range,
                callback_data: `bgpref:${preference}:${row.order_id}:${row.fulfillment_date}` }])
            });
          }
        } else if (row.channel === 'admin_courier_telegram') {
          await sendTelegram(adminChat, [
            'Заказ №' + row.public_code,
            'Курьер сообщил, что заказ вручён. Откройте заказ и отметьте его выданным.',
            'https://plate.voronova.online/admin.html?tab=belgrade-orders&order=' + row.order_id
          ].join('\n'));
        } else if (row.channel === 'buyer_courier_telegram') {
          if (!row.telegram_chat_id || !['confirmed', 'completed'].includes(row.current_status)) {
            state = 'skipped';
          } else {
            const text = copy[row.locale];
            await sendTelegram(row.telegram_chat_id, text.courierHandover, { inline_keyboard: [[
              { text: text.handoverContact, url: kitchenContact }
            ]] });
          }
        } else if (row.event_kind === 'delivery_preference_selected') {
          if (!row.delivery_date_required || row.delivery_selected_date !== row.fulfillment_date || !row.delivery_preference) {
            state = 'skipped';
          } else {
            await sendTelegram(adminChat, [
              'Заказ №' + row.public_code,
              `Покупатель выбрал ${numericDate(row.fulfillment_date)} · ${preferenceRanges[row.delivery_preference]}`,
              'Предложите интервал «с» и «до» в пределах этого времени по Белграду.',
              'https://plate.voronova.online/admin.html?tab=belgrade-orders&order=' + row.order_id
            ].join('\n'));
          }
        } else if (['schedule_accepted', 'schedule_declined', 'schedule_countered'].includes(row.event_kind)) {
          const status = { schedule_accepted: 'Покупатель подтвердил время', schedule_declined: 'Покупатель просит другое время',
            schedule_countered: 'Покупатель предложил время (Белград)' }[row.event_kind];
          await sendTelegram(adminChat, ['Заказ №' + row.public_code, status + ' · ' + scheduleWindow(row),
            'https://plate.voronova.online/admin.html?tab=belgrade-orders&order=' + row.order_id].join('\n'));
        } else if (row.channel === 'admin_telegram' && row.order_status === 'cancelled') {
          await sendTelegram(adminChat, [
            'Покупатель отменил заказ №' + row.public_code,
            'https://plate.voronova.online/admin.html?tab=belgrade-orders&order=' + row.order_id
          ].join('\n'));
        } else if (row.channel === 'admin_telegram') {
          const delivery = row.fulfillment === 'delivery' ? [
            'Адрес · ' + row.delivery_address,
            'Зона · ' + (row.delivery_zone_name ?? 'уточняется'),
            'По адресу · ' + ({ first: 'первый заказ', repeat: 'повторный заказ' }[row.delivery_visit] ?? 'проверим историю'),
            row.delivery_fee_rsd === null ? 'Нужно согласовать стоимость доставки.' : 'Доставка · ' + row.delivery_fee_rsd + ' RSD'
          ] : [];
          await sendTelegram(adminChat, [
            'Новый заказ №' + row.public_code, copy.ru[row.fulfillment] + ' · Товары ' + row.subtotal_rsd + ' RSD',
            ...productLines(row, 'ru'),
            ...delivery,
            'Итого · ' + (row.delivery_fee_rsd === null ? 'после согласования' : (row.subtotal_rsd + row.delivery_fee_rsd) + ' RSD'),
            ...(row.delivery_date_required && !row.delivery_dates_version ? ['Откройте заказ, чтобы предложить покупателю даты доставки.'] : []),
            'https://plate.voronova.online/admin.html?tab=belgrade-orders&order=' + row.order_id
          ].join('\n'));
        } else if (row.event_kind === 'schedule_offer') {
          if (!row.telegram_chat_id || !scheduleAvailable) {
            state = 'skipped';
          } else {
            const offer = telegramScheduleOffer(row, copy[row.locale]);
            await sendTelegram(row.telegram_chat_id, offer.text, offer.markup);
          }
        } else if (row.telegram_chat_id) {
          const { title, lines } = customerMessage(row);
          const text = copy[row.locale];
          const closing = row.event_kind === 'delivery_offer' ? text.offerContact :
            row.order_status === 'confirmed' && row.delivery_selected_date ? text.courierUpdates : text.telegramClosing[row.order_status];
          const message = [title, ...lines, trackingUrl(row.tracking_token), ...(closing ? ['', closing] : [])].join('\n');
          if (row.pickup_schedule_agreed) {
            await sendTelegram(row.telegram_chat_id, message, { inline_keyboard: [[{ text: text.handoverContact, url: kitchenContact }]] });
          } else {
            await sendTelegram(row.telegram_chat_id, message);
          }
        } else state = 'skipped';
      } catch (error) {
        state = deliveryFailure(error);
        if (state === 'pending' && row.attempts >= 6) state = 'failed';
        log.warn({ orderId: row.order_id, channel: row.channel, state }, 'Belgrade notification delivery failed');
      }
      await database.query(`UPDATE belgrade_shop_notifications SET state = $5, lease_until = NULL,
          due_at = now() + make_interval(secs => least(3600, 60 * power(2, attempts))::int)
        WHERE order_id = $1 AND order_version = $2 AND channel = $3 AND lease_token = $4`,
      [row.order_id, row.order_version, row.channel, lease, state]);
    }

    if (channels.includes('admin_telegram')) {
      for (let i = 0; i < 10; i++) {
        const { rows: [order] } = await database.query(`WITH next AS (
            SELECT id FROM belgrade_shop_orders
            WHERE status = 'pending_confirmation' AND admin_reminder_due_at <= now()
            ORDER BY admin_reminder_due_at, id LIMIT 1 FOR NO KEY UPDATE SKIP LOCKED
          )
          UPDATE belgrade_shop_orders o SET admin_reminder_due_at = now() + interval '5 minutes'
          FROM next WHERE o.id = next.id RETURNING o.id::text, o.public_code`);
        if (!order) break;
        try {
          await sendTelegram(adminChat, `Напоминание: заказ №${order.public_code} ждёт обработки.`, {
            inline_keyboard: [[{ text: 'Открыть заказ',
              url: 'https://plate.voronova.online/admin.html?tab=belgrade-orders&order=' + order.id }]]
          });
        } catch {
          log.warn({ orderId: order.id }, 'Belgrade admin order reminder delivery failed');
        }
      }
    }
  };
}

function startBelgradeNotifications(app) {
  if (process.env.BELGRADE_NOTIFICATIONS_ENABLED !== 'true') return;
  const config = telegramConfig();
  const database = require('./db');
  const channels = [];
  if (config.adminEnabled) channels.push('admin_telegram', 'admin_courier_telegram');
  if (config.buyerEnabled) channels.push('buyer_telegram', 'buyer_courier_telegram', 'buyer_delivery_preference', 'buyer_delivery_dates');
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) channels.push('email');
  const dispatch = createDispatcher({
    database, channels, log: app.log, adminChat: config.adminChat, config,
    sendEmail: require('./email').sendBelgradeOrderUpdate,
    sendTelegram: (chat, text, replyMarkup) => telegramSend(config.token, chat, text, replyMarkup)
  });
  let running = false;
  async function tick() {
    if (running) return;
    running = true;
    try {
      const jobs = [dispatch()];
      if (config.buyerEnabled) jobs.push(closeCourierTracking(database, (method, body) => telegramRequest(config.token, method, body)));
      const [notifications, tracking] = await Promise.allSettled(jobs);
      if (notifications.status === 'rejected') app.log.warn('Belgrade notification worker unavailable');
      if (tracking?.status === 'rejected') app.log.warn('Belgrade courier tracking cleanup unavailable');
    } finally { running = false; }
  }
  const timer = setInterval(tick, 15000);
  timer.unref();
  void tick();
}

module.exports = { telegramConfig, buyerLink, registerTelegramWebhook, enqueue, enqueueScheduleConfirmation, enqueueScheduleOffer,
  createDispatcher, startBelgradeNotifications, telegramSend, telegramGift };
