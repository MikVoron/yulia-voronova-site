const { spawn } = require('node:child_process');
const { createHash } = require('node:crypto');
const { createReadStream, createWriteStream } = require('node:fs');
const fs = require('node:fs/promises');
const path = require('node:path');
const readline = require('node:readline');
const { once } = require('node:events');
const { finished } = require('node:stream/promises');
const { searchKey } = require('../src/belgrade-addresses');

const urbanBelgrade = new Map([
  ['791016', 'Voždovac'], ['791024', 'Vračar'], ['791032', 'Zvezdara'], ['791059', 'Zemun'],
  ['791067', 'Novi Beograd'], ['791075', 'Palilula'], ['791083', 'Rakovica'],
  ['791091', 'Savski venac'], ['791105', 'Stari grad'], ['791113', 'Čukarica']
]);
const urbanSettlementField = new RegExp(',"?(?:' + [...urbanBelgrade.keys()].join('|') + ')"?,');
const pointPattern = /^POINT\s*\((-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\)$/i;
const outputColumns = ['address_id','street_id','settlement_id','district','street','house',
  'district_key','street_key','house_key','easting','northing'];

function parseCsv(line) {
  const values = [];
  const field = /(?:"((?:[^"]|"")*)"|([^,"]*))(,|$)/gy;
  let offset = 0;
  do {
    const match = field.exec(line);
    if (!match) throw Error('Unexpected RGZ CSV record format');
    values.push(match[1] === undefined ? match[2] : match[1].replace(/""/g, '"'));
    offset = field.lastIndex;
    if (!match[3]) return values;
  } while (offset <= line.length);
  throw Error('Unexpected RGZ CSV record separator');
}

function csvRow(fields) {
  return fields.map(value => '"' + String(value).replace(/"/g, '""') + '"').join(',') + '\n';
}

async function hashFile(file) {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  return hash.digest('hex');
}

async function readArchive(source, member, columns, consume) {
  const archive = spawn('tar', ['-xOf', source, member], { stdio: ['ignore', 'pipe', 'inherit'], windowsHide:true });
  const done = once(archive, 'exit');
  // Handle launch errors immediately even if stdout closes before we await the exit.
  done.catch(() => {});
  const lines = readline.createInterface({ input: archive.stdout, crlfDelay: Infinity });
  let indexes;
  try {
    for await (const line of lines) {
      if (!indexes) {
        const header = parseCsv(line.replace(/^\uFEFF/, ''));
        indexes = Object.fromEntries(columns.map(col => [col, header.indexOf(col)]));
        if (Object.values(indexes).some(index => index < 0)) throw Error('RGZ columns changed in ' + member);
        continue;
      }
      if (!urbanSettlementField.test(line)) continue;
      const row = parseCsv(line);
      const district = urbanBelgrade.get(row[indexes.naselje_maticni_broj]);
      if (district) await consume(row, indexes, district);
    }
    const [code] = await done;
    if (!indexes || code !== 0) throw Error('Could not read ' + member);
  } finally {
    if (archive.exitCode === null) archive.kill();
  }
}

async function prepare(streetsZip, housesZip, outputDirectory) {
  const output = path.resolve(outputDirectory);
  await fs.mkdir(output, { recursive:true });
  const [streetsHash,housesHash] = await Promise.all([hashFile(streetsZip),hashFile(housesZip)]);
  const report = {
    source:'https://data.gov.rs/sr/datasets/adresni-registar/',
    streetsSha256:streetsHash, housesSha256:housesHash, epsg:25834,
    districts:Object.fromEntries([...urbanBelgrade].map(([id,district])=>[id,{district,houses:0}])),
    activeHouses:0, importedHouses:0, skippedInactive:0, skippedWithoutPoint:0, unresolvedStreet:0, distinctStreets:0, ambiguousAddressKeys:0
  };
  const streets = new Map();
  await readArchive(streetsZip, 'ulica.csv', ['naselje_maticni_broj','ulica_maticni_broj','ulica_ime_lat','retired'],
    (row, i) => {
      if (row[i.retired]) return;
      const streetId = row[i.ulica_maticni_broj];
      const street = row[i.ulica_ime_lat].trim();
      if (!/^\d+$/.test(streetId) || !street) return;
      if (streets.has(streetId) && streets.get(streetId)!==street) throw Error('Conflicting official street ID ' + streetId);
      streets.set(streetId, street);
    });
  report.distinctStreets = streets.size;
  const tmp = path.join(output, 'addresses.csv.part');
  const stream = createWriteStream(tmp, { encoding:'utf8' });
  const completion = finished(stream);
  completion.catch(() => {});
  const seenIds = new Set();
  const locations = new Map();
  try {
    stream.write(csvRow(outputColumns));
    await readArchive(housesZip,'kucni_broj.csv',
      ['naselje_maticni_broj','kucni_broj_id','ulica_maticni_broj','ulica_ime_lat','kucni_broj_lat','vrsta_stanja_lat','retired','wkt'],
      async (row,i,district) => {
        if (row[i.vrsta_stanja_lat] !== 'AKTIVAN' || row[i.retired]) {
          report.skippedInactive++;
          return;
        }
        report.activeHouses++;
        const addressId = row[i.kucni_broj_id];
        const settlementId = row[i.naselje_maticni_broj];
        const streetId = row[i.ulica_maticni_broj];
        const street = streets.get(streetId);
        const house = row[i.kucni_broj_lat].trim();
        if (!street || !house) { report.unresolvedStreet++; return; }
        const point = pointPattern.exec(row[i.wkt]);
        if (!point || !point.slice(1).every(v=>Number.isFinite(Number(v)))) { report.skippedWithoutPoint++; return; }
        if (!/^\d+$/.test(addressId) || seenIds.has(addressId)) throw Error('Invalid or duplicate official address ID');
        seenIds.add(addressId);
        const keys = [searchKey(district),searchKey(street),searchKey(house).replace(/\s+/g,'')];
        const locationKey = keys.join('\u0000');
        locations.set(locationKey,(locations.get(locationKey) ?? 0)+1);
        if (!stream.write(csvRow([addressId,streetId,settlementId,district,street,house,...keys,point[1],point[2]]))) await once(stream,'drain');
        report.importedHouses++;
        report.districts[settlementId].houses++;
      });
    if ([...Object.values(report.districts)].some(item=>item.houses===0)) throw Error('Urban settlement coverage is incomplete');
    report.ambiguousAddressKeys = [...locations.values()].filter(count=>count>1).length;
    stream.end();
    await completion;
    await fs.rename(tmp,path.join(output,'addresses.csv'));
    await fs.writeFile(path.join(output,'report.json'),JSON.stringify(report,null,2)+'\n');
    console.log(JSON.stringify(report));
  } catch (error) {
    stream.destroy();
    throw error;
  }
}

if (require.main === module) {
  const [streetsZip,housesZip,output] = process.argv.slice(2);
  if (!streetsZip || !housesZip || !output) {
    console.error('Usage: node server/ops/prepare-belgrade-addresses.cjs streets.zip houses.zip output-directory');
    process.exitCode = 2;
  } else prepare(streetsZip,housesZip,output).catch(error=>{console.error(error.message);process.exitCode=1;});
}

module.exports = { parseCsv };
