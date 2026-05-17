const payload = JSON.parse(document.getElementById('payload').textContent);
const map = L.map('map').setView([payload.target.lat, payload.target.lng], 14);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  attribution: '© OpenStreetMap'
}).addTo(map);
L.marker([payload.target.lat, payload.target.lng])
  .addTo(map)
  .bindPopup('<b>目標地點</b><br>' + payload.target.address);
for (const sp of Object.values(payload.specialties)) {
  L.circle([payload.target.lat, payload.target.lng], { radius: sp.radiusKm * 1000, color: '#3b82f6', fill: false, weight: 1 }).addTo(map);
  for (const c of sp.competitors) {
    L.circleMarker([c.lat, c.lng], { radius: 4, color: '#ef4444' }).addTo(map).bindPopup(c.name);
  }
}
