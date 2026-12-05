const { createHash, randomBytes } = require('node:crypto');

const invitePattern = /^\/start courier_([A-Za-z0-9_-]{32})$/;
const callbackPattern = /^bgcourier:(eta|track|stop|delivered):([1-9][0-9]{0,17})$/;
const trackingLimit = 60 * 60;
const trackingPrompt = 'Откройте меню вложений → «Геопозиция» → «Транслировать геопозицию». Начните новую трансляцию в этом чате. Покупатель увидит карту не дольше часа.';
const trackingRestart = 'Геопозиция покупателю не отправлена. Нажмите «Поделиться геопозицией» в нужной карточке доставки ' +
  'и начните новую трансляцию через меню вложений в этом чате.';
const arrival = {
  ru: (code) => 'Заказ №' + code + '\nКурьер уже рядом и будет у вас примерно через 15 минут.',
  'sr-Latn': (code) => 'Porudžbina br. ' + code + '\nKurir je u blizini i stiže za oko 15 minuta.',
  en: (code) => 'Order #' + code + '\nYour courier is nearby and should arrive in about 15 minutes.'
};

const digest = token => createHash('sha256').update(token).digest('hex');
const privateSender = (chat, from) => chat?.type === 'private' &&
  Number.isSafeInteger(chat.id) && chat.id > 0 && from?.id === chat.id;
const confirmedDelivery = order => order?.status === 'confirmed' && order.fulfillment === 'delivery';
const canNotify = order => confirmedDelivery(order) && order.telegram_chat_id;

// All assignment changes and sends for an order share the order row lock.
async function withOrder(db, id, work, trackingChatId) {
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');
    if (trackingChatId) {
      // A courier can start tracking on several order cards at once.
      await client.query('SELECT pg_advisory_xact_lock(171030, hashtext($1))', [trackingChatId]);
    }
    const { rows: [order] } = await client.query(`SELECT status, fulfillment, locale, public_code, telegram_chat_id::text
      FROM belgrade_shop_orders WHERE id=$1 FOR UPDATE`, [id]);
    const { rows: [courier] } = await client.query(`SELECT invite_digest, invite_expires_at, eta_state, handover_reported_at,
      tracking_requested_at, tracking_expires_at, courier_chat_id::text, buyer_chat_id::text,
      buyer_message_id::text, source_message_id::text, last_update_id::text
      FROM belgrade_shop_couriers WHERE order_id=$1`, [id]);
    const result = await work(client, order, courier);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

async function issueCourierInvite(db, id, username, replace) {
  return withOrder(db, id, async (client, order, courier) => {
    if (!order) return { error: 'ORDER_NOT_FOUND' };
    if (!confirmedDelivery(order) || courier?.handover_reported_at) return { error: 'COURIER_UNAVAILABLE' };
    if (courier?.courier_chat_id && !replace) return { error: 'COURIER_ALREADY_ASSIGNED' };
    const token = randomBytes(24).toString('base64url');
    await client.query(`INSERT INTO belgrade_shop_couriers (order_id, invite_digest, invite_expires_at)
      VALUES ($1,$2,now() + interval '24 hours')
      ON CONFLICT (order_id) DO UPDATE SET invite_digest=excluded.invite_digest,
        invite_expires_at=excluded.invite_expires_at, courier_chat_id=NULL, tracking_requested_at=NULL`, [id, digest(token)]);
    return { link: 'https://t.me/' + username + '?start=courier_' + token };
  });
}

function courierMessage(chatId, text, buttons) {
  return {
    method: 'sendMessage', chat_id: chatId, text,
    ...(buttons && { reply_markup: { inline_keyboard: buttons } })
  };
}

async function claimCourierInvite(db, message, token) {
  const chatId = String(message.chat.id);
  const hash = digest(token);
  const { rows: [match] } = await db.query('SELECT order_id::text FROM belgrade_shop_couriers WHERE invite_digest=$1', [hash]);
  const unavailable = courierMessage(chatId, 'Эта ссылка для курьера больше не действует.');
  if (!match) return unavailable;
  const id = match.order_id;
  return withOrder(db, id, async (client, order, courier) => {
    if (!confirmedDelivery(order) || courier?.invite_digest !== hash) return unavailable;
    if (courier.courier_chat_id !== chatId) {
      if (courier.courier_chat_id || courier.invite_expires_at <= new Date()) return unavailable;
      await client.query('UPDATE belgrade_shop_couriers SET courier_chat_id=$2 WHERE order_id=$1', [id, chatId]);
    }
    if (courier.handover_reported_at) return courierMessage(chatId, 'Вручение заказа №' + order.public_code + ' уже отмечено.');
    return courierMessage(chatId, 'Доставка заказа №' + order.public_code, [
      [{ text: 'Буду через 15 минут', callback_data: 'bgcourier:eta:' + id }],
      [{ text: 'Поделиться геопозицией', callback_data: 'bgcourier:track:' + id }],
      [{ text: 'Остановить трансляцию', callback_data: 'bgcourier:stop:' + id }],
      [{ text: 'Заказ вручён', callback_data: 'bgcourier:delivered:' + id }]
    ]);
  });
}

function answer(callback, text, showAlert = false) {
  return { method: 'answerCallbackQuery', callback_query_id: callback.id, text, show_alert: showAlert };
}

async function notifyArrival(client, id, order, courier, send) {
  if (courier.eta_state === 'sent') return 'Покупателю уже отправлено уведомление.';
  if (courier.eta_state === 'uncertain') return 'Telegram не подтвердил отправку. Сообщите покупателю напрямую.';
  let state = 'sent';
  try {
    await send('sendMessage', { chat_id: order.telegram_chat_id, text: arrival[order.locale](order.public_code) });
  } catch (error) {
    if (error.telegramStatus >= 400 && error.telegramStatus < 500) {
      return 'Не удалось отправить уведомление. Попробуйте ещё раз или свяжитесь с покупателем.';
    }
    state = 'uncertain';
  }
  await client.query('UPDATE belgrade_shop_couriers SET eta_state=$2 WHERE order_id=$1', [id, state]);
  return state === 'sent' ? 'Покупателю отправлено уведомление.' :
    'Telegram не подтвердил отправку. Сообщите покупателю напрямую.';
}

async function deactivateTracking(client, id) {
  await client.query(`UPDATE belgrade_shop_couriers SET tracking_requested_at=NULL, source_message_id=NULL,
    last_update_id=NULL, tracking_expires_at=CASE WHEN buyer_message_id IS NULL THEN NULL ELSE tracking_expires_at END
    WHERE order_id=$1`, [id]);
}

async function stopBuyerMap(send, chatId, messageId) {
  try {
    await send('stopMessageLiveLocation', { chat_id: chatId, message_id: Number(messageId) });
    return true;
  } catch (error) {
    return error.telegramStatus === 400 || error.telegramStatus === 403;
  }
}

async function stopTracking(client, id, courier, send) {
  await deactivateTracking(client, id);
  if (courier.buyer_message_id && courier.tracking_expires_at > new Date() &&
      !await stopBuyerMap(send, courier.buyer_chat_id, courier.buyer_message_id)) return;
  await client.query(`UPDATE belgrade_shop_couriers SET buyer_chat_id=NULL, buyer_message_id=NULL,
    tracking_expires_at=NULL WHERE order_id=$1`, [id]);
}

async function startTracking(client, id, chatId, courier, callback, updateId) {
  const { rows: [previous] } = await client.query(`SELECT c.order_id::text, c.last_update_id::text
    FROM belgrade_shop_couriers c JOIN belgrade_shop_orders o ON o.id=c.order_id
    WHERE c.courier_chat_id=$1 AND c.order_id<>$2 AND c.tracking_requested_at IS NOT NULL
    FOR UPDATE OF o, c`, [chatId, id]);
  const active = previous ?? courier;
  if (updateId < Number(active.last_update_id)) {
    return answer(callback, 'Уже есть более новая команда. Откройте нужный заказ и нажмите «Поделиться геопозицией».', true);
  }
  if (!previous && updateId === Number(courier.last_update_id)) return answer(callback, trackingPrompt, true);
  if (courier.buyer_message_id && courier.tracking_expires_at > new Date()) {
    await client.query(`INSERT INTO belgrade_shop_courier_map_stops (chat_id, message_id, expires_at)
      VALUES ($1,$2,$3) ON CONFLICT DO NOTHING`, [courier.buyer_chat_id, courier.buyer_message_id, courier.tracking_expires_at]);
  }
  // Detach the old location immediately. The worker closes the old buyer message independently.
  if (previous) await deactivateTracking(client, previous.order_id);
  await client.query(`UPDATE belgrade_shop_couriers SET tracking_requested_at=statement_timestamp(),
    tracking_expires_at=statement_timestamp() + interval '5 minutes', source_message_id=NULL, last_update_id=$2,
    buyer_chat_id=NULL, buyer_message_id=NULL WHERE order_id=$1`, [id, updateId]);
  return answer(callback, trackingPrompt, true);
}

async function courierCallback(db, callback, match, updateId, send, enqueueHandover) {
  const [, action, id] = match;
  const chat = callback.message?.chat;
  const unavailable = answer(callback, 'Этот заказ недоступен для действий курьера.');
  if (!privateSender(chat, callback.from)) return unavailable;
  const chatId = String(chat.id);
  return withOrder(db, id, async (client, order, courier) => {
    if (courier?.courier_chat_id !== chatId) return unavailable;
    if (action === 'stop') {
      await stopTracking(client, id, courier, send);
      return answer(callback, 'Передача геопозиции покупателю остановлена.');
    }
    if (!confirmedDelivery(order)) return unavailable;
    if (courier.handover_reported_at) return answer(callback, 'Вручение уже отмечено.');
    if (action === 'delivered') {
      await client.query(`UPDATE belgrade_shop_couriers SET handover_reported_at=now(), tracking_requested_at=NULL
        WHERE order_id=$1`, [id]);
      if (enqueueHandover) await enqueueHandover(client, id);
      return answer(callback, 'Вручение отмечено. Администратор увидит отметку в заказе.');
    }
    if (!order.telegram_chat_id) return answer(callback, 'Покупатель не подключил уведомления в Telegram. Свяжитесь с ним напрямую.', true);
    if (action === 'eta') return answer(callback, await notifyArrival(client, id, order, courier, send));
    return startTracking(client, id, chatId, courier, callback, updateId);
  }, action === 'track' ? chatId : null);
}

async function relayLocation(db, message, updateId, edited, send) {
  const chatId = String(message.chat.id);
  const restart = () => edited ? undefined : courierMessage(chatId, trackingRestart);
  if (message.forward_origin || message.via_bot || !Number.isSafeInteger(message.message_id) ||
      !Number.isSafeInteger(message.date) || !Number.isSafeInteger(updateId)) return restart();
  const { rows: [active] } = await db.query(`SELECT order_id::text FROM belgrade_shop_couriers
    WHERE courier_chat_id=$1 AND tracking_requested_at IS NOT NULL`, [chatId]);
  if (!active) return restart();
  const id = active.order_id;
  return withOrder(db, id, async (client, order, courier) => {
    if (courier?.courier_chat_id !== chatId || !courier.tracking_requested_at) return restart();
    if (!canNotify(order) || courier.tracking_expires_at <= new Date() ||
        (courier.buyer_chat_id && courier.buyer_chat_id !== order.telegram_chat_id)) {
      await stopTracking(client, id, courier, send);
      if (!edited && !order?.telegram_chat_id) {
        return courierMessage(chatId, 'Покупатель не подключил уведомления в Telegram. Свяжитесь с ним напрямую.');
      }
      return restart();
    }
    const { latitude, longitude, live_period: period } = message.location;
    const sourceId = String(message.message_id);
    const live = Number.isInteger(period) && period > 0;
    if (updateId <= Number(courier.last_update_id)) return;
    if (courier.source_message_id) {
      if (!edited || courier.source_message_id !== sourceId) return;
      if (!live) {
        await stopTracking(client, id, courier, send);
        return;
      }
    } else if (edited || message.date < Math.floor(courier.tracking_requested_at.getTime() / 1000)) {
      return restart();
    } else if (!live) {
      return courierMessage(chatId, 'Выберите «Транслировать геопозицию» в меню геопозиции Telegram.');
    }
    if (!Number.isFinite(latitude) || Math.abs(latitude) > 90 ||
        !Number.isFinite(longitude) || Math.abs(longitude) > 180) return;
    if (courier.buyer_message_id) {
      try {
        await send('editMessageLiveLocation', { chat_id: courier.buyer_chat_id,
          message_id: Number(courier.buyer_message_id), latitude, longitude });
      } catch (error) {
        if (error.telegramStatus === 403 || (error.telegramStatus === 400 && !error.telegramUnchanged)) {
          await stopTracking(client, id, courier, send);
          return;
        }
        if (!error.telegramUnchanged) throw error;
      }
      await client.query('UPDATE belgrade_shop_couriers SET last_update_id=$2 WHERE order_id=$1', [id, updateId]);
      return;
    }

    const seconds = Math.min(trackingLimit, message.date + period - Math.ceil(Date.now() / 1000));
    if (seconds < 60) return restart();
    let target;
    try {
      target = await send('sendLocation', { chat_id: order.telegram_chat_id, latitude, longitude,
        live_period: seconds, protect_content: true });
      if (!Number.isSafeInteger(target?.message_id)) throw new Error('Telegram location has no message identifier');
    } catch {
      // A timeout may mean Telegram created the message. Avoid replaying the first send.
      await stopTracking(client, id, courier, send);
      return courierMessage(chatId, 'Не удалось подтвердить отправку карты. Нажмите «Поделиться геопозицией» и начните заново.');
    }
    await client.query(`UPDATE belgrade_shop_couriers SET source_message_id=$2, last_update_id=$3,
      buyer_chat_id=$4, buyer_message_id=$5,
      tracking_expires_at=to_timestamp($6)
      WHERE order_id=$1`, [id, sourceId, updateId, order.telegram_chat_id, target.message_id,
      (target.date ?? Math.floor(Date.now() / 1000)) + seconds]);
    return courierMessage(chatId, 'Заказ №' + order.public_code +
      '\nПокупатель видит вашу геопозицию. Нажмите «Остановить трансляцию», когда доставка завершится.');
  });
}

async function handleCourierUpdate(db, update, send, enqueueHandover) {
  const callback = update?.callback_query;
  const action = typeof callback?.id === 'string' && callbackPattern.exec(callback.data ?? '');
  if (action && Number.isSafeInteger(update.update_id)) {
    return courierCallback(db, callback, action, update.update_id, send, enqueueHandover);
  }
  const message = update?.message ?? update?.edited_message;
  if (!privateSender(message?.chat, message?.from)) return;
  if (message.location) {
    return (await relayLocation(db, message, update.update_id, Boolean(update.edited_message), send)) ?? { ok: true };
  }
  const invite = !update.edited_message && typeof message.text === 'string' && invitePattern.exec(message.text.trim());
  if (invite) return claimCourierInvite(db, message, invite[1]);
}

function trackingEnded(order, courier) {
  return !courier.tracking_requested_at || courier.tracking_expires_at <= new Date() ||
    !canNotify(order) || (courier.buyer_chat_id && courier.buyer_chat_id !== order.telegram_chat_id);
}

async function closeCourierTracking(db, send) {
  const { rows } = await db.query(`SELECT c.order_id::text FROM belgrade_shop_couriers c
    JOIN belgrade_shop_orders o ON o.id=c.order_id
    WHERE (c.tracking_requested_at IS NOT NULL OR c.buyer_message_id IS NOT NULL)
      AND (c.tracking_requested_at IS NULL OR c.tracking_expires_at <= now() OR o.status <> 'confirmed'
        OR o.telegram_chat_id IS NULL OR (c.buyer_chat_id IS NOT NULL AND c.buyer_chat_id <> o.telegram_chat_id))
    ORDER BY c.tracking_expires_at LIMIT 10`);
  for (const { order_id: id } of rows) {
    await withOrder(db, id, async (client, order, courier) => {
      if (courier && (courier.tracking_requested_at || courier.buyer_message_id) && trackingEnded(order, courier)) {
        await stopTracking(client, id, courier, send);
      }
    });
  }
  await db.query('DELETE FROM belgrade_shop_courier_map_stops WHERE expires_at<=now()');
  const { rows: retired } = await db.query(`SELECT chat_id::text, message_id::text
    FROM belgrade_shop_courier_map_stops WHERE retry_at<=now() ORDER BY retry_at LIMIT 10`);
  for (const { chat_id: chatId, message_id: messageId } of retired) {
    if (await stopBuyerMap(send, chatId, messageId)) {
      await db.query('DELETE FROM belgrade_shop_courier_map_stops WHERE chat_id=$1 AND message_id=$2', [chatId, messageId]);
    } else {
      await db.query(`UPDATE belgrade_shop_courier_map_stops SET retry_at=now() + interval '30 seconds'
        WHERE chat_id=$1 AND message_id=$2`, [chatId, messageId]);
    }
  }
}

module.exports = { issueCourierInvite, handleCourierUpdate, closeCourierTracking };
