const { normalize } = require('./belgrade-delivery');

const columns = 'id, enabled, starts_on::text AS "startsOn", ends_on::text AS "endsOn", rates, version';
const belgradeDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Belgrade',
  year: 'numeric', month: '2-digit', day: '2-digit' });

async function readPromotion(db, lock = false) {
  const { rows: [promotion] } = await db.query('SELECT ' + columns + ' FROM belgrade_delivery_promotion' + (lock ? ' FOR SHARE' : ''));
  return promotion;
}

async function unreviewedFreeOrders(db) {
  const { rows } = await db.query(`SELECT id::text AS "orderNumber", public_code AS "publicCode"
    FROM belgrade_shop_orders WHERE fulfillment = 'delivery' AND status <> 'cancelled'
      AND delivery_fee_rsd = 0 AND delivery_address_key IS NULL
      AND delivery_rate_reason IS DISTINCT FROM 'outside_reviewed'
    ORDER BY id DESC LIMIT 25`);
  return rows;
}

function addressIdentity(registered, apartment = '') {
  if (!registered) return null;
  const unit = normalize(apartment).replace(/^(?:stan|apt\.?|kv\.?)\s+/u, '')
    .replace(/\s+/g, '').replace(/^0+(?=[0-9])/u, '');
  if (unit && !/^[\p{L}\d]+(?:[-/][\p{L}\d]+)*$/u.test(unit)) return null;
  const house = 'rgz:belgrade:' + registered.id;
  return { house, key: house + ':' + unit };
}

async function lockAddress(db, identity) {
  await db.query('SELECT pg_advisory_xact_lock(171029, hashtext($1))', [identity.house]);
}

async function classifyAddress(db, identity) {
  const { rows: [history] } = await db.query(`SELECT
      coalesce(bool_or(delivery_address_key = $2), false) AS same,
      coalesce(bool_or(delivery_address_key <> $2 AND ($2 = $1 || ':' OR delivery_address_key = $1 || ':')), false) AS ambiguous
    FROM belgrade_shop_orders
    WHERE delivery_house_key = $1 AND fulfillment = 'delivery'
      AND (status = 'completed' OR (delivery_fee_rsd = 0 AND status IN ('pending_confirmation', 'confirmed')))`,
  [identity.house, identity.key]);
  return history.same ? 'repeat' : history.ambiguous ? null : 'first';
}

function activePromotionRates(promotion, date) {
  return promotion?.enabled && date >= promotion.startsOn && date <= promotion.endsOn
    ? promotion.rates : null;
}

async function applyPromotion(db, quote, identity, promotion, date, simulatedVisit) {
  const rate = activePromotionRates(promotion, date)?.[quote.zoneId];
  const visit = identity ? simulatedVisit ?? await classifyAddress(db, identity) : null;
  if (quote.kind !== 'quoted') return { ...quote, visit };
  const freeForAllOrders = rate?.first === 0 && rate?.repeat === 0;
  if (rate && !visit && !freeForAllOrders) return { kind: 'manual', reason: 'promotion_address_review',
    zoneId: quote.zoneId, zoneName: quote.zoneName, standardDeliveryFeeRsd: quote.standardDeliveryFeeRsd };
  const promoFee = freeForAllOrders ? 0 : rate?.[visit];
  if (promoFee === undefined || promoFee > quote.deliveryFeeRsd) return { ...quote, visit };
  return { ...quote, visit, deliveryFeeRsd: promoFee,
    ...(freeForAllOrders && { freeDeliveryThrough: promotion.endsOn }),
    rateReason: visit === 'first' ? 'promotion_first' : visit === 'repeat' ? 'promotion_repeat' : 'promotion_all',
    promotionId: promotion.id };
}

module.exports = { columns, readPromotion, unreviewedFreeOrders, belgradeDate, addressIdentity, lockAddress, activePromotionRates, applyPromotion };
