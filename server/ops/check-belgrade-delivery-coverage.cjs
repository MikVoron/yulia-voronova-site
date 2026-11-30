const fs = require('node:fs');
const readline = require('node:readline');
const { parseCsv } = require('./prepare-belgrade-addresses.cjs');
const { resolveDelivery } = require('../src/belgrade-delivery');
const { validGeometry } = require('../src/belgrade-delivery-geometry');

async function check(source, { settings, zones }) {
  if (zones.some(zone => !validGeometry(zone.geometry ?? null))) throw new Error('Invalid delivery geometry');
  const stream = readline.createInterface({ input: fs.createReadStream(source), crlfDelay: Infinity });
  const addresses = [];
  const occurrences = new Map();
  let first = true;
  for await (const line of stream) {
    if (first) {
      first = false;
      if (parseCsv(line).join(',') !== 'address_id,street_id,settlement_id,district,street,house,district_key,street_key,house_key,easting,northing') {
        throw new Error('Unexpected prepared address columns');
      }
      continue;
    }
    const [id,,,area,street,house,districtKey,streetKey,houseKey,x,y] = parseCsv(line);
    const key = [districtKey,streetKey,houseKey].join('\u0000');
    const address = { id,area,street,house,easting:Number(x),northing:Number(y) };
    if (!id || !Number.isFinite(address.easting) || !Number.isFinite(address.northing)) throw new Error('Invalid prepared address');
    addresses.push({key,address});
    occurrences.set(key, (occurrences.get(key) ?? 0) + 1);
  }
  if (!addresses.length) throw new Error('Prepared address catalog is empty');
  const totals = { addresses:addresses.length, quoted:0, manual:0, unavailable:0, manualReasons:{}, zones:{} };
  for (const { key,address } of addresses) {
    const registered = occurrences.get(key) === 1 ? address : null;
    const result = resolveDelivery(settings,zones,address,1000,registered,true,true);
    const kind = result.kind === 'incomplete' ? 'manual' : result.kind;
    totals[kind]++;
    if (kind === 'manual') {
      const reason = result.reason ?? 'incomplete';
      totals.manualReasons[reason] = (totals.manualReasons[reason] ?? 0) + 1;
    }
    if (result.kind === 'quoted') {
      const row = totals.zones[result.zoneId] ??= { zone:result.zoneName, tariffRsd:result.deliveryFeeRsd, addresses:0 };
      row.addresses++;
    }
  }
  return totals;
}

async function main() {
  const [source, configFile] = process.argv.slice(2);
  if (!source || !configFile) throw new Error('Usage: node server/ops/check-belgrade-delivery-coverage.cjs addresses.csv zones.json');
  console.log(JSON.stringify(await check(source,JSON.parse(fs.readFileSync(configFile,'utf8'))),null,2));
}

main().catch(error=>{console.error(error.message);process.exitCode=1;});
