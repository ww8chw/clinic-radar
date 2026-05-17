const R = 6371; // 地球半徑 km

export function haversineKm(a, b) {
  const toRad = d => d * Math.PI / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h = Math.sin(dLat/2)**2 + Math.cos(lat1)*Math.cos(lat2)*Math.sin(dLng/2)**2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function withinRadius(center, points, radiusKm) {
  return points
    .map(p => ({ ...p, distanceKm: haversineKm(center, p) }))
    .filter(p => p.distanceKm <= radiusKm);
}
