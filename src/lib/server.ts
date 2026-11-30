// Shared server (Supabase). Without EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_KEY the app works
// as before: reports stay on this phone only.
import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { Angler, Report, ReportType } from './data';
import { Key } from './i18n';

const URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const KEY = process.env.EXPO_PUBLIC_SUPABASE_KEY ?? '';
export const ONLINE = !!URL && !!KEY;

let client: SupabaseClient | null = null;
function sb(): SupabaseClient {
  if (!client) {
    client = createClient(URL, KEY, {
      auth: { storage: AsyncStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
    });
  }
  return client;
}

// Anonymous sign-in: a random id per phone, no name or email.
let me: string | null = null;
export async function signIn(): Promise<string | null> {
  if (!ONLINE) return null;
  if (me) return me;
  const s = await sb().auth.getSession();
  if (s.data.session) return (me = s.data.session.user.id);
  const r = await sb().auth.signInAnonymously();
  if (r.error) throw r.error;
  return (me = r.data.user?.id ?? null);
}

type Row = {
  id: string;
  user_id: string;
  type: ReportType;
  water_id: string;
  place_key: string | null;
  detail: string | null;
  lat: number;
  lng: number;
  created_at: string;
  confirmed_at: string | null;
  yes: number;
  no: number;
};

const toReport = (r: Row, myVotes: Map<string, 'yes' | 'no'>): Report => ({
  id: r.id,
  type: r.type,
  waterId: r.water_id,
  placeKey: (r.place_key ?? undefined) as Key | undefined,
  detail: r.detail ?? undefined,
  lat: r.lat,
  lng: r.lng,
  createdAt: Date.parse(r.created_at),
  confirmedAt: r.confirmed_at ? Date.parse(r.confirmed_at) : undefined,
  yes: r.yes,
  no: r.no,
  mine: r.user_id === me,
  myVote: myVotes.get(r.id),
});

const COLS = 'id,user_id,type,water_id,place_key,detail,lat,lng,created_at,confirmed_at,yes,no';

// All live reports (the server only returns ones that have not expired or been hidden).
export async function fetchReports(): Promise<Report[]> {
  await signIn();
  const [r, v] = await Promise.all([
    sb().from('reports').select(COLS).order('created_at', { ascending: false }).limit(500),
    sb().from('votes').select('report_id,value'),
  ]);
  if (r.error) throw r.error;
  const votes = new Map<string, 'yes' | 'no'>((v.data ?? []).map((x: { report_id: string; value: 'yes' | 'no' }) => [x.report_id, x.value]));
  return (r.data as Row[]).map((x) => toReport(x, votes));
}

export async function sendReport(r: Pick<Report, 'type' | 'waterId' | 'placeKey' | 'detail' | 'lat' | 'lng'>): Promise<Report> {
  await signIn();
  const res = await sb()
    .from('reports')
    .insert({ type: r.type, water_id: r.waterId, place_key: r.placeKey ?? null, detail: r.detail ?? null, lat: r.lat, lng: r.lng })
    .select(COLS)
    .single();
  if (res.error) throw res.error;
  return toReport(res.data as Row, new Map());
}

export async function sendVote(id: string, value: 'yes' | 'no') {
  await signIn();
  const res = await sb().from('votes').insert({ report_id: id, value });
  if (res.error) throw res.error;
}

export type FlagReason = 'false' | 'personal' | 'offensive' | 'other';
export async function sendFlag(id: string, reason: FlagReason) {
  await signIn();
  const res = await sb().from('flags').insert({ report_id: id, reason });
  if (res.error && res.error.code !== '23505') throw res.error; // already flagged by you: fine
}

// Plūdė+ map layers: where patrols or bites were reported in the last 30 days (anonymous points, ~1 km).
export async function fetchHistory(kind: 'patrol' | 'bite'): Promise<{ lat: number; lng: number }[]> {
  await signIn();
  const res = await sb().rpc('map_history', { kind });
  if (res.error) throw res.error;
  return (res.data ?? []) as { lat: number; lng: number }[];
}

// Plūdė+ ice history of one water body (live and archived ice reports, last 150 days, newest first).
export type IceEntry = { day: string; band: string; yes: number; no: number };
export async function fetchIceHistory(waterId: string): Promise<IceEntry[]> {
  await signIn();
  const res = await sb().rpc('water_ice_history', { wid: waterId });
  if (res.error) throw res.error;
  return (res.data ?? []) as IceEntry[];
}

// Live changes to reports: new ones and vote counts.
export function watchReports(onChange: () => void): () => void {
  if (!ONLINE) return () => {};
  const ch = sb()
    .channel('reports')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'reports' }, onChange)
    .subscribe();
  return () => {
    sb().removeChannel(ch);
  };
}

// Your position for others, only while visible at a water body. Exact location, no name.
export async function setPresence(p: { lat: number; lng: number } | null) {
  const id = await signIn();
  if (!id) return;
  if (!p) {
    await sb().from('presence').delete().eq('user_id', id);
    return;
  }
  await sb().from('presence').upsert({ user_id: id, lat: p.lat, lng: p.lng, updated_at: new Date().toISOString() }, { onConflict: 'user_id', ignoreDuplicates: false });
}

export async function fetchAnglers(): Promise<Angler[]> {
  const id = await signIn();
  const res = await sb().from('presence').select('user_id,lat,lng,since');
  if (res.error) throw res.error;
  return (res.data as { user_id: string; lat: number; lng: number; since: string }[])
    .filter((x) => x.user_id !== id)
    .map((x, i) => ({ id: `p${i}`, lat: x.lat, lng: x.lng, since: Date.parse(x.since) }));
}

// A crash report the user chose to send (stack trace, app version, phone model).
export async function sendCrashReport(report: string) {
  await signIn();
  const res = await sb().from('crash_reports').insert({ report: report.slice(0, 14000) });
  if (res.error) throw res.error;
}

// Phone alerts: this phone's push token and alert settings (approximate place, ~1 km).
export async function savePushTarget(row: { token: string; lat: number | null; lng: number | null; radius_km: number; types: string[]; waters: string[]; quiet: boolean; lang: string }) {
  const id = await signIn();
  if (!id) return;
  const res = await sb().from('push_targets').upsert({ user_id: id, ...row, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
  if (res.error) throw res.error;
}

export async function deletePushTarget() {
  if (!ONLINE) return;
  const id = await signIn();
  if (!id) return;
  await sb().from('push_targets').delete().eq('user_id', id);
}

// "Delete all my data": your reports and position on the server, then the anonymous account's session.
export async function deleteMyServerData() {
  if (!ONLINE) return;
  const id = await signIn();
  if (!id) return;
  await Promise.all([sb().from('reports').delete().eq('user_id', id), sb().from('presence').delete().eq('user_id', id), sb().from('push_targets').delete().eq('user_id', id)]);
  await sb().auth.signOut();
  me = null;
}
