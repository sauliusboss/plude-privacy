// Personal catch analysis: which conditions your own catches came in. Everything is counted on the phone.
import type { Catch } from './data';
import type { Key } from './i18n';
import { moonPhase } from './sun';

export type Bucket = { id: string; label: Key | string; n: number };
export type Dim = { id: string; title: Key; buckets: Bucket[]; total: number; best?: Bucket };

export const MIN_CATCHES = 5; // below this the screen says there is too little data
const MIN_IN_DIM = 5; // a dimension needs this many catches with data to name a "best"

function dim(id: string, title: Key, catches: Catch[], key: (c: Catch) => string | null, order: string[], label: (b: string) => Key | string): Dim {
  const counts = new Map<string, number>(order.map((o) => [o, 0]));
  let total = 0;
  for (const c of catches) {
    const k = key(c);
    if (k === null) continue;
    counts.set(k, (counts.get(k) ?? 0) + 1);
    total++;
  }
  const buckets = [...counts.entries()].map(([b, n]) => ({ id: b, label: label(b), n }));
  const sorted = [...buckets].sort((a, b) => b.n - a.n);
  // A clear winner: enough data, at least 40 % of catches and more than the runner-up.
  const best = total >= MIN_IN_DIM && sorted[0].n / total >= 0.4 && sorted[0].n > (sorted[1]?.n ?? 0) ? sorted[0] : undefined;
  return { id, title, buckets, total, best };
}

const hourOf = (c: Catch) => new Date(c.at).getHours();

export function analyse(catches: Catch[]): Dim[] {
  const moonGroup = (c: Catch) => {
    const ph = moonPhase(new Date(c.at)).phase;
    return ph === 'new' || ph === 'waningCrescent' ? 'new' : ph === 'full' || ph === 'waxingGibbous' ? 'full' : ph === 'waxingCrescent' || ph === 'firstQuarter' ? 'waxing' : 'waning';
  };
  return [
    dim('trend', 'anTrend', catches, (c) => (c.wx?.dp6 == null ? null : c.wx.dp6 <= -1 ? 'fall' : c.wx.dp6 >= 1 ? 'rise' : 'steady'), ['fall', 'steady', 'rise'], (b) => (`anTrend_${b}` as Key)),
    dim('press', 'anPress', catches, (c) => (!c.wx ? null : c.wx.p < 1005 ? 'low' : c.wx.p > 1020 ? 'high' : 'mid'), ['low', 'mid', 'high'], (b) => (`anPress_${b}` as Key)),
    dim('time', 'anTime', catches, (c) => {
      const h = hourOf(c);
      return h >= 5 && h < 10 ? 'morning' : h >= 10 && h < 17 ? 'day' : h >= 17 && h < 22 ? 'evening' : 'night';
    }, ['morning', 'day', 'evening', 'night'], (b) => (`anTime_${b}` as Key)),
    dim('wind', 'anWind', catches, (c) => (!c.wx ? null : c.wx.wind < 3 ? 'calm' : c.wx.wind < 8 ? 'moderate' : 'strong'), ['calm', 'moderate', 'strong'], (b) => (`anWind_${b}` as Key)),
    dim('dir', 'anDir', catches, (c) => (!c.wx || c.wx.wind < 2 ? null : String(Math.round(c.wx.dir / 45) % 8)), ['0', '1', '2', '3', '4', '5', '6', '7'], (b) => b),
    dim('moon', 'anMoon', catches, moonGroup, ['new', 'waxing', 'full', 'waning'], (b) => (`anMoon_${b}` as Key)),
    dim('bait', 'anBait', catches, (c) => c.bait ?? null, [], (b) => (`bait_${b}` as Key)),
    dim('month', 'anMonth', catches, (c) => String(new Date(c.at).getMonth()), [], (b) => b),
  ];
}
