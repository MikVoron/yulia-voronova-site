const { createHash } = require('node:crypto');
const { containsAddress } = require('./belgrade-delivery-geometry');
const roadZoneIds = [
  '9cfa4b41-1765-4ed4-aa8d-ec176bac8861',
  '9cfa4b41-1765-4ed4-aa8d-ec176bac8862',
  '9cfa4b41-1765-4ed4-aa8d-ec176bac8863'
];
const cyrillic = 'абвгдђежзијклљмнњопрстћуфхцчџш';
const latin = ['a', 'b', 'v', 'g', 'd', 'đ', 'e', 'ž', 'z', 'i', 'j', 'k', 'l', 'lj', 'm', 'n', 'nj', 'o', 'p', 'r', 's', 't', 'ć', 'u', 'f', 'h', 'c', 'č', 'dž', 'š'];
const letters = new Map([...cyrillic].map((letter, index) => [letter, latin[index]]));

function normalize(value = '') {
  return value.normalize('NFKC').trim().toLowerCase().replace(/\p{Script=Cyrillic}/gu, letter => letters.get(letter) ?? letter)
    .replace(/\s+/g, ' ');
}

function houseNumber(value = '') {
  return normalize(value).replace(/\s+(?=[\p{L}/])/gu, '');
}

function rulePriority(rule) {
  if (rule.house) return 3;
  if (rule.from !== undefined) return 2;
  return 1;
}

function match(rule, address, number) {
  if (normalize(rule.street) !== address.street ||
      (address.area && rule.area && normalize(rule.area) !== address.area)) return false;
  if (rule.house) return houseNumber(rule.house) === address.house;
  if (rule.from === undefined) return true;
  return number >= rule.from && number <= rule.to &&
    (!rule.side || rule.side === 'all' || number % 2 === Number(rule.side === 'odd'));
}

function quoteDelivery(settings, zones, { area, street, house, subtotalRsd, includeDrafts = false }) {
  if (!settings.enabled) return { kind: 'unavailable', reason: 'delivery_disabled' };
  const address = { area: normalize(area), street: normalize(street), house: houseNumber(house) };
  const matchNumber = /^([1-9]\d{0,5})(?:[\p{L}]|\/[1-9]\d{0,5}[\p{L}]?)?$/u.exec(address.house);
  if (!address.street || !/[\p{L}\d]/u.test(address.house)) return { kind: 'incomplete' };
  if (!matchNumber) return { kind: 'manual', reason: 'unmatched' };
  const streetRules = zones.flatMap(zone => (zone.state !== 'draft' || includeDrafts)
    ? zone.rules.filter(rule => normalize(rule.street) === address.street).map(rule => ({ rule, zone })) : []);
  if (!address.area && new Set(streetRules.map(({ rule }) => normalize(rule.area)).filter(Boolean)).size > 1) {
    return { kind: 'manual', reason: 'ambiguous' };
  }
  const candidates = streetRules.filter(({ rule }) => match(rule, address, Number(matchNumber[1])));
  if (!candidates.length) return { kind: 'manual', reason: 'unmatched' };
  const priority = Math.max(...candidates.map(({ rule }) => rulePriority(rule)));
  const best = new Map(candidates.filter(({ rule }) => rulePriority(rule) === priority).map(({ zone }) => [zone.id, zone]));
  if (best.size !== 1) return { kind: 'manual', reason: 'ambiguous' };
  const [zone] = best.values();
  return zoneQuote(settings, zone, subtotalRsd);
}

function zoneQuote(settings, zone, subtotalRsd) {
  const zoneInfo = { zoneId: zone.id, zoneName: zone.name, zoneState: zone.state };
  if (zone.state === 'disabled') return { kind: 'unavailable', reason: 'zone_disabled', ...zoneInfo };
  const deliveryFeeRsd = settings.freeFromRsd !== null && subtotalRsd >= settings.freeFromRsd ? 0 : zone.feeRsd;
  return { kind: 'quoted', ...zoneInfo, standardDeliveryFeeRsd: zone.feeRsd,
    rateReason: deliveryFeeRsd < zone.feeRsd ? 'free_subtotal' : 'standard',
    deliveryFeeRsd, totalRsd: subtotalRsd + deliveryFeeRsd };
}

function validRule(rule) {
  if (!normalize(rule.street) || (rule.area !== undefined && !normalize(rule.area))) return false;
  const hasRange = rule.from !== undefined || rule.to !== undefined || rule.side !== undefined;
  if (rule.house !== undefined) {
    return !hasRange && /^[1-9]\d{0,5}(?:[\p{L}]|\/[1-9]\d{0,5}[\p{L}]?)?$/u.test(houseNumber(rule.house));
  }
  return !hasRange || (rule.from !== undefined && rule.to !== undefined && rule.from <= rule.to &&
    (!rule.side || rule.side === 'all' || rule.from !== rule.to || rule.from % 2 === Number(rule.side === 'odd')));
}

function rulesConflict(a, b) {
  const priority = rulePriority(a);
  if (priority !== rulePriority(b) || normalize(a.street) !== normalize(b.street) ||
      (a.area && b.area && normalize(a.area) !== normalize(b.area))) return false;
  if (priority === 3) return houseNumber(a.house) === houseNumber(b.house);
  if (priority === 1) return true;
  const first = Math.max(a.from, b.from);
  const last = Math.min(a.to, b.to);
  if (first > last) return false;
  const sideA = a.side ?? 'all';
  const sideB = b.side ?? 'all';
  if (sideA !== 'all' && sideB !== 'all' && sideA !== sideB) return false;
  const side = sideA === 'all' ? sideB : sideA;
  return side === 'all' || first < last || first % 2 === Number(side === 'odd');
}

const zoneColumns = 'id, name, fee_rsd AS "feeRsd", display_order AS "displayOrder", rules, geometry, state, version';
const settingsColumns = 'enabled, free_from_rsd AS "freeFromRsd", version';

async function readConfig(db) {
  const { rows: [config] } = await db.query(`SELECT (SELECT row_to_json(s) FROM (SELECT ${settingsColumns} FROM belgrade_delivery_settings WHERE id) s) AS settings,
    coalesce((SELECT jsonb_agg(to_jsonb(z) ORDER BY z."displayOrder", z.name, z.id)
      FROM (SELECT ${zoneColumns} FROM belgrade_delivery_zones) z), '[]'::jsonb) AS zones`);
  return config;
}

function resolveDelivery(settings, zones, address, subtotalRsd, registeredAddress, includeDrafts = false,
  requireRegistered = false, useCityFallback = true) {
  const matchedAddress = registeredAddress ?? address;
  const eligibleZones = requireRegistered && !registeredAddress
    ? zones.map(zone => ({ ...zone, rules: zone.state === 'disabled' ? zone.rules : zone.rules.filter(rule => rule.house) }))
    : zones;
  const result = quoteDelivery(settings, eligibleZones, { ...matchedAddress, subtotalRsd, includeDrafts });
  if (registeredAddress && result.kind === 'manual' && result.reason === 'unmatched') {
    const candidates = zones.filter(zone => (zone.state !== 'draft' || includeDrafts) &&
      zone.geometry && containsAddress(zone.geometry, registeredAddress));
    if (candidates.length > 1) return { kind: 'manual', reason: 'ambiguous' };
    const fallback = candidates[0] ?? (useCityFallback &&
      zones.find(zone => zone.id === roadZoneIds[2] && (zone.state !== 'draft' || includeDrafts)));
    if (fallback) return zoneQuote(settings, fallback, subtotalRsd);
  }
  return result;
}

async function resolveRoadDelivery(settings, zones, address, subtotalRsd, registeredAddress, road,
  includeDrafts = false, requireRegistered = false) {
  const result = resolveDelivery(settings, zones, address, subtotalRsd, registeredAddress,
    includeDrafts, requireRegistered, !road);
  if (!road || !registeredAddress || result.kind !== 'manual' || result.reason !== 'unmatched') return result;

  const distance = await road.distance(registeredAddress);
  if (distance === null) return { kind: 'manual', reason: 'route_unavailable' };

  const index = road.limits.findIndex(limit => distance <= limit);
  if (index === -1) return { kind: 'manual', reason: 'outside_road_range', routeDistanceMetres: Math.round(distance) };
  const zone = zones.find(zone => zone.id === roadZoneIds[index] && (zone.state !== 'draft' || includeDrafts));
  if (!zone) return result;
  return { ...zoneQuote(settings, zone, subtotalRsd), routeDistanceMetres: Math.round(distance) };
}

async function checkoutQuote(settings, zones, address, subtotalRsd, registeredAddress,
  requireRegistered = false, road = null, applyRate = result => result) {
  const { routeDistanceMetres, ...zoneResult } = await resolveRoadDelivery(settings, zones, address, subtotalRsd,
    registeredAddress, road, false, requireRegistered);
  const result = await applyRate(zoneResult);
  if (result.kind === 'quoted') result.totalRsd = subtotalRsd + result.deliveryFeeRsd;
  if (result.kind !== 'quoted' && result.kind !== 'manual') return result;
  const key = createHash('sha256')
    .update(JSON.stringify([normalize(address.area), normalize(address.street), houseNumber(address.house),
      normalize(address.apartment), registeredAddress?.id ?? null, subtotalRsd, result]))
    .digest('hex');
  return { ...result, key };
}

module.exports = { quoteDelivery, validRule, rulesConflict, readConfig, zoneColumns, settingsColumns,
  checkoutQuote, resolveDelivery, resolveRoadDelivery, normalize, houseNumber, roadZoneIds };
