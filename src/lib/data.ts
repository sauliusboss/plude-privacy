// Example data for the test version, placed at real places in Lithuania (approximate coordinates).
import { Key, Lang } from './i18n';
import { localize, Src } from './localize';
import { distanceKm, offsetKm, Pos } from './geo';

export type ReportType = 'patrol' | 'hazard' | 'ice' | 'bite';

import { WATERS, nearestWaterTo, Water, WaterKind } from './waters';
export { WATERS, nearestWaterTo };
export type { Water, WaterKind };


export type Report = {
  id: string;
  type: ReportType;
  waterId: string;
  placeKey?: Key;
  detail?: string; // ice thickness band, hazard kind key, or species id
  lat: number;
  lng: number;
  createdAt: number;
  yes: number;
  no: number;
  mine?: boolean;
  trusted?: boolean;
  myVote?: 'yes' | 'no';
  baitUri?: string; // photo of the bait, bite reports only
  fishUri?: string; // photo of the fish, bite reports only
  sonarUri?: string; // screenshot from the angler's sonar, bite reports only
  confirmedAt?: number; // last "still there" confirmation (patrols)
};

// Another angler who chose to be visible on the map.
export type Angler = { id: string; lat: number; lng: number; since: number };

// Patrols disappear 2 h after the last confirmation; other reports after their own lifetime.
export function expiresAt(r: Report): number {
  const base = r.type === 'patrol' ? Math.max(r.createdAt, r.confirmedAt ?? 0) : r.createdAt;
  return base + LIFETIME_H[r.type] * 3600000;
}

// Example anglers near you (test version: real ones come with the shared server).
export function exampleAnglers(pos: Pos, now: number): Angler[] {
  const min = 60000;
  return [
    { id: 'a1', ...offsetKm(pos, 0.9, 0.6), since: now - 25 * min },
    { id: 'a2', ...offsetKm(pos, -1.6, -0.4), since: now - 70 * min },
    { id: 'a3', ...offsetKm(pos, 2.1, -1.8), since: now - 10 * min },
    { id: 'a4', ...offsetKm(pos, -0.5, 2.4), since: now - 140 * min },
  ];
}

export const LIFETIME_H: Record<ReportType, number> = { patrol: 2, bite: 6, hazard: 12, ice: 24 };

const at = (id: string) => WATERS.find((w) => w.id === id) ?? WATERS[0];

// Fixed examples at real water bodies around Lithuania.
export function exampleReports(now: number): Report[] {
  const min = 60000;
  const p = (id: string, dx: number, dy: number) => offsetKm(at(id), dx, dy);
  return [
    { id: 'r1', type: 'patrol', waterId: 'sartai', placeKey: 'southShore', ...p('sartai', 0.6, -1.4), createdAt: now - 15 * min, yes: 2, no: 0, trusted: true },
    { id: 'r2', type: 'patrol', waterId: 'metelys', placeKey: 'northShore', ...p('metelys', 0, 1.2), createdAt: now - 48 * min, yes: 1, no: 0, trusted: true },
    { id: 'r3', type: 'hazard', waterId: 'sartai', placeKey: 'nearDusetos', detail: 'thinIce', ...p('sartai', -1.2, -0.3), createdAt: now - 12 * min, yes: 3, no: 0, trusted: true },
    { id: 'r4', type: 'ice', waterId: 'sartai', detail: '10–15', ...p('sartai', 1.5, 1.0), createdAt: now - 35 * min, yes: 4, no: 0, trusted: true },
    { id: 'r5', type: 'bite', waterId: 'dusia', detail: 'pike', ...p('dusia', -0.8, 0.5), createdAt: now - 40 * min, yes: 1, no: 0 },
    { id: 'r6', type: 'patrol', waterId: 'kauno', ...p('kauno', 1.0, 0.2), createdAt: now - 25 * min, yes: 2, no: 0, trusted: true },
    { id: 'r7', type: 'ice', waterId: 'galve', detail: '5–10', ...p('galve', 0.3, 0.2), createdAt: now - 90 * min, yes: 1, no: 0 },
  ];
}


// A few examples a few kilometres from where you are, so the test shows nearby alerts anywhere in Lithuania.
export function examplesNear(pos: Pos, now: number): Report[] {
  const w = nearestWaterTo(pos);
  const min = 60000;
  return [
    { id: 'n1', type: 'patrol', waterId: w.id, ...offsetKm(pos, 2.4, 1.6), createdAt: now - 9 * min, yes: 2, no: 0, trusted: true },
    { id: 'n2', type: 'hazard', waterId: w.id, detail: 'openWater', ...offsetKm(pos, -3.1, 0.8), createdAt: now - 33 * min, yes: 1, no: 0, trusted: true },
    { id: 'n3', type: 'bite', waterId: w.id, detail: 'perch', ...offsetKm(pos, 1.2, -4.0), createdAt: now - 50 * min, yes: 2, no: 0 },
  ];
}

// Example patrol history points for the Plūdė+ layer (30 days).
export function historyPoints(reports: Report[]): Pos[] {
  const pts: Pos[] = [];
  reports
    .filter((r) => r.type === 'patrol')
    .forEach((r, i) => {
      for (let k = 0; k < 7; k++) {
        const a = (k + i) * 1.7;
        pts.push(offsetKm(r, Math.cos(a) * (0.4 + k * 0.25), Math.sin(a) * (0.4 + k * 0.2)));
      }
    });
  return pts;
}

export const ICE_BANDS = ['iki 5', '5–10', '10–15', '15+'];
export const ICE_BANDS_LANG: Record<Exclude<Lang, 'lt'>, string[]> = {
  en: ['under 5', '5–10', '10–15', '15+'],
  ru: ['до 5', '5–10', '10–15', '15+'],
  pl: ['do 5', '5–10', '10–15', '15+'],
};
export const HAZARD_KINDS: Key[] = ['thinIce', 'openWater', 'closedAccess'];
// Fish you can pick in a bite report, most common first. Ids that exist in rules.ts take their names from there.
export const BITE_SPECIES = [
  'perch', 'pike', 'roach', 'bream', 'zander', 'tench', 'crucian', 'carp', 'rudd', 'silverBream', 'ruffe', 'burbot',
  'asp', 'chub', 'dace', 'bleak', 'gudgeon', 'sabrefish', 'catfish', 'vimba', 'barbel', 'grayling', 'trout', 'salmon',
  'eel', 'smelt', 'vendace', 'whitefish', 'silverCrucian', 'rainbowTrout', 'flounder', 'herring', 'garfish', 'roundGoby', 'rotan',
];
export const EXTRA_FISH: Record<string, Record<Lang, string>> = localize<Record<string, Record<Lang, string>>>({
  perch: { lt: 'Ešerys', en: 'Perch' },
  roach: { lt: 'Kuoja', en: 'Roach' },
  crucian: { lt: 'Karosas', en: 'Crucian carp' },
  rudd: { lt: 'Raudė', en: 'Rudd' },
  silverBream: { lt: 'Plakis', en: 'Silver bream' },
  ruffe: { lt: 'Pūgžlys', en: 'Ruffe' },
  dace: { lt: 'Strepetys', en: 'Dace' },
  bleak: { lt: 'Aukšlė', en: 'Bleak' },
  gudgeon: { lt: 'Gružlys', en: 'Gudgeon' },
  sabrefish: { lt: 'Ožka', en: 'Sabre carp' },
  smelt: { lt: 'Stinta', en: 'Smelt' },
  vendace: { lt: 'Seliava', en: 'Vendace' },
  whitefish: { lt: 'Sykas', en: 'Whitefish' },
});

// Partner shops. The test version only has clearly marked example shops; real ones come with signed agreements.
export type Shop = { id: string; name: string; town: string; lat: number; lng: number; offer: Record<Lang, string>; example: true };

export function exampleShops(pos: Pos): Shop[] {
  const near: Src<Shop>[] = [
    { id: 'sx1', name: 'Pavyzdinė parduotuvė „Kabliukas“', town: '', ...offsetKm(pos, 1.8, -1.1), offer: { lt: 'Masalai, jaukai, žieminė įranga', en: 'Lures, groundbait, ice gear' }, example: true },
    { id: 'sx2', name: 'Pavyzdinė parduotuvė „Meškerė“', town: '', ...offsetKm(pos, -2.6, 2.2), offer: { lt: 'Meškerės, ritės, valų priežiūra', en: 'Rods, reels, line service' }, example: true },
  ];
  const fixed: Src<Shop>[] = [
    { id: 'sf1', name: 'Pavyzdinė parduotuvė „Ešerys“', town: 'Kaunas', lat: 54.885, lng: 23.97, offer: { lt: 'Gyvi masalai, kirmėlės', en: 'Live bait, worms' }, example: true },
    { id: 'sf2', name: 'Pavyzdinė parduotuvė „Lydeka“', town: 'Utena', lat: 55.5, lng: 25.6, offer: { lt: 'Blizgės, vobleriai', en: 'Spoons, wobblers' }, example: true },
    { id: 'sf3', name: 'Pavyzdinė parduotuvė „Plūdė“', town: 'Vilnius', lat: 54.69, lng: 25.28, offer: { lt: 'Visa įranga žvejybai nuo ledo', en: 'Everything for ice fishing' }, example: true },
  ];
  return localize<Shop[]>([...near, ...fixed]);
}

// Your own private spots and catches, kept on the phone only.
export type Spot = { id: string; name: string; note?: string; lat: number; lng: number; photoUri?: string; createdAt: number };
// A depth someone measured (sonar or plumb). Local until the shared server exists.
export type DepthPin = { id: string; lat: number; lng: number; m: number; at: number; example?: boolean };

export function exampleDepths(pos: Pos): DepthPin[] {
  return [
    { id: 'd1', ...offsetKm(pos, 0.7, 0.4), m: 4.5, at: 0, example: true },
    { id: 'd2', ...offsetKm(pos, 1.1, 0.9), m: 7.2, at: 0, example: true },
    { id: 'd3', ...offsetKm(pos, -0.6, 1.3), m: 2.8, at: 0, example: true },
  ];
}

// Weather when the catch was saved (MET Norway): pressure hPa, its change over the next 6 h, air °C, wind m/s and from-direction.
export type CatchWx = { p: number; dp6: number | null; temp: number; wind: number; dir: number };
export type Catch = { id: string; species: string; lengthCm?: number; weightKg?: number; kept: boolean; waterId: string; lat: number; lng: number; photoUri?: string; at: number; bait?: string; wx?: CatchWx };

// Bait choices in the catch log (for the personal analysis).
export const BAITS = ['worm', 'maggot', 'bloodworm', 'bread', 'livebait', 'spoon', 'spinner', 'wobbler', 'soft', 'jig', 'fly', 'other'] as const;
