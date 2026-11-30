// RGZ stores coordinates in ETRS89 / UTM zone 34N (EPSG:25834).
const kitchen = { easting: 456827.44, northing: 4961213.72 }; // Sarajevska 36, RGZ address 3202731
const semimajorAxis = 6378137;
const flattening = 1 / 298.257222101;
const eccentricitySquared = flattening * (2 - flattening);
const secondEccentricitySquared = eccentricitySquared / (1 - eccentricitySquared);
const scale = 0.9996;

function routeCoordinate({ easting, northing }) {
  if (!Number.isFinite(easting) || !Number.isFinite(northing) ||
      easting < 100000 || easting > 900000 || northing < 4500000 || northing > 5300000) return null;

  // Inverse Transverse Mercator series about the central meridian (21° E).
  const e2 = eccentricitySquared;
  const mu = northing / (scale * semimajorAxis * (1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256));
  const root = Math.sqrt(1 - e2);
  const n = (1 - root) / (1 + root);
  const foot = mu + (3 * n / 2 - 27 * n ** 3 / 32) * Math.sin(2 * mu) +
    (21 * n ** 2 / 16 - 55 * n ** 4 / 32) * Math.sin(4 * mu) +
    151 * n ** 3 / 96 * Math.sin(6 * mu) + 1097 * n ** 4 / 512 * Math.sin(8 * mu);
  const cosine = Math.cos(foot);
  const tangent = Math.tan(foot);
  const t = tangent ** 2;
  const c = secondEccentricitySquared * cosine ** 2;
  const curvature = 1 - e2 * Math.sin(foot) ** 2;
  const d = (easting - 500000) * Math.sqrt(curvature) / (semimajorAxis * scale);
  const latitude = foot - tangent * curvature / (1 - e2) *
    (d ** 2 / 2 - (5 + 3 * t + 10 * c - 4 * c ** 2 - 9 * secondEccentricitySquared) * d ** 4 / 24 +
      (61 + 90 * t + 298 * c + 45 * t ** 2 - 252 * secondEccentricitySquared - 3 * c ** 2) * d ** 6 / 720);
  const longitudeOffset = (d - (1 + 2 * t + c) * d ** 3 / 6 +
    (5 - 2 * c + 28 * t - 3 * c ** 2 + 8 * secondEccentricitySquared + 24 * t ** 2) * d ** 5 / 120) / cosine;
  return [21 + longitudeOffset * 180 / Math.PI, latitude * 180 / Math.PI].map(value => value.toFixed(6)).join(',');
}

function roadDelivery(config = process.env, fetchRoute = fetch) {
  const port = config.BELGRADE_OSRM_PORT;
  if (!port) return null;
  const limits = (config.BELGRADE_ROAD_LIMITS_METRES ?? '3000,7000,12000').split(',').map(Number);
  if (!/^\d{1,5}$/.test(port) || Number(port) < 1 || Number(port) > 65535 ||
      limits.length !== 3 || limits.some((limit, index) =>
        !Number.isSafeInteger(limit) || limit <= (limits[index - 1] ?? 0) || limit > 50000)) {
    throw new Error('Invalid Belgrade road delivery configuration');
  }
  const origin = routeCoordinate(kitchen);
  return {
    limits,
    async distance(address) {
      const target = routeCoordinate(address);
      if (!target) return null;
      const url = `http://127.0.0.1:${port}/route/v1/driving/${origin};${target}?overview=false&steps=false&radiuses=100;100`;
      try {
        const response = await fetchRoute(url, { signal: AbortSignal.timeout(1200), redirect: 'error' });
        if (!response.ok) return null;
        const result = await response.json();
        const distance = result.code === 'Ok' ? result.routes?.[0]?.distance : null;
        return Number.isFinite(distance) && distance >= 0 ? distance : null;
      } catch {
        return null;
      }
    }
  };
}

module.exports = { roadDelivery };
