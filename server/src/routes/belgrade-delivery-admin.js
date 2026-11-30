const { requireAdmin } = require('../middleware');
const { resolveRoadDelivery, validRule, rulesConflict, readConfig, zoneColumns, settingsColumns, roadZoneIds } = require('../belgrade-delivery');
const { findRegisteredAddress } = require('../belgrade-addresses');
const { validGeometry } = require('../belgrade-delivery-geometry');
const { roadDelivery } = require('../belgrade-road-distance');
const { columns: promotionColumns, readPromotion, unreviewedFreeOrders,
  addressIdentity, applyPromotion, belgradeDate } = require('../belgrade-promotion');

const path = '/admin/shop/belgrade/delivery';
const version = { type: 'integer', minimum: 1, maximum: 2147483646 };
const amount = { type: 'integer', minimum: 0, maximum: 100000 };
const street = { type: 'string', minLength: 1, maxLength: 120 };
const area = { type: 'string', minLength: 1, maxLength: 100 };
const house = { type: 'string', minLength: 1, maxLength: 24 };
const number = { type: 'integer', minimum: 1, maximum: 999999 };
const rule = { type: 'object', additionalProperties: false, required: ['street'], properties: {
  street, area, house, from: number, to: number, side: { enum: ['all', 'odd', 'even'] }
} };
const zoneFields = {
  name: { type: 'string', minLength: 1, maxLength: 80 },
  feeRsd: amount,
  displayOrder: { type: 'integer', minimum: 0, maximum: 10000 },
  rules: { type: 'array', maxItems: 200, items: rule },
  geometry: { anyOf: [{ type: 'object', additionalProperties: false, required: ['type', 'coordinates'], properties: {
    type: { enum: ['Polygon', 'MultiPolygon'] }, coordinates: { type: 'array' }
  } }, { type: 'null' }] },
  state: { enum: ['draft', 'active', 'disabled'] }
};
const schema = (properties, required = Object.keys(properties)) => ({
  type: 'object', additionalProperties: false, properties, required
});
const requiredZoneFields = ['name', 'feeRsd', 'displayOrder', 'rules', 'state'];

async function change(db, reply, actor, edit) {
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');
    const { previous, current, zoneId, error } = await edit(client);
    if (error) {
      await client.query('ROLLBACK');
      const status = error === 'ZONE_NOT_FOUND' ? 404 : error === 'INVALID_ZONE_RULES' ? 400 : 409;
      return reply.code(status).send({ error });
    }
    if (current) {
      await client.query('INSERT INTO belgrade_delivery_changes (actor_id, zone_id, previous, current) VALUES ($1,$2,$3,$4)',
        [actor, zoneId ?? null, previous ?? null, current]);
    }
    await client.query('COMMIT');
    return current;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

function rejectZone(body, geometry = body.geometry ?? null, isRoadZone = false) {
  return !body.name.trim() || body.rules.some(rule => !validRule(rule)) ||
    !validGeometry(geometry) || (body.state !== 'draft' && !body.rules.length && !geometry && !isRoadZone);
}

module.exports = function registerBelgradeDeliveryAdmin(fastify, db, addressImportId = process.env.BELGRADE_ADDRESS_IMPORT_ID,
  road = roadDelivery()) {
  const options = { preHandler: requireAdmin };
  fastify.get(path, options, async (_request, reply) => {
    reply.header('Cache-Control', 'private, no-store');
    return readConfig(db);
  });
  fastify.get(path + '/promotion', options, async (_request, reply) => {
    reply.header('Cache-Control', 'private, no-store');
    return { ...await readPromotion(db), zoneIds: roadZoneIds,
      unreviewedOrders: await unreviewedFreeOrders(db), ready: Boolean(addressImportId) };
  });
  fastify.get(path + '/promotion-history', options, async (_request, reply) => {
    reply.header('Cache-Control', 'private, no-store');
    return { orders: await unreviewedFreeOrders(db) };
  });
  const rate = schema({ first: amount, repeat: amount });
  const date = { type: 'string', format: 'date' };
  fastify.put(path + '/promotion', { ...options, schema: { body: schema({
    enabled: { type: 'boolean' }, startsOn: date, endsOn: date,
    rates: schema(Object.fromEntries(roadZoneIds.map(id => [id, rate])), []), version
  }) } }, async (request, reply) => {
    const { enabled, startsOn, endsOn, rates, version } = request.body;
    if (startsOn > endsOn || (enabled && !Object.keys(rates).length)) {
      return reply.code(400).send({ error: 'PROMOTION_DATES_OR_ZONES' });
    }
    return change(db, reply, request.user.sub, async client => {
      const { rows: [previous] } = await client.query('SELECT ' + promotionColumns + ' FROM belgrade_delivery_promotion FOR UPDATE');
      if (previous.version !== version) return { error: 'DELIVERY_CHANGED' };
      if (enabled && !addressImportId) return { error: 'PROMOTION_ADDRESS_CATALOG_REQUIRED' };
      if (enabled && (await unreviewedFreeOrders(client)).length) return { error: 'PROMOTION_ADDRESS_HISTORY_REVIEW' };
      const { rows: [current] } = await client.query(`UPDATE belgrade_delivery_promotion
        SET enabled=$1, starts_on=$2, ends_on=$3, rates=$4, version=version+1 WHERE id=$5
        RETURNING ${promotionColumns}`, [enabled, startsOn, endsOn, rates, previous.id]);
      return { previous, current };
    });
  });
  fastify.post(path + '/preview', { ...options, schema: { body: schema({
    area, street, house, subtotalRsd: { type: 'integer', minimum: 0, maximum: 198000000 },
    includeDrafts: { type: 'boolean' }, apartment: { type: 'string', maxLength: 32 },
    simulation: { enum: ['first', 'repeat'] }, simulationDate: { type: 'string', format: 'date' }
  }, ['street', 'house', 'subtotalRsd']) } }, async (request, reply) => {
    reply.header('Cache-Control', 'private, no-store');
    const { settings, zones } = await readConfig(db);
    const address = request.body;
    const registered = addressImportId && address.area ? await findRegisteredAddress(db, addressImportId, address) : null;
    const quote = await resolveRoadDelivery(settings, zones, address, address.subtotalRsd, registered, road,
      address.includeDrafts, Boolean(addressImportId));
    const promotion = await readPromotion(db);
    const simulation = address.simulation;
    const date = (simulation && address.simulationDate) || belgradeDate.format(new Date());
    const result = await applyPromotion(db, quote, addressIdentity(registered, address.apartment),
      simulation ? { ...promotion, enabled: true } : promotion, date, simulation);
    if (result.kind === 'quoted') result.totalRsd = address.subtotalRsd + result.deliveryFeeRsd;
    return simulation ? { ...result, simulation } : result;
  });
  fastify.post(path + '/zones', { ...options, bodyLimit: 65536, schema: { body: schema(zoneFields, requiredZoneFields) } }, async (request, reply) => {
    const { name, feeRsd, displayOrder, rules, state, geometry = null } = request.body;
    if (state !== 'draft' || rejectZone(request.body)) return reply.code(400).send({ error: 'INVALID_ZONE_RULES' });
    return change(db, reply, request.user.sub, async client => {
      const { rows: [current] } = await client.query(
        'INSERT INTO belgrade_delivery_zones (name, fee_rsd, display_order, rules, geometry) VALUES ($1,$2,$3,$4,$5) RETURNING ' + zoneColumns,
        [name.trim(), feeRsd, displayOrder, JSON.stringify(rules), geometry]);
      return { current, zoneId: current.id };
    });
  });
  fastify.put(path + '/zones/:id', { ...options, bodyLimit: 65536, schema: {
    params: schema({ id: { type: 'string', pattern: '^[0-9a-fA-F]{8}-(?:[0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}$' } }),
    body: schema({ ...zoneFields, version }, [...requiredZoneFields, 'version'])
  } }, async (request, reply) => {
    const { id } = request.params;
    const { name, feeRsd, displayOrder, rules, state, version } = request.body;
    return change(db, reply, request.user.sub, async client => {
      await client.query('SELECT pg_advisory_xact_lock(170501, 52)');
      const { rows: [previous] } = await client.query('SELECT ' + zoneColumns + ' FROM belgrade_delivery_zones WHERE id=$1 FOR UPDATE', [id]);
      if (!previous) return { error: 'ZONE_NOT_FOUND' };
      if (previous.version !== version) return { error: 'DELIVERY_CHANGED' };
      const geometry = Object.hasOwn(request.body, 'geometry') ? request.body.geometry : previous.geometry;
      if (rejectZone(request.body, geometry, Boolean(road && roadZoneIds.includes(id)))) return { error: 'INVALID_ZONE_RULES' };
      if (state !== 'draft') {
        const { rows: otherZones } = await client.query(
          "SELECT rules FROM belgrade_delivery_zones WHERE id <> $1 AND state <> 'draft'", [id]);
        if (otherZones.some(zone => zone.rules.some(other => rules.some(rule => rulesConflict(rule, other))))) {
          return { error: 'ZONE_RULES_CONFLICT' };
        }
      }
      const { rows: [current] } = await client.query(
        'UPDATE belgrade_delivery_zones SET name=$2, fee_rsd=$3, display_order=$4, rules=$5, state=$6, geometry=$7, version=version+1 WHERE id=$1 RETURNING ' + zoneColumns,
        [id, name.trim(), feeRsd, displayOrder, JSON.stringify(rules), state, geometry]);
      return { previous, current, zoneId: id };
    });
  });
  fastify.put(path + '/settings', { ...options, schema: { body: schema({
    enabled: { type: 'boolean' },
    freeFromRsd: { anyOf: [{ ...amount, minimum: 1 }, { type: 'null' }] },
    version
  }) } }, async (request, reply) => {
    const { enabled, freeFromRsd, version } = request.body;
    return change(db, reply, request.user.sub, async client => {
      const { rows: [previous] } = await client.query('SELECT ' + settingsColumns + ' FROM belgrade_delivery_settings WHERE id FOR UPDATE');
      if (previous.version !== version) return { error: 'DELIVERY_CHANGED' };
      const { rows: [current] } = await client.query(
        'UPDATE belgrade_delivery_settings SET enabled=$1, free_from_rsd=$2, version=version+1 WHERE id RETURNING ' + settingsColumns,
        [enabled, freeFromRsd]);
      return { previous, current };
    });
  });
};
