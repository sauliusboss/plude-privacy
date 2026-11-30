// Edge Function "notify": called by the database for every new report. Sends phone alerts through
// Firebase Cloud Messaging (HTTP v1) to everyone whose settings match (see push_targets_for in 0003_push.sql).
// Secret FIREBASE_SERVICE_ACCOUNT = the JSON key of a Firebase service account (Project settings → Service accounts).
// Deploy with "Verify JWT" off: the function trusts nothing from the caller except a report id, and announces
// each fresh report only once.
import { createClient } from 'npm:@supabase/supabase-js@2';

// Service key: the classic env name, or the newer secret keys list.
function serviceKey(): string {
  const k = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (k) return k;
  try {
    const all = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}');
    return all.default ?? Object.values(all)[0];
  } catch {
    return '';
  }
}
const sb = createClient(Deno.env.get('SUPABASE_URL')!, serviceKey());
const SA = JSON.parse(Deno.env.get('FIREBASE_SERVICE_ACCOUNT') ?? '{}');

const TEXT = {
  lt: {
    patrol: 'Aplinkosaugos patikrinimas',
    hazard: 'Pavojus',
    ice: 'Ledo storis',
    bite: 'Kimba',
    near: (km: string) => `${km} km nuo tavęs. Atidaryk Plūdę.`,
    watched: 'Tavo įsimintame telkinyje. Atidaryk Plūdę.',
  },
  en: {
    patrol: 'Environmental inspection',
    hazard: 'Hazard',
    ice: 'Ice thickness',
    bite: 'Fish are biting',
    near: (km: string) => `${km} km from you. Open Plūdė.`,
    watched: 'On your saved water. Open Plūdė.',
  },
  ru: {
    patrol: 'Экологическая проверка',
    hazard: 'Опасность',
    ice: 'Толщина льда',
    bite: 'Клюёт',
    near: (km: string) => `${km} км от тебя. Открой Plūdė.`,
    watched: 'На твоём сохранённом водоёме. Открой Plūdė.',
  },
  pl: {
    patrol: 'Kontrola środowiskowa',
    hazard: 'Zagrożenie',
    ice: 'Grubość lodu',
    bite: 'Bierze',
    near: (km: string) => `${km} km od ciebie. Otwórz Plūdė.`,
    watched: 'Na twoim zapisanym łowisku. Otwórz Plūdė.',
  },
} as const;

const b64url = (b: ArrayBuffer | Uint8Array | string) => {
  const bytes = typeof b === 'string' ? new TextEncoder().encode(b) : new Uint8Array(b);
  let s = '';
  bytes.forEach((x) => (s += String.fromCharCode(x)));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

let cached: { token: string; until: number } | null = null;
async function accessToken(): Promise<string> {
  if (cached && cached.until > Date.now() + 60000) return cached.token;
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = b64url(
    JSON.stringify({ iss: SA.client_email, scope: 'https://www.googleapis.com/auth/firebase.messaging', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }),
  );
  const pem = String(SA.private_key).replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(`${head}.${claim}`));
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${head}.${claim}.${b64url(sig)}` }),
  });
  const j = await res.json();
  if (!j.access_token) throw new Error('no access token');
  cached = { token: j.access_token, until: Date.now() + (j.expires_in ?? 3600) * 1000 };
  return cached.token;
}

Deno.serve(async (req) => {
  try {
    const { id } = await req.json().catch(() => ({}));
    if (typeof id !== 'string') return new Response('bad', { status: 400 });

    // Claim the report: only fresh, not yet announced, not hidden.
    const { data: rep } = await sb
      .from('reports')
      .update({ notified: true })
      .eq('id', id)
      .eq('notified', false)
      .eq('hidden', false)
      .gt('created_at', new Date(Date.now() - 5 * 60000).toISOString())
      .select('id,type')
      .maybeSingle();
    if (!rep) return new Response('skip');

    const { data: targets, error } = await sb.rpc('push_targets_for', { rid: id });
    if (error) throw error;
    if (!targets?.length) return new Response('nobody');

    const token = await accessToken();
    let sent = 0;
    await Promise.all(
      (targets as { token: string; lang: 'lt' | 'en' | 'ru' | 'pl'; dist_km: number | null; watched: boolean }[]).map(async (t) => {
        const L = TEXT[t.lang] ?? TEXT.lt;
        const km = t.dist_km === null ? '' : (Math.round(t.dist_km * 10) / 10).toString().replace('.', t.lang === 'en' ? '.' : ',');
        const body = t.watched || t.dist_km === null ? L.watched : L.near(km);
        const res = await fetch(`https://fcm.googleapis.com/v1/projects/${SA.project_id}/messages:send`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: {
              token: t.token,
              notification: { title: L[rep.type as 'patrol'], body },
              data: { reportId: rep.id },
              android: { priority: 'high', ttl: '7200s', notification: { channel_id: 'alerts', tag: rep.id } },
            },
          }),
        });
        if (res.ok) sent++;
        else if (res.status === 404 || res.status === 400) {
          const txt = await res.text();
          if (txt.includes('UNREGISTERED') || txt.includes('registration-token-not-registered')) await sb.from('push_targets').delete().eq('token', t.token);
        }
      }),
    );
    return new Response(`sent ${sent}`);
  } catch (e) {
    console.error(e);
    return new Response('error', { status: 500 });
  }
});
