import type { Permit, PermitType } from './store';
import type { Key } from './i18n';

export const PERMIT_LABEL: Record<PermitType, Key> = { ticket: 'permitTicket', card: 'permitCard', lease: 'permitLease' };

export function parseDate(v: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v.trim());
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return isNaN(d.getTime()) || d.getMonth() !== Number(m[2]) - 1 ? null : d;
}

export function isoDate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export type PermitState = { kind: 'valid' | 'ending' | 'expired' | 'future'; days: number };

// Days are counted in whole calendar days; a permit is valid through the whole "until" day.
export function permitState(p: Permit, today = new Date()): PermitState {
  const day = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const from = parseDate(p.from)?.getTime() ?? day;
  const until = parseDate(p.until)?.getTime() ?? day;
  const left = Math.round((until - day) / 86400000);
  if (left < 0) return { kind: 'expired', days: -left };
  if (from > day) return { kind: 'future', days: Math.round((from - day) / 86400000) };
  if (left <= 7) return { kind: 'ending', days: left };
  return { kind: 'valid', days: left };
}

// The permit to show first: valid ones ending soonest, then future, then expired.
export function sortPermits(list: Permit[], today = new Date()): Permit[] {
  const rank = { ending: 0, valid: 1, future: 2, expired: 3 } as const;
  return [...list].sort((a, b) => {
    const sa = permitState(a, today);
    const sb = permitState(b, today);
    return rank[sa.kind] - rank[sb.kind] || a.until.localeCompare(b.until);
  });
}
