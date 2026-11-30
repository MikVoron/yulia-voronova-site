const { normalize, houseNumber } = require('./belgrade-delivery');

function searchKey(value) {
  return value.normalize('NFKD').toLowerCase().replace(/\p{M}/gu, '').replace(/đ/g, 'dj').trim().replace(/\s+/g, ' ');
}

const cityAliases = new Set(['beograd', 'belgrade', 'belgrad']);
const russianAliases = new Map([
  ['saraevskaja', 'sarajevska'], ['sarajevskaja', 'sarajevska'],
  ['saraevskaia', 'sarajevska'], ['saraevskaя', 'sarajevska'],
  ['krunskaя', 'krunska'], ['krunskaja', 'krunska']
]);

function lookupKey(text) {
  const key = searchKey(normalize(text));
  return russianAliases.get(key) ?? key;
}

function prefix(value) {
  return value.replace(/[\\%_]/g, '\\$&') + '%';
}

async function suggestAddresses(db, importId, { field, area = '', street = '', query = '' }) {
  const key = lookupKey;
  const district = key(area);
  const streetName = key(street);
  const term = key(query);
  if (field === 'area') {
    const { rows } = await db.query(`SELECT DISTINCT district AS value FROM belgrade_addresses
      WHERE import_id=$1 AND district_key LIKE $2 ORDER BY value LIMIT 10`, [importId, prefix(term)]);
    return rows;
  }
  if (!district || (field === 'street' && term.length < 2)) return [];
  if (field === 'street') {
    const { rows } = await db.query(`SELECT DISTINCT street AS value FROM belgrade_addresses
      WHERE import_id=$1 AND district_key=$2 AND street_key LIKE $3 ORDER BY value LIMIT 10`, [importId, district, prefix(term)]);
    return rows;
  }
  if (!streetName) return [];
  const { rows } = await db.query(`SELECT DISTINCT house AS value FROM belgrade_addresses
    WHERE import_id=$1 AND district_key=$2 AND street_key=$3 AND house_key LIKE $4
    ORDER BY value LIMIT 12`, [importId, district, streetName, prefix(searchKey(houseNumber(query)).replace(/\s+/g, ''))]);
  return rows;
}

async function findRegisteredAddress(db, importId, address) {
  const district = lookupKey(address.area);
  const { rows: [lookup] } = await db.query(`SELECT coalesce((SELECT jsonb_agg(to_jsonb(m)) FROM (
    SELECT address_id AS id, district AS area, street, house, easting, northing FROM belgrade_addresses
    WHERE import_id=$1 AND ($2::text IS NULL OR district_key=$2) AND street_key=$3 AND house_key=$4
    ORDER BY address_id LIMIT 2) m), '[]'::jsonb) AS matches
    FROM belgrade_address_imports WHERE id=$1`, [
    importId, cityAliases.has(district) ? null : district, lookupKey(address.street),
    searchKey(houseNumber(address.house)).replace(/\s+/g, '')
  ]);
  if (!lookup) throw new Error('Belgrade address catalog version is not installed');
  return lookup.matches.length === 1 ? lookup.matches[0] : null;
}

module.exports = { findRegisteredAddress, searchKey, suggestAddresses };
