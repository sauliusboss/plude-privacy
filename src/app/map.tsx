import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Btn, Screen, ReportRow, s as ui } from '../components/UI';
import { MeDot } from '../components/MapDots';
import { RealMap } from '../components/RealMap';
import { Basket, Globe, HazardSign, Layers, Locate, Pin, Plus, Search, Shield, Snowflake, Fish } from '../components/Icons';
import { C } from '../lib/theme';
import { FREE_LIMITS, useApp, useHistory } from '../lib/store';
import { Report, ReportType } from '../lib/data';
import { searchWaters, waterDistKm } from '../lib/waters';
import { waterInfo } from '../components/WaterRow';
import { fmtKm, patrolCount } from '../lib/i18n';
import { agoText } from '../lib/format';
import { SHOW_SHOPS } from '../lib/config';

type Filter = 'all' | ReportType | 'shop';

export default function MapScreen() {
  const app = useApp();
  const { t, reports, radiusKm, langOrLt, now, layers, showToast, pos, hasGps, askGps, dist, anglers, visible: meVisible, setPrefs, shops, spots, nearWater, setNearWater, plus, allDepths } = app;
  const waiting = !!meVisible && nearWater !== true;
  const [meSheet, setMeSheet] = useState(false);
  const [recenter, setRecenter] = useState(0);

  useEffect(() => {
    askGps();
  }, [askGps]);
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const histPts = useHistory('patrol', plus && layers.patrolHistory && (filter === 'all' || filter === 'patrol'));
  const bitePts = useHistory('bite', plus && layers.biteMap && (filter === 'all' || filter === 'bite'));

  // Free version: patrols on the map only within FREE_MAP_KM of you; Plūdė+ sees the whole of Lithuania.
  const isFar = useCallback((r: Report) => !plus && r.type === 'patrol' && !(hasGps && dist(r) <= FREE_MAP_KM), [plus, hasGps, dist]);
  const hiddenPatrols = useMemo(() => reports.filter(isFar).length, [reports, isFar]);
  const visible = useMemo(() => {
    return reports.filter((r) => (filter === 'all' || r.type === filter) && !isFar(r));
  }, [reports, filter, isFar]);

  // Search: partner shops first, then water bodies (each opens its page).
  const norm = (v: string) => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const results = useMemo(() => {
    const q = norm(query.trim());
    if (!q) return null;
    const sh = shops.filter((x) => norm(`${x.name} ${x.town} ${x.offer[langOrLt]}`).includes(q)).slice(0, 3);
    const ws = searchWaters(query, 6);
    return { sh, ws };
  }, [query, shops, langOrLt]); // eslint-disable-line react-hooks/exhaustive-deps

  const nearby = useMemo(
    () =>
      visible
        .filter((r) => dist(r) <= radiusKm)
        .sort((a, b) => (a.type === 'patrol' ? 0 : 1) - (b.type === 'patrol' ? 0 : 1) || dist(a) - dist(b)),
    [visible, radiusKm, dist],
  );

  const patrolsNear = reports.filter((r) => r.type === 'patrol' && dist(r) <= radiusKm);
  const latest = patrolsNear.reduce((m, r) => Math.max(m, r.createdAt), 0);

  const chips: { id: Filter; label: string; icon?: React.ReactNode }[] = [
    { id: 'all', label: t('all') },
    { id: 'patrol', label: t('patrols'), icon: <Shield size={15} width={2.6} /> },
    { id: 'hazard', label: t('hazards'), icon: <HazardSign size={16} /> },
    { id: 'ice', label: t('ice'), icon: <Snowflake size={15} width={2.6} /> },
    { id: 'bite', label: t('bite'), icon: <Fish size={15} width={2.6} /> },
    ...(SHOW_SHOPS ? [{ id: 'shop' as Filter, label: t('shops'), icon: <Basket /> }] : []),
  ];

  return (
    <Screen nav ad={false} bg={C.land}>
      <View style={{ flex: 1, overflow: 'hidden' }}>
        <View style={StyleSheet.absoluteFill}>
          <RealMap
            reports={visible}
            center={pos}
            hasGps={hasGps}
            recenter={recenter}
            onPin={(r) => router.push(`/card/${r.id}`)}
            history={histPts}
            biteHeat={bitePts}
            seaDepth={plus && !!layers.seaDepth}
            lakeDepth={plus && layers.lakeDepth !== false}
            depths={filter === 'all' && layers.depthPins !== false ? allDepths : []}
            lang={langOrLt}
            anglers={anglers}
            onAngler={(a) => showToast(t('anglerHere', { ago: agoText(now - a.since, app) }))}
            me={hasGps || Platform.OS === 'web' ? { pos, visible: !!meVisible, waiting } : undefined}
            onMe={() => setMeSheet(true)}
            onNearWater={setNearWater}
            shops={filter === 'all' || filter === 'shop' ? shops : []}
            onShop={(sh) => router.push(`/shop/${sh.id}`)}
            spots={filter === 'all' ? spots : []}
            onSpot={(sp) => showToast(sp.note ? `${sp.name} · ${sp.note}` : sp.name)}
          />
        </View>

        <View style={st.top}>
          <View style={st.search}>
            <Search />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={t('waterSearch')}
              placeholderTextColor="#6B8290"
              style={st.searchInput}
              accessibilityLabel={t('search')}
            />
            {query.length > 0 && (
              <Pressable onPress={() => setQuery('')} style={{ width: 36, height: 44, alignItems: 'center', justifyContent: 'center' }} accessibilityRole="button" accessibilityLabel={t('close')}>
                <Text style={{ fontSize: 18, color: C.muted }}>✕</Text>
              </Pressable>
            )}
            <Pressable onPress={() => router.push('/language')} style={st.lang} accessibilityRole="button" accessibilityLabel={t('language')}>
              <Globe />
              <Text style={st.langText}>{langOrLt.toUpperCase()}</Text>
            </Pressable>
          </View>
          {results && (
            <View style={st.results}>
              {results.sh.map((sh) => (
                <Pressable key={sh.id} onPress={() => router.push(`/shop/${sh.id}`)} style={st.resultRow} accessibilityRole="button">
                  <Basket />
                  <Text style={st.resultText} numberOfLines={1}>{sh.name}</Text>
                  <Text style={st.partner}>{t('partner')}</Text>
                </Pressable>
              ))}
              {results.ws.map((w) => (
                <Pressable key={w.id} onPress={() => {
                    setQuery('');
                    router.push(`/water/${w.id}`);
                  }} style={st.resultRow} accessibilityRole="button">
                  <Pin size={18} />
                  <View style={{ flex: 1 }}>
                    <Text style={st.resultText} numberOfLines={1}>{w.name}</Text>
                    <Text style={{ fontSize: 12, color: C.muted }} numberOfLines={1}>{waterInfo(w, t)}</Text>
                  </View>
                  <Text style={{ fontSize: 13, color: C.muted }}>{fmtKm(langOrLt, waterDistKm(w, pos))} km</Text>
                </Pressable>
              ))}
              {results.sh.length === 0 && results.ws.length === 0 && (
                <View style={st.resultRow}>
                  <Text style={[st.resultText, { fontWeight: '400', color: C.muted }]}>{t('noWaterFound')}</Text>
                </View>
              )}
            </View>
          )}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingRight: 12 }}>
            {chips.map((c) => {
              const active = filter === c.id;
              return (
                <Pressable key={c.id} onPress={() => setFilter(c.id)} style={[st.chip, active && st.chipActive]} accessibilityRole="button" accessibilityState={{ selected: active }}>
                  {c.icon}
                  <Text style={[st.chipText, active && { color: '#FFFFFF', fontWeight: '700' }]}>{c.label}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
          <Pressable onPress={() => setFilter('patrol')} style={st.banner} accessibilityRole="button">
            <Shield size={22} color="#FFFFFF" />
            <View>
              <Text style={st.bannerTitle}>{patrolsNear.length ? `${patrolCount(langOrLt, patrolsNear.length)} ${t('withinKm', { r: radiusKm })}` : t('noPatrols')}</Text>
              {latest > 0 && <Text style={st.bannerSub}>{t('latestReport', { ago: agoText(now - latest, app) })}</Text>}
            </View>
          </Pressable>
          {hiddenPatrols > 0 && (
            <Pressable onPress={() => router.push('/plus')} style={st.plusHint} accessibilityRole="button">
              <Text style={st.plusHintText}>{t('plusPatrolsMore', { n: hiddenPatrols, r: FREE_MAP_KM })}</Text>
            </Pressable>
          )}
        </View>

        <Pressable onPress={() => router.push('/layers')} style={[st.round, { top: 204, right: 12 }]} accessibilityRole="button" accessibilityLabel={t('layers')}>
          <Layers />
        </Pressable>
        <Pressable onPress={() => setMeSheet(true)} style={{ position: 'absolute', top: 256, right: 11 }} accessibilityRole="button" accessibilityLabel={t('visAsk')}>
          <MeDot visible={!!meVisible} waiting={waiting} />
        </Pressable>
        <Pressable onPress={async () => {
            const ok = hasGps || (await askGps());
            if (ok) setRecenter((n) => n + 1);
            else showToast(t('gpsOff'));
          }} style={[st.round, { bottom: 92, right: 12, width: 52, height: 52, borderRadius: 26 }]} accessibilityRole="button" accessibilityLabel={t('locate')}>
          <Locate />
        </Pressable>
        <Pressable onPress={() => router.push('/patrol')} style={st.patrolBtn} accessibilityRole="button" accessibilityLabel={t('patrol')}>
          <Shield size={26} color="#FFFFFF" />
          <Text style={st.patrolText}>{t('patrol')}</Text>
        </Pressable>
        <Pressable onPress={() => router.push('/report')} style={st.reportBtn} accessibilityRole="button" accessibilityLabel={t('otherReport')}>
          <Plus size={30} />
        </Pressable>
      </View>

      <View style={st.sheet}>
        <View style={st.handle} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 2 }}>
          <Text style={{ fontSize: 17, fontWeight: '700', color: C.ink }}>{t('nearby')}</Text>
          <Text style={ui.small}>
            {t('withinKm', { r: radiusKm })} · {nearby.length}
          </Text>
        </View>
        <ScrollView style={{ maxHeight: 180 }}>
          {nearby.length === 0 ? <Text style={[ui.small, { paddingVertical: 12 }]}>{t('nothingNearby')}</Text> : nearby.map((r, i) => <ReportRow key={r.id} r={r} last={i === nearby.length - 1} />)}
        </ScrollView>
      </View>
      {meSheet && (
        <Pressable onPress={() => setMeSheet(false)} style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(14,37,51,0.45)', justifyContent: 'flex-end', zIndex: 20, elevation: 20 }]}>
          <Pressable onPress={() => {}} style={{ backgroundColor: C.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <MeDot visible={!!meVisible} waiting={waiting} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 20, fontWeight: '700', color: C.ink }}>{t('visAsk')}</Text>
                <Text style={ui.small}>{!meVisible ? t('visNoSub') : waiting ? t('visWaitWater') : t('visAtWater')}</Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Btn
                kind={meVisible ? 'ok' : 'secondary'}
                label={t('allowSee')}
                onPress={() => {
                  setPrefs({ visible: true });
                  setMeSheet(false);
                  showToast(t('visOnToast'));
                }}
                style={{ flex: 1, height: 56 }}
              />
              <Btn
                kind={meVisible ? 'secondary' : 'primary'}
                label={t('denySee')}
                onPress={() => {
                  setPrefs({ visible: false });
                  setMeSheet(false);
                  showToast(t('visOffToast'));
                }}
                style={{ flex: 1, height: 56 }}
              />
            </View>
            <Text style={ui.small}>{t('visStartHidden')}</Text>
            <Text style={ui.small}>{t('visTestNote')}</Text>
          </Pressable>
        </Pressable>
      )}

    </Screen>
  );
}

const shadow = { shadowColor: '#0E2533', shadowOpacity: 0.18, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 4 };

const FREE_MAP_KM = FREE_LIMITS.radiusKm;

const st = StyleSheet.create({
  plusHint: { alignSelf: 'flex-start', backgroundColor: '#FFFFFF', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1, borderColor: C.line },
  plusHintText: { fontSize: 13, fontWeight: '600', color: C.ink },
  top: { position: 'absolute', left: 12, right: 12, top: 12, gap: 8 },
  results: { backgroundColor: C.surface, borderRadius: 16, overflow: 'hidden', ...shadow },
  resultRow: { minHeight: 48, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 1, borderBottomColor: C.soft },
  resultText: { flex: 1, fontSize: 16, fontWeight: '600', color: C.ink },
  partner: { fontSize: 12, fontWeight: '700', color: C.reportInk, backgroundColor: '#FFE7C2', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, overflow: 'hidden' },
  search: { height: 52, borderRadius: 26, backgroundColor: C.surface, flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 16, paddingRight: 8, ...shadow },
  searchInput: { flex: 1, minWidth: 0, fontSize: 16, color: C.ink, height: 48 },
  lang: { height: 40, paddingHorizontal: 10, borderRadius: 20, backgroundColor: C.bg, flexDirection: 'row', alignItems: 'center', gap: 4 },
  langText: { fontSize: 13, fontWeight: '700', color: C.ink },
  chip: { height: 36, paddingHorizontal: 12, borderRadius: 18, backgroundColor: C.surface, flexDirection: 'row', alignItems: 'center', gap: 6, ...shadow, shadowOpacity: 0.12, elevation: 2 },
  chipActive: { backgroundColor: C.ink },
  chipText: { fontSize: 14, fontWeight: '600', color: C.ink },
  banner: { backgroundColor: C.patrol, borderRadius: 12, paddingVertical: 8, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 10, ...shadow },
  bannerTitle: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  bannerSub: { color: C.patrolSoft, fontSize: 12.5 },
  round: { position: 'absolute', width: 48, height: 48, borderRadius: 24, backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center', ...shadow },
  patrolBtn: { position: 'absolute', left: 12, bottom: 16, height: 64, paddingLeft: 18, paddingRight: 22, borderRadius: 32, backgroundColor: C.patrol, flexDirection: 'row', alignItems: 'center', gap: 10, ...shadow, shadowOpacity: 0.3 },
  patrolText: { color: '#FFFFFF', fontSize: 18, fontWeight: '700' },
  reportBtn: { position: 'absolute', right: 12, bottom: 16, width: 64, height: 64, borderRadius: 32, backgroundColor: C.report, alignItems: 'center', justifyContent: 'center', ...shadow, shadowOpacity: 0.3 },
  attr: { position: 'absolute', left: 12, bottom: 88, fontSize: 10.5, color: C.waterLabel, backgroundColor: 'rgba(255,255,255,0.85)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, overflow: 'hidden' },
  sheet: { backgroundColor: C.surface, borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 6, marginTop: -14, ...shadow, shadowOffset: { width: 0, height: -2 } },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: C.line2, marginBottom: 6 },
});
