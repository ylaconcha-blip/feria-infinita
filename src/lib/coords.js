// Convierte item.coordenadas ([lat,lng] o "lat, lng") en [lat, lng] numéricos, o null si no es válido
export function parseCoords(c) {
  if (!c) return null;
  const a = Array.isArray(c) ? c : String(c).split(',');
  const lat = parseFloat(a[0]);
  const lng = parseFloat(a[1]);
  return Number.isNaN(lat) || Number.isNaN(lng) ? null : [lat, lng];
}
