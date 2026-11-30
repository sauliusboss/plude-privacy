// Weather facts for a water body from MET Norway (yr.no), free under CC BY 4.0 with credit.
// Their terms: identify the app in User-Agent, max 4 decimals in coordinates, respect "Expires", cache answers.
import { Platform } from 'react-native';
import type { Lang } from './i18n';

const UA = 'PludeApp/0.4 nordsupply.eu';

export type Hour = { time: number; temp: number; wind: number; windDir: number; pressure: number; precip: number; precip6?: number; symbol?: string };
export type Forecast = { hours: Hour[]; all: Hour[]; fetched: number };

// One day of the 7-day forecast (local days).
export type Day = { date: Date; min: number; max: number; wind: number; windDir: number; precip: number; pAm: number; pPm: number; symbol?: string };

const cache = new Map<string, { data: Forecast; expires: number }>();

export async function getForecast(lat: number, lng: number): Promise<Forecast | null> {
  const key = `${lat.toFixed(2)},${lng.toFixed(2)}`;
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) return hit.data;
  try {
    const url = `https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${lat.toFixed(4)}&lon=${lng.toFixed(4)}`;
    // Browsers do not allow setting User-Agent; MET Norway then identifies the web preview by its Origin.
    const res = await fetch(url, Platform.OS === 'web' ? undefined : { headers: { 'User-Agent': UA } });
    if (!res.ok) return hit?.data ?? null;
    const json = await res.json();
    // Hourly for ~2.5 days, then every 6 hours. Precipitation is for the next 1 h where hourly, else the next 6 h.
    const all: Hour[] = (json?.properties?.timeseries ?? []).map((x: any) => {
      const d = x.data?.instant?.details ?? {};
      const n1 = x.data?.next_1_hours;
      const n6 = x.data?.next_6_hours;
      return {
        time: Date.parse(x.time),
        temp: d.air_temperature,
        wind: d.wind_speed,
        windDir: d.wind_from_direction,
        pressure: d.air_pressure_at_sea_level,
        precip: n1?.details?.precipitation_amount ?? 0,
        precip6: n1 ? undefined : n6?.details?.precipitation_amount ?? 0,
        symbol: n1?.summary?.symbol_code ?? n6?.summary?.symbol_code,
      };
    });
    const data = { hours: all.slice(0, 25), all, fetched: Date.now() };
    const exp = Date.parse(res.headers.get('Expires') ?? '') || Date.now() + 30 * 60000;
    cache.set(key, { data, expires: exp });
    return data;
  } catch {
    return hit?.data ?? null;
  }
}

// Pressure change over the next 6 hours, in hPa.
export function pressureTrend(f: Forecast): number | null {
  if (f.hours.length < 7) return null;
  return Math.round((f.hours[6].pressure - f.hours[0].pressure) * 10) / 10;
}

// Wind direction as compass letters (where the wind comes from).
const COMPASS: Record<Lang, string[]> = {
  en: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'],
  lt: ['Š', 'ŠR', 'R', 'PR', 'P', 'PV', 'V', 'ŠV'],
  ru: ['С', 'СВ', 'В', 'ЮВ', 'Ю', 'ЮЗ', 'З', 'СЗ'],
  pl: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'],
};
export function compass(deg: number, lang: Lang): string {
  return COMPASS[lang][Math.round(deg / 45) % 8];
}

// 7 local days: min / max temperature, strongest wind, rain total, morning and evening pressure.
export function days(f: Forecast, n = 7): Day[] {
  const by = new Map<string, Hour[]>();
  for (const h of f.all) {
    const d = new Date(h.time);
    const k = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    if (!by.has(k)) by.set(k, []);
    by.get(k)!.push(h);
  }
  const out: Day[] = [];
  for (const hs of by.values()) {
    if (out.length >= n) break;
    const d0 = new Date(hs[0].time);
    const temps = hs.map((h) => h.temp);
    const windy = hs.reduce((a, b) => (b.wind > a.wind ? b : a), hs[0]);
    const precip = hs.reduce((a, h) => a + (h.precip6 ?? h.precip), 0);
    const at = (hour: number) => hs.reduce((a, b) => (Math.abs(new Date(b.time).getHours() - hour) < Math.abs(new Date(a.time).getHours() - hour) ? b : a), hs[0]).pressure;
    const noon = hs.reduce((a, b) => (Math.abs(new Date(b.time).getHours() - 13) < Math.abs(new Date(a.time).getHours() - 13) ? b : a), hs[0]);
    out.push({
      date: new Date(d0.getFullYear(), d0.getMonth(), d0.getDate()),
      min: Math.min(...temps),
      max: Math.max(...temps),
      wind: windy.wind,
      windDir: windy.windDir,
      precip: Math.round(precip * 10) / 10,
      pAm: at(7),
      pPm: at(19),
      symbol: noon.symbol,
    });
  }
  return out;
}
