// All named Lithuanian lakes, ponds, reservoirs, rivers, streams and canals, built from OpenStreetMap
// (© OpenStreetMap contributors, ODbL) by scripts/build-waters.py. Stored in the app: search works offline.
import raw from './waters-lt.json';
import { Pos } from './geo';

export type WaterKind = 'lake' | 'pond' | 'reservoir' | 'lagoon' | 'river' | 'stream' | 'canal';
export type Water = {
  id: string;
  name: string;
  kind: WaterKind;
  lat: number;
  lng: number;
  muni?: string; // municipality (several for long rivers, comma separated)
  size?: number; // hectares for still water, km for rivers
};

type Row = [string, string, string, number, number, number[], number, number[]?, string[]?];
const KINDS: Record<string, WaterKind> = { l: 'lake', p: 'pond', r: 'reservoir', g: 'lagoon', R: 'river', s: 'stream', c: 'canal' };
const data = raw as unknown as { m: string[]; w: Row[] };

export const isRiver = (k: WaterKind) => k === 'river' || k === 'stream' || k === 'canal';

const PTS = new Map<string, number[]>();
const ALT = new Map<string, string[]>();
export const WATERS: Water[] = data.w.map((r) => {
  if (r[7]?.length) PTS.set(r[0], r[7]);
  if (r[8]?.length) ALT.set(r[0], r[8]);
  return {
    id: r[0],
    name: r[1],
    kind: KINDS[r[2]] ?? 'lake',
    lat: r[3] / 1e4,
    lng: r[4] / 1e4,
    muni: r[5].length ? r[5].map((i) => data.m[i]).join(', ') : undefined,
    size: r[6],
  };
});
const BY_ID = new Map(WATERS.map((w) => [w.id, w]));

export function findWater(id: string): Water | undefined {
  return BY_ID.get(id);
}

// Fast flat-earth distance, fine inside Lithuania.
const KX = 111.32 * Math.cos((55.2 * Math.PI) / 180);
const KY = 110.54;
const d2 = (lat1: number, lng1: number, lat2: number, lng2: number) => {
  const x = (lng1 - lng2) * KX;
  const y = (lat1 - lat2) * KY;
  return x * x + y * y;
};

// Distance from a point to the water body in km: to the nearest point of a river, or to a lake's shore (0 inside).
export function waterDistKm(w: Water, p: Pos): number {
  const centre = Math.sqrt(d2(p.lat, p.lng, w.lat, w.lng));
  let km = isRiver(w.kind) ? centre : Math.max(0, centre - Math.sqrt(((w.size ?? 0) * 0.01) / Math.PI));
  const pts = PTS.get(w.id);
  if (pts) {
    let best = Infinity;
    for (let i = 0; i < pts.length; i += 2) best = Math.min(best, d2(p.lat, p.lng, pts[i] / 1e4, pts[i + 1] / 1e4));
    km = Math.min(km, Math.sqrt(best));
  }
  return km;
}

let last: { key: string; w: Water } | null = null;
// The water body you are at (or closest to).
export function nearestWaterTo(p: Pos): Water {
  const key = `${p.lat.toFixed(4)},${p.lng.toFixed(4)}`;
  if (last?.key === key) return last.w;
  let best = WATERS[0];
  let bd = Infinity;
  for (const w of WATERS) {
    // quick skip: centre more than 60 km away and no shape points
    if (!PTS.has(w.id) && d2(p.lat, p.lng, w.lat, w.lng) > 3600) continue;
    const d = waterDistKm(w, p);
    if (d < bd) {
      bd = d;
      best = w;
    }
  }
  last = { key, w: best };
  return best;
}

export function watersNear(p: Pos, n: number): Water[] {
  return WATERS.map((w) => ({ w, d: d2(p.lat, p.lng, w.lat, w.lng) }))
    .filter((x) => x.d < 2500)
    .map((x) => ({ w: x.w, d: waterDistKm(x.w, p) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, n)
    .map((x) => x.w);
}

export const normName = (v: string) => v.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const NAMES = WATERS.map((w) => normName(`${w.name} ${(ALT.get(w.id) ?? []).join(' ')} ${w.muni ?? ''}`));
const weight = (w: Water) => (w.size ?? 0) * (isRiver(w.kind) ? 30 : 1);

// Search by name (no Lithuanian letters needed); the words can also match the municipality ("baltis moletu").
export function searchWaters(q: string, limit = 50): Water[] {
  const words = normName(q.trim()).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const hits: { w: Water; score: number }[] = [];
  WATERS.forEach((w, i) => {
    const hay = NAMES[i];
    // "sartai" should find "Sartų ežeras": a word also matches by its stem (Lithuanian endings change).
    if (!words.every((x) => hay.includes(x) || (x.length >= 5 && hay.includes(x.slice(0, x.length - 2))))) return;
    const name = normName(w.name);
    const first = words[0];
    const stem = first.length >= 5 ? first.slice(0, -2) : first;
    const score = name === words.join(' ') ? 0 : name.startsWith(first) ? 1 : name.startsWith(stem) ? 2 : name.split(/[\s-]/).some((x) => x.startsWith(stem)) ? 3 : 4;
    hits.push({ w, score });
  });
  return hits
    .sort((a, b) => a.score - b.score || weight(b.w) - weight(a.w))
    .slice(0, limit)
    .map((x) => x.w);
}
