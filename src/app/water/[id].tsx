import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Screen, Btn, Pill, PlusBadge, ReportRow, s } from '../../components/UI';
import { BackIcon, Pin, Star } from '../../components/Icons';
import { ShopRow, nearestShops } from '../../components/Shops';
import { C } from '../../lib/theme';
import { useApp, waterById } from '../../lib/store';
import { decimal, fmtKm, Key } from '../../lib/i18n';
import { SPECIES, speciesStatus } from '../../lib/rules';
import { compass, Forecast, getForecast, pressureTrend } from '../../lib/weather';
import { hhmm, moonPhase, sunTimes } from '../../lib/sun';
import { closuresFor } from '../../lib/closures';
import { waterDistKm } from '../../lib/waters';
import { waterInfo } from '../../components/WaterRow';
import { SHOW_SHOPS } from '../../lib/config';
import { IceHistory } from '../../components/IceHistory';

// One page per water body: weather facts, sun and moon, the rules that apply, live reports and nearby shops.
export default function WaterCard() {
  const app = useApp();
  const { t, langOrLt, reports, saved, setPrefs, showToast, shops, dist, limits } = app;
  const { id } = useLocalSearchParams<{ id: string }>();
  const w = waterById(id ?? '');
  const [fc, setFc] = useState<Forecast | null | 'loading'>('loading');

  useEffect(() => {
    let alive = true;
    setFc('loading');
    getForecast(w.lat, w.lng).then((f) => alive && setFc(f));
    return () => {
      alive = false;
    };
  }, [w.lat, w.lng]);

  const today = new Date();
  const sun = sunTimes(today, w.lat, w.lng);
  const moon = moonPhase(today);
  const here = reports.filter((r) => r.waterId === w.id);
  const isSaved = saved.includes(w.id);
  // Eel is banned all year in the Curonian Lagoon (11.1.20).
  const statuses = SPECIES.filter((sp) => !sp.card).map((sp) =>
    w.id === 'kursiu' && sp.id === 'eel' ? { sp, st: { kind: 'banned' as const, label: t('allYear') } } : { sp, st: speciesStatus(sp, langOrLt, today) },
  );
  const bans = closuresFor(w.id, today);
  const closed = statuses.filter((x) => x.st.kind === 'banned');
  const open = statuses.filter((x) => x.st.kind !== 'banned');

  const toggleSave = () => {
    if (isSaved) return setPrefs({ saved: saved.filter((x) => x !== w.id) });
    if (saved.length >= limits.saved) return showToast(t('max3', { n: limits.saved }));
    setPrefs({ saved: [...saved, w.id] });
  };

  const now0 = fc && fc !== 'loading' ? fc.hours[0] : null;
  const trend = fc && fc !== 'loading' ? pressureTrend(fc) : null;
  const trendText = trend === null ? '' : trend <= -1 ? t('pressureFalling', { d: trend }) : trend >= 1 ? t('pressureRising', { d: trend }) : t('pressureSteady');

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, padding: 8, backgroundColor: C.surface, borderBottomWidth: 1, borderBottomColor: C.line }}>
        <Pressable onPress={() => router.back()} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }} accessibilityRole="button" accessibilityLabel={t('back')}>
          <BackIcon />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={s.h1} numberOfLines={1}>{w.name}</Text>
          <Text style={s.small}>
            {waterInfo(w, t)} · {fmtKm(langOrLt, waterDistKm(w, app.pos))} km
          </Text>
        </View>
        <Pressable onPress={toggleSave} style={{ height: 44, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 6 }} accessibilityRole="button" accessibilityState={{ selected: isSaved }}>
          <Star size={20} color={C.report} filled={isSaved} />
          <Text style={{ fontSize: 14, fontWeight: '700', color: C.ink }}>{isSaved ? t('savedWater') : t('saveWater')}</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        <View style={{ backgroundColor: C.surface, borderRadius: 16, padding: 16, gap: 8 }}>
          <Text style={s.section}>{t('weatherNow').toUpperCase()}</Text>
          {fc === 'loading' && <Text style={s.small}>…</Text>}
          {fc === null && <Text style={s.body}>{t('weatherOff')}</Text>}
          {now0 && (
            <>
              <Text style={{ fontSize: 34, fontWeight: '700', color: C.ink }}>{Math.round(now0.temp)}°C</Text>
              <Text style={s.body}>{t('windFrom', { d: compass(now0.windDir, langOrLt), v: Math.round(now0.wind) })}</Text>
              <Text style={s.body}>
                {t('pressure', { p: Math.round(now0.pressure) })}
                {trendText ? `, ${trendText}` : ''}
              </Text>
              <Text style={s.body}>{t('precipNext', { mm: decimal(langOrLt, now0.precip.toFixed(1)) })}</Text>
              {fc && fc !== 'loading' && (
                <>
                  <Text style={[s.section, { marginTop: 6 }]}>{t('next12h')}</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                    {fc.hours.slice(1, 13).map((h) => (
                      <View key={h.time} style={{ width: 58, borderRadius: 10, backgroundColor: C.bg, padding: 8, alignItems: 'center', gap: 2 }}>
                        <Text style={{ fontSize: 12, color: C.muted }}>{hhmm(new Date(h.time))}</Text>
                        <Text style={{ fontSize: 15, fontWeight: '700', color: C.ink }}>{Math.round(h.temp)}°</Text>
                        <Text style={{ fontSize: 12, color: C.ink }}>
                          {compass(h.windDir, langOrLt)} {Math.round(h.wind)}
                        </Text>
                      </View>
                    ))}
                  </ScrollView>
                </>
              )}
            </>
          )}
          <Pressable onPress={() => router.push(`/forecast/${w.id}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.patrolBg, borderRadius: 12, padding: 12, marginTop: 4 }} accessibilityRole="button">
            <Text style={{ flex: 1, fontSize: 15, fontWeight: '700', color: C.patrol }}>{t('fcOpen')}</Text>
            <PlusBadge />
            <Text style={{ fontSize: 18, color: C.patrol }}>›</Text>
          </Pressable>
          <Text style={s.small}>{t('weatherNote')}</Text>
          <Text style={[s.small, { fontSize: 11 }]}>{t('weatherCredit')}</Text>
        </View>

        <View style={{ backgroundColor: C.surface, borderRadius: 16, padding: 16, gap: 6 }}>
          <Text style={s.section}>{t('sunMoon')}</Text>
          {sun && (
            <Text style={s.body}>
              {t('sunrise', { t: hhmm(sun.rise) })} · {t('sunset', { t: hhmm(sun.set) })}
            </Text>
          )}
          <Text style={s.body}>
            {t(`moon_${moon.phase}` as Key)} · {t('moonLit', { p: moon.illumination })}
          </Text>
        </View>

        <View style={{ backgroundColor: C.surface, borderRadius: 16, padding: 16, gap: 8 }}>
          <Text style={s.section}>{t('waterRules')}</Text>
          {w.id === 'kursiu' && <Text style={[s.body, { fontWeight: '600' }]}>{t('lagoonRule')}</Text>}
          {w.id === 'kauno' && <Text style={[s.body, { fontWeight: '600' }]}>{t('kaunasRule')}</Text>}
          {bans.length > 0 && (
            <View style={{ backgroundColor: C.hazardBg, borderRadius: 12, padding: 12, gap: 6 }} accessibilityRole="alert">
              <Text style={{ fontSize: 14, fontWeight: '700', color: C.hazardInk }}>{t('waterClosedWarn')}</Text>
              {bans.map((b) => (
                <Text key={b.id} style={{ fontSize: 14, lineHeight: 20, color: C.hazardInk }}>
                  • {b.title[langOrLt]} ({b.point}): {b.items.filter((x) => x.toLowerCase().startsWith(w.name.split(' ')[0].toLowerCase()) || b.items.length <= 2).join('; ') || b.what[langOrLt]}
                </Text>
              ))}
              <Text style={[s.small, { color: C.hazardInk }]}>{t('waterClosedNote')}</Text>
            </View>
          )}
          {closed.length > 0 && (
            <View style={{ gap: 4 }}>
              <Text style={{ fontSize: 14, fontWeight: '700', color: C.hazardInk }}>{t('closedNow')}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {closed.map(({ sp, st }) => (
                  <Pill key={sp.id} tone="bad" text={`${sp.name[langOrLt]}: ${st.label}`} />
                ))}
              </View>
            </View>
          )}
          <View style={{ gap: 4 }}>
            <Text style={{ fontSize: 14, fontWeight: '700', color: C.okFg }}>{t('openNow')}</Text>
            <Text style={s.small}>{open.map(({ sp }) => sp.name[langOrLt]).join(', ')}</Text>
          </View>
          <Text style={s.small}>{t('waterRulesNote')}</Text>
          <Btn kind="secondary" label={t('navRules')} onPress={() => router.push('/rules')} style={{ height: 44 }} />
        </View>

        <IceHistory waterId={w.id} />

        <View style={{ gap: 6 }}>
          <Text style={s.section}>{t('liveHere')}</Text>
          <View style={{ backgroundColor: C.surface, borderRadius: 16, overflow: 'hidden' }}>
            {here.length === 0 ? <Text style={[s.small, { padding: 14 }]}>{t('noReportsHere')}</Text> : here.map((r, i) => <ReportRow key={r.id} r={r} last={i === here.length - 1} />)}
          </View>
        </View>

        {SHOW_SHOPS && (
        <View style={{ gap: 6 }}>
          <Text style={s.section}>{t('shopsNear')}</Text>
          <View style={{ backgroundColor: C.surface, borderRadius: 16, overflow: 'hidden' }}>
            {nearestShops(shops, w, 3).map((sh, i, arr) => (
              <ShopRow key={sh.id} shop={sh} from={w} last={i === arr.length - 1} />
            ))}
          </View>
        </View>
        )}

      </ScrollView>
    </Screen>
  );
}
