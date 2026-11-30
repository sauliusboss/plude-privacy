// App state for the test version. Everything stays on the phone; the shared server comes in a later step.
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { DICT, Key, Lang, fmt } from './i18n';
import { historyPoints } from './data';
import { Angler, Catch, DepthPin, exampleAnglers, exampleDepths, exampleShops, Shop, Spot, examplesNear, exampleReports, expiresAt, nearestWaterTo, Report, ReportType, Water } from './data';
import { findWater } from './waters';
import { DEFAULT_POS, distanceKm, Pos } from './geo';
import { fixUri, removeAllMedia } from './media';
import { DEMO, SHOTS, SHOW_SHOPS } from './config';
import { FREE_PLUS_UNTIL, onPurchase, subscriptionActive } from './billing';
import * as server from './server';
import { syncPush } from './push';

// Example data only in test builds that are not connected to the shared server.
const EXAMPLES = DEMO && !server.ONLINE;
import { cancelReminder } from './reminders';

export type PermitType = 'ticket' | 'card' | 'lease';
export type Permit = {
  id: string;
  type: PermitType;
  waterId?: string;
  from: string; // YYYY-MM-DD
  until: string; // YYYY-MM-DD
  fileUri?: string;
  fileKind?: 'image' | 'pdf';
  reminderId?: string | null;
};

type Prefs = {
  lang: Lang | null;
  radiusKm: number;
  types: Record<ReportType, boolean>;
  quiet: boolean;
  saved: string[];
  checkIn: { waterId: string; until: number } | null;
  layers: { patrolHistory: boolean; biteMap: boolean; offline: boolean; seaDepth?: boolean; depthPins?: boolean; lakeDepth?: boolean };
  permits: Permit[];
  visible: boolean | null; // seen by others on the map; reset to hidden every time the app starts
  dismissed: string[]; // alerts closed in the Alerts tab
  legalAccepted: boolean; // privacy notice and terms shown at first start
  spots: Spot[];
  catches: Catch[];
  depths: DepthPin[]; // depths you marked
  testFree: boolean; // test switch: show the app as the free version (with its limits)
  push: boolean | null; // alerts on the phone: null = not asked yet
  sub: boolean; // last known Google Play answer: Plūdė+ subscription active
};

const DEFAULT_PREFS: Prefs = {
  lang: SHOTS ? 'lt' : null,
  radiusKm: 10,
  types: { patrol: true, hazard: true, ice: true, bite: true },
  quiet: true,
  saved: DEMO ? ['sartai', 'kauno'] : [], // examples only in test builds
  checkIn: null,
  layers: { patrolHistory: true, biteMap: true, offline: false },
  permits: [],
  visible: false,
  dismissed: [],
  legalAccepted: SHOTS,
  spots: [],
  catches: [],
  depths: [],
  testFree: false,
  push: null,
  sub: false,
};

type Ctx = Prefs & {
  ready: boolean;
  t: (k: Key, vars?: Record<string, string | number>) => string;
  langOrLt: Lang;
  now: number;
  reports: Report[];
  pos: Pos;
  hasGps: boolean;
  accuracy: number | null; // metres
  anglers: Angler[];
  shops: Shop[];
  allDepths: DepthPin[]; // yours plus examples
  nearWater: boolean | null; // from the map's water areas; null = not known yet
  setNearWater: (v: boolean | null) => void;
  seen: boolean; // really shown to others: visible AND at a water body
  plus: boolean; // Plūdė+ features on: paid subscription, or everyone during the free period
  paid: boolean; // a real Google Play subscription (no ads)
  freeNow: boolean; // free Plūdė+ period for everyone (until FREE_PLUS_UNTIL)
  limits: { saved: number; spots: number; radiusKm: number };
  dismiss: (id: string) => void;
  watched: (r: Report) => boolean; // report on a saved water body, or where you checked in
  alertable: (r: Report) => boolean; // what the Alerts tab and its badge show
  askGps: () => Promise<boolean>;
  dist: (p: Pos) => number;
  setPrefs: (p: Partial<Prefs>) => void;
  addReport: (r: Omit<Report, 'id' | 'createdAt' | 'yes' | 'no' | 'mine'>) => Report;
  vote: (id: string, v: 'yes' | 'no') => void;
  deleteAllData: () => void;
  flag: (id: string, reason: server.FlagReason) => void;
  online: boolean;
  toast: string | null;
  showToast: (msg: string) => void;
};

export const FREE_LIMITS = { saved: 3, spots: 10, radiusKm: 25 };
export const PLUS_LIMITS = { saved: 20, spots: Infinity, radiusKm: 50 };

const AppCtx = createContext<Ctx | null>(null);
const KEY = 'plude.prefs.v2';

const arr = <T,>(v: unknown, d: T[]): T[] => (Array.isArray(v) ? (v as T[]) : d);
const obj = (v: unknown) => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

// Saved data from any older version, checked field by field so one bad field cannot wipe the rest.
function mergePrefs(raw: Record<string, unknown>): Prefs {
  const { ticketUntil: _old, ...rest } = raw;
  const p = { ...DEFAULT_PREFS, ...rest } as Prefs;
  p.types = { ...DEFAULT_PREFS.types, ...obj(raw.types) } as Prefs['types'];
  p.layers = { ...DEFAULT_PREFS.layers, ...obj(raw.layers) } as Prefs['layers'];
  p.saved = arr<string>(raw.saved, DEFAULT_PREFS.saved);
  p.dismissed = arr<string>(raw.dismissed, []);
  p.permits = arr<Permit>(raw.permits, []).map((x) => ({ ...x, fileUri: fixUri(x.fileUri) }));
  p.spots = arr<Spot>(raw.spots, []).map((x) => ({ ...x, photoUri: fixUri(x.photoUri) }));
  p.catches = arr<Catch>(raw.catches, []).map((x) => ({ ...x, photoUri: fixUri(x.photoUri) }));
  p.depths = arr<DepthPin>(raw.depths, []);
  if (typeof p.radiusKm !== 'number') p.radiusKm = DEFAULT_PREFS.radiusKm;
  // Visibility never carries over: the app always starts hidden.
  p.visible = false;
  return p;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [prefs, setPrefsState] = useState<Prefs>(DEFAULT_PREFS);
  const [ready, setReady] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [reports, setReports] = useState<Report[]>(() => (EXAMPLES ? exampleReports(Date.now()) : []));
  const [toast, setToast] = useState<string | null>(null);
  const [pos, setPos] = useState<Pos>(DEFAULT_POS);
  const [hasGps, setHasGps] = useState(false);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [anglers, setAnglers] = useState<Angler[]>([]);
  const [exDepths, setExDepths] = useState<DepthPin[]>([]);
  const [shops, setShops] = useState<Shop[]>([]);
  const [nearWater, setNearWater] = useState<boolean | null>(Platform.OS === 'web' ? true : null);
  const nearAdded = useRef(false);
  // Changes made before saved data is loaded wait here, so they cannot overwrite it.
  const loaded = useRef(false);
  const early = useRef<Partial<Prefs>>({});
  const watch = useRef<Location.LocationSubscription | null>(null);

  useEffect(() => {
    // v1 was the first test build; keep its language and settings.
    const finish = (base: Prefs) => {
      loaded.current = true;
      const next = { ...base, ...early.current };
      early.current = {};
      setPrefsState(next);
      AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
      setReady(true);
    };
    Promise.all([AsyncStorage.getItem(KEY), AsyncStorage.getItem('plude.prefs.v1')])
      .then(([v2, v1]) => {
        const raw = v2 ?? v1;
        if (!raw) return finish(DEFAULT_PREFS);
        try {
          finish(mergePrefs(obj(JSON.parse(raw))));
        } catch {
          // Damaged data: keep a copy instead of overwriting it, then start fresh.
          AsyncStorage.setItem(`plude.prefs.broken.${Date.now()}`, raw).catch(() => {});
          finish(DEFAULT_PREFS);
          setTimeout(() => showToastRef.current?.(DICT.lt.dataRecovered), 500);
        }
      })
      .catch(() => {
        // Storage could not be read at all: work in memory and do not write over what is there.
        loaded.current = false;
        setPrefsState((old) => ({ ...old, ...early.current }));
        setReady(true);
      });
  }, []);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(id);
  }, []);

  // Shared server: load live reports, follow changes, refresh every minute. Your own photos stay on this phone.
  const localMedia = useRef(new Map<string, Pick<Report, 'baitUri' | 'fishUri' | 'sonarUri'>>());
  const refresh = useCallback(() => {
    if (!server.ONLINE) return;
    server
      .fetchReports()
      .then((list) => setReports(list.map((r) => ({ ...r, ...localMedia.current.get(r.id) }))))
      .catch(() => {});
    if (!prefsRef.current.visible) return;
    server.fetchAnglers().then(setAnglers).catch(() => {});
  }, []);
  useEffect(() => {
    if (!server.ONLINE) return;
    refresh();
    let timer: ReturnType<typeof setTimeout> | null = null;
    const stop = server.watchReports(() => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(refresh, 800);
    });
    const id = setInterval(refresh, 60000);
    return () => {
      stop();
      clearInterval(id);
      if (timer) clearTimeout(timer);
    };
  }, [refresh]);

  // Example reports near you, added once the first position is known.
  const placeNearExamples = useCallback((p: Pos) => {
    if (nearAdded.current) return;
    nearAdded.current = true;
    if (SHOW_SHOPS) setShops(exampleShops(p));
    if (!EXAMPLES) return;
    setReports((old) => [...examplesNear(p, Date.now()), ...old]);
    setAnglers(exampleAnglers(p, Date.now()));
    setExDepths(exampleDepths(p));
  }, []);

  const startWatch = useCallback(async () => {
    if (watch.current || Platform.OS === 'web') return;
    try {
      const first = await Location.getLastKnownPositionAsync();
      if (first) {
        const p = { lat: first.coords.latitude, lng: first.coords.longitude };
        setPos(p);
        setHasGps(true);
        placeNearExamples(p);
      }
      watch.current = await Location.watchPositionAsync({ accuracy: Location.Accuracy.High, distanceInterval: 20, timeInterval: 10000 }, (loc) => {
        const p = { lat: loc.coords.latitude, lng: loc.coords.longitude };
        setPos(p);
        setAccuracy(loc.coords.accuracy ?? null);
        setHasGps(true);
        placeNearExamples(p);
      });
    } catch {
      // GPS off: keep the default position
    }
  }, [placeNearExamples]);

  const askGps = useCallback(async () => {
    if (Platform.OS === 'web') {
      placeNearExamples(DEFAULT_POS);
      return false;
    }
    try {
      const cur = await Location.getForegroundPermissionsAsync();
      const res = cur.granted ? cur : await Location.requestForegroundPermissionsAsync();
      if (res.granted) {
        await startWatch();
        return true;
      }
    } catch {
      // ignore
    }
    placeNearExamples(DEFAULT_POS);
    return false;
  }, [startWatch, placeNearExamples]);

  useEffect(() => () => watch.current?.remove(), []);

  const setPrefs = useCallback((p: Partial<Prefs>) => {
    if (!loaded.current) early.current = { ...early.current, ...p };
    setPrefsState((old) => {
      const next = { ...old, ...p };
      if (loaded.current) AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  }, []);
  const showToastRef = useRef<((m: string) => void) | null>(null);

  // Google Play Billing starts only for people who already subscribed (to confirm the subscription is still on);
  // everyone else reaches it only from the Plūdė+ screen. Starting it at launch crashed 0.6.4 on some phones.
  useEffect(() => {
    if (!ready || DEMO || SHOTS || Platform.OS !== 'android' || !prefsRef.current.sub) return;
    let alive = true;
    subscriptionActive().then((v) => alive && v !== null && setPrefs({ sub: v }));
    const off = onPurchase(() => {
      setPrefs({ sub: true });
      showToastRef.current?.(DICT[prefsRef.current.lang ?? 'lt']?.plusThanks ?? DICT.lt.plusThanks);
    });
    return () => {
      alive = false;
      off();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);
  showToastRef.current = showToast;

  // Delete everything the user made: permits, spots, catches, depths, photos and reminders. Language and the accepted terms stay.
  const prefsRef = useRef(prefs);
  prefsRef.current = prefs;
  const deleteAllData = useCallback(() => {
    const old = prefsRef.current;
    old.permits.forEach((x) => cancelReminder(x.reminderId).catch(() => {}));
    removeAllMedia();
    server.deleteMyServerData().catch(() => {});
    const next: Prefs = { ...DEFAULT_PREFS, saved: [], lang: old.lang, legalAccepted: old.legalAccepted };
    setPrefsState(next);
    AsyncStorage.removeItem('plude.prefs.v1').catch(() => {});
    AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
    setReports((r) => r.filter((x) => !x.mine));
  }, []);

  const addReport: Ctx['addReport'] = useCallback((r) => {
    const full: Report = { ...r, id: `u${Date.now()}`, createdAt: Date.now(), yes: 0, no: 0, mine: true };
    setReports((old) => [full, ...old]);
    setNow(Date.now());
    if (server.ONLINE) {
      const media = { baitUri: r.baitUri, fishUri: r.fishUri, sonarUri: r.sonarUri };
      server
        .sendReport(r)
        .then((saved) => {
          localMedia.current.set(saved.id, media);
          setReports((old) => old.map((x) => (x.id === full.id ? { ...saved, ...media } : x)));
        })
        .catch((e: { message?: string }) => {
          setReports((old) => old.filter((x) => x.id !== full.id));
          showToastRef.current?.(DICT[prefsRef.current.lang ?? 'lt'][e?.message?.includes('too_many') ? 'srvTooMany' : 'srvFailed']);
        });
    }
    return full;
  }, []);

  const flag = useCallback((id: string, reason: server.FlagReason) => {
    setReports((old) => old.filter((x) => x.id !== id));
    if (server.ONLINE) server.sendFlag(id, reason).catch(() => {});
  }, []);

  const vote = useCallback((id: string, v: 'yes' | 'no') => {
    if (server.ONLINE) server.sendVote(id, v).catch(() => {});
    // "Still there" restarts the 2-hour clock of a patrol.
    setReports((old) =>
      old.map((r) =>
        r.id !== id || r.myVote || r.mine
          ? r
          : { ...r, myVote: v, yes: r.yes + (v === 'yes' ? 1 : 0), no: r.no + (v === 'no' ? 1 : 0), confirmedAt: v === 'yes' ? Date.now() : r.confirmedAt },
      ),
    );
  }, []);

  const langOrLt: Lang = prefs.lang ?? 'lt';
  const t = useCallback((k: Key, vars?: Record<string, string | number>) => fmt(DICT[langOrLt][k], vars), [langOrLt]);
  const dist = useCallback((p: Pos) => distanceKm(pos, p), [pos]);

  const live = useMemo(
    () => reports.filter((r) => now < expiresAt(r) && r.no - r.yes < 2),
    [reports, now],
  );

  const dismiss = useCallback(
    (id: string) => setPrefs({ dismissed: [...prefs.dismissed.filter((x) => live.some((r) => r.id === x)), id] }),
    [prefs.dismissed, live, setPrefs],
  );

  // Free Plūdė+ for everyone until 1 March 2027 (Lithuanian time); after that only with the subscription.
  const freeNow = now < Date.parse(`${FREE_PLUS_UNTIL}T00:00:00+02:00`);
  const paid = prefs.sub;
  const plus = !prefs.testFree && (paid || freeNow);
  const limits = plus ? PLUS_LIMITS : FREE_LIMITS;
  const watched = useCallback(
    (r: Report) => prefs.saved.includes(r.waterId),
    [prefs.saved],
  );
  // Near you, or on one of your water bodies even when you are far away.
  const alertable = useCallback(
    (r: Report) => prefs.types[r.type] && !r.mine && (dist(r) <= Math.min(prefs.radiusKm, limits.radiusKm) || watched(r)),
    [prefs.types, prefs.radiusKm, dist, watched, limits.radiusKm],
  );

  const seen = !!prefs.visible && nearWater === true;

  // Shared server: your position for others only while you are visible at a water body; removed otherwise.
  const lastSent = useRef(0);
  useEffect(() => {
    if (!server.ONLINE || !ready) return;
    if (!seen) {
      lastSent.current = 0;
      server.setPresence(null).catch(() => {});
      setAnglers([]);
      return;
    }
    if (Date.now() - lastSent.current < 60000) return;
    lastSent.current = Date.now();
    server.setPresence(pos).catch(() => {});
    server.fetchAnglers().then(setAnglers).catch(() => {});
  }, [seen, pos, ready]);

  const allDepths = useMemo(() => [...prefs.depths, ...exDepths], [prefs.depths, exDepths]);

  // Phone alerts: keep the server's copy of the settings and approximate place up to date (only while switched on).
  useEffect(() => {
    if (!ready || prefs.push !== true) return;
    const id = setTimeout(() => {
      syncPush(true, {
        lat: hasGps ? pos.lat : null,
        lng: hasGps ? pos.lng : null,
        radiusKm: Math.min(prefs.radiusKm, limits.radiusKm),
        types: (Object.keys(prefs.types) as ReportType[]).filter((k) => prefs.types[k]),
        waters: [...new Set(prefs.saved)],
        quiet: prefs.quiet,
        lang: prefs.lang ?? 'lt',
      }).catch(() => {});
    }, 3000);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, prefs.push, prefs.radiusKm, prefs.types, prefs.saved, prefs.quiet, prefs.lang, hasGps, Math.round(pos.lat * 100), Math.round(pos.lng * 100), limits.radiusKm]);

  const value: Ctx = { ...prefs, allDepths, plus, paid, freeNow, limits, watched, alertable, shops, nearWater, setNearWater, seen, ready, t, langOrLt, now, reports: live, pos, hasGps, accuracy, anglers, dismiss, askGps, dist, setPrefs, addReport, vote, flag, online: server.ONLINE, deleteAllData, toast, showToast };
  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

export function useApp(): Ctx {
  const c = useContext(AppCtx);
  if (!c) throw new Error('useApp outside AppProvider');
  return c;
}

// Unknown id (e.g. a report from a newer app version): a neutral placeholder instead of a wrong lake.
export function waterById(id: string): Water {
  return findWater(id) ?? { id, name: '–', kind: 'lake', lat: 55.17, lng: 23.88 };
}

// Plūdė+ heat layers: real points from the server (30 days); the offline test build uses its examples.
const histCache: Record<string, { at: number; pts: Pos[] }> = {};
export function useHistory(kind: 'patrol' | 'bite', on: boolean): Pos[] | undefined {
  const { reports } = useApp();
  const [pts, setPts] = useState<Pos[] | undefined>(histCache[kind]?.pts);
  useEffect(() => {
    if (!on || !server.ONLINE) return;
    const c = histCache[kind];
    if (c && Date.now() - c.at < 10 * 60000) return setPts(c.pts);
    let alive = true;
    server
      .fetchHistory(kind)
      .then((p) => {
        histCache[kind] = { at: Date.now(), pts: p };
        if (alive) setPts(p);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [kind, on]);
  if (!on) return undefined;
  if (!server.ONLINE) return kind === 'patrol' ? historyPoints(reports) : reports.filter((r) => r.type === 'bite');
  return pts ?? [];
}

export function useNearestWater() {
  const { pos } = useApp();
  return nearestWaterTo(pos);
}
