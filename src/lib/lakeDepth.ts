// Plūdė+ lake depths: per-lake contour and depth-zone files, fetched only for lakes in view.
import type { FeatureCollection } from 'geojson';

export const DEPTH_BASE = 'https://sauliusboss.github.io/plude-privacy/depth/';
export const DEPTH_MIN_ZOOM = 10.5;
const MAX_LAKES = 8;

export type LakeEntry = { id: string; name: string; bbox: [number, number, number, number]; max: number };
type Bounds = [number, number, number, number]; // west, south, east, north

let index: Promise<LakeEntry[]> | null = null;
const files = new Map<string, Promise<FeatureCollection | null>>();

async function getJson<T>(path: string): Promise<T | null> {
  try {
    const ctl = new AbortController();
    const tm = setTimeout(() => ctl.abort(), 20000);
    const r = await fetch(DEPTH_BASE + path, { signal: ctl.signal });
    clearTimeout(tm);
    return r.ok ? ((await r.json()) as T) : null;
  } catch {
    return null;
  }
}

export function lakeIndex(): Promise<LakeEntry[]> {
  if (!index) {
    index = getJson<{ lakes: LakeEntry[] }>('index.json').then((d) => {
      if (!d) index = null; // try again next time
      return d?.lakes ?? [];
    });
  }
  return index;
}

function lakeFile(id: string) {
  let p = files.get(id);
  if (!p) {
    p = getJson<FeatureCollection>(`l/${id}.json`).then((d) => {
      if (!d) files.delete(id);
      return d;
    });
    files.set(id, p);
  }
  return p;
}

const overlaps = (a: Bounds, b: Bounds) => a[0] <= b[2] && a[2] >= b[0] && a[1] <= b[3] && a[3] >= b[1];

// Depth features for the lakes inside the view (nearest to the centre first).
export async function depthsInView(view: Bounds): Promise<FeatureCollection> {
  const lakes = await lakeIndex();
  const cx = (view[0] + view[2]) / 2;
  const cy = (view[1] + view[3]) / 2;
  const hit = lakes
    .filter((l) => overlaps(l.bbox, view))
    .sort((a, b) => Math.hypot((a.bbox[0] + a.bbox[2]) / 2 - cx, (a.bbox[1] + a.bbox[3]) / 2 - cy) - Math.hypot((b.bbox[0] + b.bbox[2]) / 2 - cx, (b.bbox[1] + b.bbox[3]) / 2 - cy))
    .slice(0, MAX_LAKES);
  const got = await Promise.all(hit.map((l) => lakeFile(l.id)));
  return { type: 'FeatureCollection', features: got.flatMap((g) => g?.features ?? []) };
}
