// Sunrise, sunset and moon phase, calculated on the phone (no network, no cost).
// Sun: the standard NOAA sunrise equation; accurate to a minute or two, enough for planning a trip.

const rad = Math.PI / 180;

function dayOfYear(d: Date) {
  const start = Date.UTC(d.getFullYear(), 0, 0);
  const now = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  return (now - start) / 86400000;
}

// Returns local Date objects, or null for polar day/night (never in Lithuania).
export function sunTimes(date: Date, lat: number, lng: number): { rise: Date; set: Date } | null {
  const n = dayOfYear(date);
  const g = ((2 * Math.PI) / 365) * (n - 1);
  const eqTime = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const cosH = (Math.cos(90.833 * rad) - Math.sin(lat * rad) * Math.sin(decl)) / (Math.cos(lat * rad) * Math.cos(decl));
  if (cosH < -1 || cosH > 1) return null;
  const ha = Math.acos(cosH) / rad;
  const riseMin = 720 - 4 * (lng + ha) - eqTime; // minutes from UTC midnight
  const setMin = 720 - 4 * (lng - ha) - eqTime;
  const base = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  return { rise: new Date(base + riseMin * 60000), set: new Date(base + setMin * 60000) };
}

export type MoonPhase = 'new' | 'waxingCrescent' | 'firstQuarter' | 'waxingGibbous' | 'full' | 'waningGibbous' | 'lastQuarter' | 'waningCrescent';

// Moon age from a known new moon (6 Jan 2000 18:14 UTC), synodic month 29.53 days.
export function moonPhase(date: Date): { phase: MoonPhase; illumination: number } {
  const synodic = 29.530588853;
  const known = Date.UTC(2000, 0, 6, 18, 14);
  let age = ((date.getTime() - known) / 86400000) % synodic;
  if (age < 0) age += synodic;
  const illumination = Math.round(((1 - Math.cos((2 * Math.PI * age) / synodic)) / 2) * 100);
  const idx = Math.floor((age / synodic) * 8 + 0.5) % 8;
  const phases: MoonPhase[] = ['new', 'waxingCrescent', 'firstQuarter', 'waxingGibbous', 'full', 'waningGibbous', 'lastQuarter', 'waningCrescent'];
  return { phase: phases[idx], illumination };
}

export const hhmm = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
