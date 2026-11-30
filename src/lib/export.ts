// Plūdė+: export your spots and catches as one CSV file (opens in Excel / Google Sheets) and share it.
import { Platform } from 'react-native';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import type { Catch, Spot } from './data';
import type { Lang } from './i18n';
import { fishName } from './format';
import { findWater } from './waters';

const cell = (v: unknown) => {
  const s = v === undefined || v === null ? '' : String(v);
  return /[",;\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const iso = (ms: number) => {
  const d = new Date(ms);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
};

export function buildCsv(spots: Spot[], catches: Catch[], lang: Lang): string {
  const rows: unknown[][] = [
    ['type', 'date', 'name_or_fish', 'water', 'length_cm', 'weight_kg', 'kept', 'bait', 'pressure_hpa', 'pressure_change_6h', 'air_c', 'wind_ms', 'wind_from_deg', 'lat', 'lng', 'note'],
  ];
  for (const c of catches)
    rows.push(['catch', iso(c.at), fishName(c.species, lang), c.waterId ? findWater(c.waterId)?.name ?? '' : '', c.lengthCm, c.weightKg, c.kept ? 1 : 0, c.bait, c.wx?.p, c.wx?.dp6, c.wx?.temp, c.wx?.wind, c.wx?.dir, c.lat || '', c.lng || '', '']);
  for (const s of spots) rows.push(['spot', iso(s.createdAt), s.name, '', '', '', '', '', '', '', '', '', '', s.lat, s.lng, s.note]);
  // BOM so Excel opens Lithuanian letters correctly.
  return '﻿' + rows.map((r) => r.map(cell).join(',')).join('\n');
}

// Returns false if there is nothing to export or sharing is not possible.
export async function exportCsv(spots: Spot[], catches: Catch[], lang: Lang): Promise<boolean> {
  if (!spots.length && !catches.length) return false;
  const csv = buildCsv(spots, catches, lang);
  const name = `plude-${new Date().toISOString().slice(0, 10)}.csv`;
  if (Platform.OS === 'web') {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = name;
    a.click();
    return true;
  }
  const f = new File(Paths.cache, name);
  if (f.exists) f.delete();
  f.create();
  f.write(csv);
  if (!(await Sharing.isAvailableAsync())) return false;
  await Sharing.shareAsync(f.uri, { mimeType: 'text/csv', dialogTitle: name, UTI: 'public.comma-separated-values-text' });
  return true;
}
