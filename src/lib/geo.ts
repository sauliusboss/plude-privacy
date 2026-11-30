export type Pos = { lat: number; lng: number };

// Used until the phone gives a real GPS position (central Lithuania).
export const DEFAULT_POS: Pos = { lat: 55.25, lng: 24.75 };

export function distanceKm(a: Pos, b: Pos): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const la1 = (a.lat * Math.PI) / 180;
  const la2 = (b.lat * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// Move a position by kilometres east (dx) and north (dy).
export function offsetKm(p: Pos, dx: number, dy: number): Pos {
  return { lat: p.lat + dy / 110.574, lng: p.lng + dx / (111.32 * Math.cos((p.lat * Math.PI) / 180)) };
}
