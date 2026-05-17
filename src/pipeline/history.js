const SPECIALTIES = ['family_medicine','obstetrics','psychiatry','health_screening'];

export function buildHistory(snapshots) {
  const sorted = [...snapshots].sort((a,b) => a.asOf.localeCompare(b.asOf));
  const out = { quarters: sorted.map(s => s.asOf) };
  for (const sp of SPECIALTIES) {
    out[sp] = { fitScore: [], tam: [], revenueTotal: [] };
    for (const snap of sorted) {
      const s = snap.specialties[sp] || {};
      out[sp].fitScore.push(s.fitScore ?? null);
      out[sp].tam.push(s.tam ?? null);
      out[sp].revenueTotal.push(s.revenue?.total ?? null);
    }
  }
  return out;
}
