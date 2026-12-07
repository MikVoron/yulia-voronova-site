const { lockAddress } = require('./belgrade-promotion');

const scheduleDateField = { type: 'string', pattern: '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' };
const scheduleTimePattern = (separator = ':') => '(?:[01][0-9]|2[0-3])' + separator + '[0-5][0-9]';
const scheduleTimeField = { type: 'string', pattern: '^' + scheduleTimePattern() + '$' };
const validTime = new RegExp(scheduleTimeField.pattern);
const timeMinutes = value => Number(value.slice(0, 2)) * 60 + Number(value.slice(3, 5));
const timeWindowMinutes = (start, end) => end ? timeMinutes(end) - timeMinutes(start) : null;
const deliveryHours = { start: '08:00', split: '15:00', end: '22:00' };
const deliveryPreferences = ['first', 'second', 'any'];
const belgradeNow = `(now() AT TIME ZONE 'Europe/Belgrade')`;
function scheduleAlternativeStarts(alias, upcoming = false) {
  return `ARRAY(SELECT left(start_at::text, 5)
    FROM unnest(coalesce(${alias}.alternative_starts, array_remove(ARRAY[${alias}.alternative_start], NULL))) AS start_at
    ${upcoming ? `WHERE ${alias}.fulfillment_date + start_at > ${belgradeNow}` : ''} ORDER BY start_at)`;
}

const openDeliveryDates = `ARRAY(SELECT day FROM unnest(o.delivery_dates) AS day
  WHERE day + time '${deliveryHours.end}' > ${belgradeNow} ORDER BY day)`;
const openEmailAvailability = `(
  SELECT coalesce(jsonb_object_agg(day, periods), '{}'::jsonb)
  FROM (
    SELECT day, jsonb_agg(period ORDER BY period) AS periods
    FROM jsonb_each(o.delivery_email_availability) AS dates(day, options)
    CROSS JOIN LATERAL jsonb_array_elements_text(options) AS period
    WHERE day::date + CASE period WHEN 'first' THEN time '13:00' ELSE time '20:00' END > ${belgradeNow}
    GROUP BY day
  ) available
)`;
const deliveryDatesNotification = `(SELECT n.state FROM belgrade_shop_notifications n WHERE n.order_id=o.id
  AND n.order_version=o.delivery_dates_version AND (n.channel='buyer_delivery_dates' OR n.event_kind='delivery_dates_email')
  ORDER BY (n.channel='buyer_delivery_dates' AND o.telegram_chat_id IS NOT NULL) DESC, n.channel='email' DESC LIMIT 1)`;
const telegramDeliveryDatesNotification = `EXISTS (SELECT 1 FROM belgrade_shop_notifications n WHERE n.order_id=o.id
  AND n.order_version=o.delivery_dates_version AND n.channel='buyer_delivery_dates'
  AND (o.telegram_chat_id IS NOT NULL OR o.delivery_email_availability IS NULL))`;
const deliveryDateRequired = `o.fulfillment='delivery' AND o.status='pending_confirmation' AND (
  o.delivery_email_availability IS NOT NULL OR o.delivery_dates IS NOT NULL OR ((o.telegram_chat_id IS NOT NULL OR coalesce(o.contact_channel='telegram', false))
    AND NOT EXISTS (SELECT 1 FROM belgrade_shop_schedule_offers s WHERE s.order_id=o.id)))`;
const deliveryPreferenceAvailable = `o.fulfillment='delivery' AND o.status='pending_confirmation' AND o.delivery_preference IS NULL
  AND (NOT (${deliveryDateRequired}) OR (o.delivery_selected_date + time '${deliveryHours.end}' > ${belgradeNow}) IS TRUE)
  AND NOT EXISTS (SELECT 1 FROM belgrade_shop_schedule_offers s WHERE s.order_id=o.id
    AND s.order_version >= coalesce(o.delivery_dates_version, 0))`;

async function deliveryDateOptions(client) {
  const { rows: [clock] } = await client.query(`SELECT ${belgradeNow}::date::text AS today,
    left(${belgradeNow}::time::text, 5) AS "localTime",
    ARRAY(SELECT ${belgradeNow}::date + days FROM generate_series(0, 2) AS days
      WHERE (${belgradeNow}::date + days) + time '${deliveryHours.end}' > ${belgradeNow} ORDER BY days)::text[] AS dates`);
  return clock;
}

async function enqueueDeliveryDates(client, id, telegramEnabled = true) {
  const { rows: [notification] } = await client.query(`INSERT INTO belgrade_shop_notifications
      (order_id, order_version, channel, order_status, event_kind)
    SELECT o.id, o.delivery_dates_version,
      CASE WHEN destination.telegram THEN 'buyer_delivery_dates' ELSE 'email' END, o.status,
      CASE WHEN destination.telegram THEN 'status' ELSE 'delivery_dates_email' END
    FROM belgrade_shop_orders o
    CROSS JOIN LATERAL (SELECT $2 AND o.telegram_chat_id IS NOT NULL AS telegram) destination
    WHERE o.id=$1 AND (${deliveryDateRequired}) AND o.delivery_selected_date IS NULL
      AND (CASE WHEN o.delivery_email_availability IS NOT NULL THEN ${openEmailAvailability} <> '{}'::jsonb
        ELSE destination.telegram AND cardinality(${openDeliveryDates}) > 0 END)
    ON CONFLICT DO NOTHING RETURNING state, channel`, [id, telegramEnabled]);
  return notification ?? null;
}

async function enqueueDeliveryPreference(client, id) {
  await client.query(`INSERT INTO belgrade_shop_notifications (order_id, order_version, channel, order_status, fulfillment_date)
    SELECT o.id, o.version, 'buyer_delivery_preference', o.status, o.delivery_selected_date FROM belgrade_shop_orders o
    WHERE o.id=$1 AND o.delivery_email_availability IS NULL AND o.telegram_chat_id IS NOT NULL
      AND o.delivery_selected_date IS NOT NULL AND (${deliveryPreferenceAvailable})
    ON CONFLICT DO NOTHING`, [id]);
}

function withinDeliveryHours(fulfillment, start, end) {
  if (fulfillment !== 'delivery') return true;
  const withinHours = time => {
    const precise = time.length === 5 ? time + ':00' : time;
    return precise >= deliveryHours.start + ':00' && precise <= deliveryHours.end + ':00';
  };
  return withinHours(start) && (!end || withinHours(end));
}

function deliveryPreferenceWindow(preference) {
  return {
    start: preference === 'second' ? deliveryHours.split : deliveryHours.start,
    end: preference === 'first' ? deliveryHours.split : deliveryHours.end
  };
}

function withinDeliveryPreference(preference, start, end) {
  const bounds = deliveryPreferenceWindow(preference);
  return start.slice(0, 5) >= bounds.start && (end ?? start).slice(0, 5) <= bounds.end;
}

function validDate(date) {
  if (!date || date.startsWith('0000-')) return false;
  const parsed = new Date(date + 'T00:00:00Z');
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}

async function scheduleIsUpcoming(client, date, time) {
  const { rows: [clock] } = await client.query(`SELECT (($1::date + $2::time) AT TIME ZONE 'Europe/Belgrade') > now() AS upcoming`, [date, time]);
  return clock.upcoming;
}

async function withBuyerDeliveryOrder(db, { id = null, chatId = null, trackingToken = null }, update) {
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');
    const { rows: [order] } = await client.query(`SELECT o.id, o.locale, o.status, o.delivery_preference,
        o.delivery_dates_version, o.delivery_selected_date::text, (${openDeliveryDates})::text[] AS open_dates,
        o.delivery_email_availability IS NOT NULL AS email_scheduling, ${openEmailAvailability} AS email_availability
      FROM belgrade_shop_orders o
      WHERE (o.id=$1 AND o.telegram_chat_id=$2) OR o.tracking_token=$3 FOR UPDATE OF o`, [id, chatId, trackingToken]);
    const result = order && await update(client, order);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

function saveDeliveryDate(db, { date, offerVersion, ...buyer }) {
  return withBuyerDeliveryOrder(db, buyer, async (client, order) => {
    if (order.email_scheduling) return { locale: order.locale };
    const validOffer = order.status === 'pending_confirmation' && order.delivery_dates_version === offerVersion;
    if (!validOffer || !order.open_dates.includes(date) || (order.delivery_selected_date && order.delivery_selected_date !== date)) {
      return { locale: order.locale, selectedDate: validOffer && order.open_dates.includes(order.delivery_selected_date)
        ? order.delivery_selected_date : null };
    }
    if (!order.delivery_selected_date) {
      await client.query(`UPDATE belgrade_shop_orders SET delivery_selected_date=$2, version=version+1, updated_at=now()
        WHERE id=$1`, [order.id, date]);
      await enqueueDeliveryPreference(client, order.id);
    }
    return { locale: order.locale, delivery_selected_date: date, delivery_preference: order.delivery_preference };
  });
}

function saveDeliveryPreference(db, { preference, date = null, offerVersion = null, ...buyer }) {
  return withBuyerDeliveryOrder(db, buyer, async (client, order) => {
    if (order.email_scheduling) {
      if (order.status !== 'pending_confirmation' || order.delivery_dates_version !== offerVersion ||
          !order.email_availability[date]?.includes(preference)) return { locale: order.locale };
      if (order.delivery_preference) return order.delivery_selected_date === date && order.delivery_preference === preference
        ? order : { locale: order.locale };
      await client.query(`UPDATE belgrade_shop_orders SET delivery_selected_date=$2, delivery_preference=$3,
        version=version+1, updated_at=now() WHERE id=$1`, [order.id, date, preference]);
      order.delivery_preference = preference;
    } else {
      if (offerVersion !== null) return { locale: order.locale };
      if (order.delivery_selected_date !== date || (date && (!order.open_dates.includes(date) || preference === 'any'))) {
        return { locale: order.locale };
      }
      if (order.delivery_preference) return order;
      const { rows: [updated] } = await client.query(`UPDATE belgrade_shop_orders o SET delivery_preference=$2,
          version=version+CASE WHEN delivery_selected_date IS NULL THEN 0 ELSE 1 END,
          updated_at=now()
        WHERE o.id=$1 AND (${deliveryPreferenceAvailable}) RETURNING delivery_preference`, [order.id, preference]);
      order.delivery_preference = updated?.delivery_preference ?? null;
    }
    if (order.delivery_preference && date) {
      await client.query(`INSERT INTO belgrade_shop_notifications (order_id, order_version, channel, order_status, fulfillment_date, event_kind)
          SELECT id, version, 'admin_telegram', status, delivery_selected_date, 'delivery_preference_selected'
          FROM belgrade_shop_orders WHERE id=$1 ON CONFLICT DO NOTHING`, [order.id]);
    }
    return order;
  });
}

async function checkOrderProducts(client, id, fulfillment, { reserveStock = false } = {}) {
  const { rows } = await client.query(`SELECT p.id, p.pickup_allowed, p.delivery_allowed, p.stock_packs,
    l.quantity, l.reserved_packs, o.reserve_on_confirmation
    FROM belgrade_shop_products p JOIN belgrade_shop_order_lines l ON l.product_id=p.id
    JOIN belgrade_shop_orders o ON o.id=l.order_id
    WHERE l.order_id=$1 ORDER BY p.id FOR ${reserveStock ? 'UPDATE' : 'SHARE'} OF p`, [id]);
  const method = fulfillment === 'delivery' ? 'delivery_allowed' : 'pickup_allowed';
  if (!rows.every(product => product[method])) return false;
  if (reserveStock) {
    for (const product of rows) {
      if (!product.reserve_on_confirmation) continue;
      const packs = Math.min(product.stock_packs, product.quantity - product.reserved_packs);
      if (!packs) continue;
      await client.query('UPDATE belgrade_shop_products SET stock_packs=stock_packs-$2 WHERE id=$1', [product.id, packs]);
      await client.query(`UPDATE belgrade_shop_order_lines SET reserved_packs=reserved_packs+$3
        WHERE order_id=$1 AND product_id=$2`, [id, product.id, packs]);
    }
  }
  return true;
}

async function respondToSchedule(client, {
  id: telegramOrderId = null, chatId = null, trackingToken = null, version = null, accept,
  promptBuyer, promptMessageId = null, counter, selectedStart
}) {
  const { rows: [offer] } = await client.query(`SELECT o.id, s.order_version, s.state, s.proposed_by, s.delivery_fee_rsd, s.record_delivery_agreement,
      s.fulfillment_date::text, s.fulfillment_time::text, s.fulfillment_time_end::text,
      ${scheduleAlternativeStarts('s')} AS alternative_starts,
      s.telegram_prompt_message_id, s.time_only, s.buyer_date::text, left(s.buyer_time::text,5) AS buyer_time,
      left(s.buyer_time_end::text,5) AS buyer_time_end,
      o.version, o.status, o.fulfillment, o.locale, o.delivery_house_key, o.delivery_preference,
      o.delivery_email_availability IS NOT NULL AS shared_scheduling,
      left(o.fulfillment_time::text,5) AS agreed_start, left(o.fulfillment_time_end::text,5) AS agreed_end,
      o.telegram_chat_id IS NOT NULL AS telegram_linked,
      ((s.fulfillment_date + s.fulfillment_time) AT TIME ZONE 'Europe/Belgrade') > now() AS upcoming
    FROM belgrade_shop_orders o JOIN belgrade_shop_schedule_offers s ON s.order_id=o.id
    WHERE (s.order_version=$2 AND ((o.id=$1 AND o.telegram_chat_id=$3) OR o.tracking_token=$4))
      OR (s.telegram_prompt_message_id=$5 AND o.telegram_chat_id=$3)
    FOR UPDATE OF o, s`, [telegramOrderId, version, chatId, trackingToken, promptMessageId]);
  if (!offer || offer.status === 'cancelled') return { outcome: 'unavailable', locale: offer?.locale, found: Boolean(offer) };
  const { id, locale, time_only: timeOnly } = offer;
  const fixedDate = timeOnly ? offer.fulfillment_date : null;
  const bounds = timeOnly ? deliveryPreferenceWindow(offer.delivery_preference) : null;
  const windowMinutes = timeOnly ? timeWindowMinutes(offer.fulfillment_time, offer.fulfillment_time_end) : null;
  if (counter && typeof counter === 'function') counter = counter(timeOnly);
  if (counter && offer.shared_scheduling && !counter.end && validTime.test(counter.start)) {
    counter = { ...counter, end: twoHourEnd(counter.start) };
  }
  const counterDate = fixedDate ?? counter?.date;
  const invalid = reason => ({ outcome: 'invalid_time', reason, locale, found: true, fixedDate, windowMinutes, bounds,
    sharedScheduling: offer.shared_scheduling });
  if (timeOnly && (counter?.date || (!windowMinutes && counter?.end))) return invalid('format');
  const originalVersion = offer.order_version;
  if (offer.state === 'buyer_proposed' && (offer.version !== originalVersion + 1 || offer.status !== 'pending_confirmation')) {
    return { outcome: 'unavailable', locale, found: true };
  }
  if (offer.state !== 'pending') {
    const sameCounter = counter && offer.buyer_date === counterDate && offer.buyer_time === counter.start &&
      offer.buyer_time_end === (counter.end ?? null);
    const accepted = offer.state === 'accepted' && offer.status === 'confirmed' && offer.version === originalVersion + 1;
    if (offer.state === 'accepted' && !accepted) return { outcome: 'unavailable', locale, found: true };
    return { outcome: offer.state, locale, found: true, sameCounter, fixedDate,
      start: accepted ? offer.agreed_start : offer.fulfillment_time.slice(0, 5),
      end: accepted ? offer.agreed_end : offer.fulfillment_time_end?.slice(0, 5),
      alreadyProposed: offer.state === 'buyer_proposed' };
  }
  if (offer.status !== 'pending_confirmation' || offer.version !== originalVersion ||
      (!offer.upcoming && !offer.telegram_prompt_message_id)) {
    return { outcome: 'unavailable', locale, found: true };
  }
  if (promptBuyer || (accept && offer.telegram_prompt_message_id)) {
    if (!offer.telegram_prompt_message_id) {
      const agreementFee = offer.record_delivery_agreement ? offer.delivery_fee_rsd : null;
      const messageId = await promptBuyer(locale, offer.fulfillment, fixedDate, windowMinutes, bounds, agreementFee, offer.shared_scheduling);
      await client.query(`UPDATE belgrade_shop_schedule_offers SET telegram_prompt_message_id=$3
        WHERE order_id=$1 AND order_version=$2`, [id, originalVersion, messageId]);
    }
    return { outcome: 'awaiting_buyer_time', locale, found: true };
  }

  if (counter) {
    const { start, end } = counter;
    const date = counterDate;
    if (!date || !validTime.test(start) || (end && !validTime.test(end))) return invalid('format');
    if (windowMinutes && (!end || timeWindowMinutes(start, end) !== windowMinutes)) return invalid('duration');
    if (!validDate(date)) return invalid('date');
    if (end && end <= start) return invalid('window');
    if (!withinDeliveryHours(offer.fulfillment, start, end)) return invalid('deliveryHours');
    if (timeOnly && !withinDeliveryPreference(offer.delivery_preference, start, end)) return invalid('deliveryPreference');
    if (!await scheduleIsUpcoming(client, date, start)) return invalid('past');
    await client.query('UPDATE belgrade_shop_orders SET version=version+1, updated_at=now() WHERE id=$1', [id]);
    await client.query(`UPDATE belgrade_shop_schedule_offers SET state='buyer_proposed', buyer_date=$3, buyer_time=$4, buyer_time_end=$5
      WHERE order_id=$1 AND order_version=$2`, [id, originalVersion, date, start, end ?? null]);
    await notifyAdmin(client, id, offer.delivery_fee_rsd, date, start, end ?? null, 'schedule_countered');
    return { outcome: 'buyer_proposed', locale, found: true, sameCounter: true, fixedDate, start, end };
  }

  if (timeOnly && !accept) return invalid('format');
  if (accept) {
    if (offer.alternative_starts.length && !selectedStart && !chatId) return invalid('format');
    if (offer.alternative_starts.includes(selectedStart)) {
      offer.fulfillment_time = selectedStart;
      offer.fulfillment_time_end = twoHourEnd(selectedStart);
    } else if (selectedStart && selectedStart !== offer.fulfillment_time.slice(0, 5)) return invalid('format');
    if (!await scheduleIsUpcoming(client, offer.fulfillment_date, offer.fulfillment_time)) return invalid('past');
    if (!withinDeliveryHours(offer.fulfillment, offer.fulfillment_time, offer.fulfillment_time_end)) {
      return { outcome: 'outside_delivery_hours', locale, found: true };
    }
    if (offer.delivery_house_key) await lockAddress(client, { house: offer.delivery_house_key });
    if (!await checkOrderProducts(client, id, offer.fulfillment, { reserveStock: true })) return { outcome: 'unavailable', locale };
    await client.query(`UPDATE belgrade_shop_orders
      SET status='confirmed', delivery_fee_rsd=$2, fulfillment_date=$3, fulfillment_time=$4,
        fulfillment_time_end=$5, delivery_agreed_at=CASE WHEN $6 THEN now() ELSE delivery_agreed_at END,
        version=version+1, updated_at=now() WHERE id=$1`,
    [id, offer.delivery_fee_rsd, offer.fulfillment_date, offer.fulfillment_time, offer.fulfillment_time_end,
      offer.record_delivery_agreement]);
    await client.query(`INSERT INTO belgrade_shop_order_events
      (order_id, order_version, actor_id, status, delivery_fee_rsd, fulfillment_date, fulfillment_time)
      SELECT id, version, $2, status, delivery_fee_rsd, fulfillment_date, fulfillment_time FROM belgrade_shop_orders WHERE id=$1`,
    [id, offer.proposed_by]);
  } else {
    await client.query('UPDATE belgrade_shop_orders SET version=version+1, updated_at=now() WHERE id=$1', [id]);
  }
  const outcome = accept ? 'accepted' : 'declined';
  await client.query('UPDATE belgrade_shop_schedule_offers SET state=$3 WHERE order_id=$1 AND order_version=$2', [id, originalVersion, outcome]);
  await notifyAdmin(client, id, offer.delivery_fee_rsd, offer.fulfillment_date, offer.fulfillment_time,
    offer.fulfillment_time_end, 'schedule_' + outcome);
  return { outcome, locale, id, found: true, confirmed: accept,
    fulfillment: offer.fulfillment, telegramLinked: offer.telegram_linked,
    fixedDate, start: offer.fulfillment_time.slice(0, 5), end: offer.fulfillment_time_end?.slice(0, 5) };
}

function twoHourEnd(start) {
  return String(Number(start.slice(0, 2)) + 2).padStart(2, '0') + start.slice(2);
}

async function notifyAdmin(client, id, fee, date, start, end, event) {
  await client.query(`INSERT INTO belgrade_shop_notifications
    (order_id, order_version, channel, order_status, delivery_fee_rsd, fulfillment_date, fulfillment_time, fulfillment_time_end, event_kind)
    SELECT id, version, 'admin_telegram', status, $2, $3, $4, $5, $6 FROM belgrade_shop_orders WHERE id=$1`,
  [id, fee, date, start, end, event]);
}

module.exports = { checkOrderProducts, respondToSchedule, validDate, scheduleIsUpcoming, scheduleDateField, scheduleTimeField,
  scheduleTimePattern, deliveryHours, withinDeliveryHours, deliveryPreferences, deliveryPreferenceAvailable, saveDeliveryPreference,
  deliveryDateRequired, deliveryDateOptions, openDeliveryDates, openEmailAvailability, enqueueDeliveryDates, enqueueDeliveryPreference, saveDeliveryDate,
  deliveryPreferenceWindow, withinDeliveryPreference, timeWindowMinutes, deliveryDatesNotification, telegramDeliveryDatesNotification,
  twoHourEnd, scheduleAlternativeStarts };
