// Both the address register and these polygons use EPSG:25834, in metres.
function polygons(shape) {
  if (shape?.type === 'Polygon') return [shape.coordinates];
  if (shape?.type === 'MultiPolygon') return shape.coordinates;
  return [];
}

function validGeometry(shape) {
  if (shape === null) return true;
  if (!shape || !['Polygon', 'MultiPolygon'].includes(shape.type)) return false;
  const parts = polygons(shape);
  if (!Array.isArray(parts) || !parts.length) return false;
  let vertices = 0;
  return parts.every(part => Array.isArray(part) && part.length && part.every(ring => {
    if (!Array.isArray(ring) || ring.length < 4) return false;
    vertices += ring.length;
    if (vertices > 1500 || ring.some(point => !Array.isArray(point) || point.length !== 2 ||
        !point.every(Number.isFinite) || point[0] < 100000 || point[0] > 900000 ||
        point[1] < 0 || point[1] > 10000000)) return false;
    const first = ring[0];
    const last = ring.at(-1);
    return first[0] === last[0] && first[1] === last[1] &&
      new Set(ring.slice(0, -1).map(point => point.join(','))).size >= 3;
  }));
}

function insideRing(x, y, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 2; i < ring.length - 1; j = i++) {
    const [ax, ay] = ring[i];
    const [bx, by] = ring[j];
    const cross = (bx - ax) * (y - ay) - (by - ay) * (x - ax);
    if (Math.abs(cross) < 1e-8 && x >= Math.min(ax, bx) && x <= Math.max(ax, bx) &&
        y >= Math.min(ay, by) && y <= Math.max(ay, by)) return true;
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside;
  }
  return inside;
}

function containsAddress(shape, { easting, northing }) {
  return polygons(shape).some(([outer, ...holes]) =>
    insideRing(easting, northing, outer) && !holes.some(hole => insideRing(easting, northing, hole)));
}

module.exports = { validGeometry, containsAddress };
