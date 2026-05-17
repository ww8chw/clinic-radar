import { parse } from 'csv-parse/sync';

const SPECIALTY_KEYWORDS = {
  family_medicine: ['家醫科','一般科'],
  obstetrics:      ['婦產科','婦科','產科'],
  psychiatry:      ['精神科','身心科'],
  health_screening:['健康檢查','預防保健'],
};

export function parseNhiFacilities(csvText) {
  const records = parse(csvText, { columns: true, skip_empty_lines: true });
  return records.map(r => ({
    code: r['醫事機構代碼'],
    name: r['醫事機構名稱'],
    facilityType: r['醫事機構種類'],
    address: r['地址'],
    phone: r['電話'],
    specialties: (r['診療科別'] || '').split(/[;,；、]/).map(s => s.trim()).filter(Boolean),
    lng: Number(r['經度']),
    lat: Number(r['緯度']),
  }));
}

export function hasSpecialty(facility, specialty) {
  const keywords = SPECIALTY_KEYWORDS[specialty] || [];
  return facility.specialties.some(s => keywords.some(k => s.includes(k)));
}
