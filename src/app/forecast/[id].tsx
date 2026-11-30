import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Svg, { Line, Polyline, Rect, Text as SvgText } from 'react-native-svg';
import { Screen, Btn, s } from '../../components/UI';
import { BackIcon } from '../../components/Icons';
import { C } from '../../lib/theme';
import { useApp, waterById } from '../../lib/store';
import { decimal, fmtWeekday } from '../../lib/i18n';
import { compass, days, Forecast, getForecast } from '../../lib/weather';

// Plūdė+: 7-day weather for a water body. Anglers mostly care about the pressure trend and the wind,
// so those get a chart each; every day also has one plain row.
export default function ForecastScreen() {
  const app = useApp();
  const { t, langOrLt, plus } = app;
  const { id } = useLocalSearchParams<{ id: string }>();
  const w = waterById(id ?? '');
  const [fc, setFc] = useState<Forecast | null | 'loading'>('loading');
  const { width } = useWindowDimensions();
  const chartW = Math.min(width, 600) - 64;

  useEffect(() => {
    let alive = true;
    getForecast(w.lat, w.lng).then((f) => alive && setFc(f));
    return () => {
      alive = false;
    };
  }, [w.lat, w.lng]);

  const list = fc && fc !== 'loading' ? days(fc) : [];
  const t0 = list.length ? list[0].date.getTime() : 0;
  const t1 = list.length ? list[list.length - 1].date.getTime() + 86400000 : 1;
  const pts = fc && fc !== 'loading' ? fc.all.filter((h) => h.time >= t0 && h.time < t1) : [];
  const pMin = pts.length ? Math.floor(Math.min(...pts.map((h) => h.pressure)) - 1) : 0;
  const pMax = pts.length ? Math.ceil(Math.max(...pts.map((h) => h.pressure)) + 1) : 1;
  const H = 120;
  const x = (time: number) => ((time - t0) / (t1 - t0)) * chartW;
  const y = (p: number) => H - ((p - pMin) / (pMax - pMin)) * H;
  const wMax = Math.max(8, ...list.map((d) => d.wind));

  const trendOf = (dAm: number, dPm: number) => {
    const d = Math.round((dPm - dAm) * 10) / 10;
    return d <= -2 ? { arrow: '↓', text: t('fcPressFall'), color: C.hazard } : d >= 2 ? { arrow: '↑', text: t('fcPressRise'), color: C.patrol } : { arrow: '→', text: t('fcPressSteady'), color: C.muted };
  };

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, padding: 8, backgroundColor: C.surface, borderBottomWidth: 1, borderBottomColor: C.line }}>
        <Pressable onPress={() => router.back()} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }} accessibilityRole="button" accessibilityLabel={t('back')}>
          <BackIcon />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={s.h1} numberOfLines={1}>{t('fcTitle')}</Text>
          <Text style={s.small} numberOfLines={1}>{w.name}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        {!plus ? (
          <View style={{ backgroundColor: C.surface, borderRadius: 16, padding: 16, gap: 10 }}>
            <Text style={s.body}>{t('fcPlusOnly')}</Text>
            <Btn label={t('plusTitle')} onPress={() => router.push('/plus')} />
          </View>
        ) : fc === 'loading' ? (
          <Text style={s.small}>…</Text>
        ) : !fc || !list.length ? (
          <Text style={s.body}>{t('weatherOff')}</Text>
        ) : (
          <>
            <Text style={s.small}>{t('fcIntro')}</Text>

            <View style={{ backgroundColor: C.surface, borderRadius: 16, padding: 16, gap: 8 }}>
              <Text style={s.section}>{t('fcPressure')}</Text>
              <Svg width={chartW} height={H + 22}>
                {list.map((d, i) => (
                  <React.Fragment key={i}>
                    {i % 2 === 1 && <Rect x={x(d.date.getTime())} y={0} width={chartW / list.length} height={H} fill={C.soft} />}
                    <SvgText x={x(d.date.getTime()) + chartW / list.length / 2} y={H + 16} fontSize={11} fill={C.muted} textAnchor="middle">
                      {fmtWeekday(langOrLt, d.date)}
                    </SvgText>
                  </React.Fragment>
                ))}
                <Line x1={0} y1={H} x2={chartW} y2={H} stroke={C.line2} strokeWidth={1} />
                <Polyline points={pts.map((h) => `${x(h.time)},${y(h.pressure)}`).join(' ')} fill="none" stroke={C.patrol} strokeWidth={2.5} />
                <SvgText x={2} y={11} fontSize={10} fill={C.muted}>{pMax}</SvgText>
                <SvgText x={2} y={H - 3} fontSize={10} fill={C.muted}>{pMin}</SvgText>
              </Svg>
              <Text style={s.small}>{t('fcPressureNote')}</Text>
            </View>

            <View style={{ backgroundColor: C.surface, borderRadius: 16, padding: 16, gap: 8 }}>
              <Text style={s.section}>{t('fcWind')}</Text>
              <Svg width={chartW} height={H + 40}>
                {list.map((d, i) => {
                  const bw = chartW / list.length;
                  const bh = (d.wind / wMax) * H;
                  const strong = d.wind >= 8;
                  return (
                    <React.Fragment key={i}>
                      <Rect x={i * bw + bw * 0.2} y={H - bh} width={bw * 0.6} height={bh} rx={4} fill={strong ? C.hazard : C.ice} />
                      <SvgText x={i * bw + bw / 2} y={H - bh - 4} fontSize={11} fontWeight="bold" fill={C.ink} textAnchor="middle">{Math.round(d.wind)}</SvgText>
                      <SvgText x={i * bw + bw / 2} y={H + 16} fontSize={11} fill={C.ink} textAnchor="middle">{compass(d.windDir, langOrLt)}</SvgText>
                      <SvgText x={i * bw + bw / 2} y={H + 32} fontSize={11} fill={C.muted} textAnchor="middle">{fmtWeekday(langOrLt, d.date)}</SvgText>
                    </React.Fragment>
                  );
                })}
              </Svg>
              <Text style={s.small}>{t('fcWindNote')}</Text>
            </View>

            <View style={{ backgroundColor: C.surface, borderRadius: 16, overflow: 'hidden' }}>
              {list.map((d, i) => {
                const tr = trendOf(d.pAm, d.pPm);
                return (
                  <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderTopColor: C.line }}>
                    <Text style={{ width: 52, fontSize: 15, fontWeight: '700', color: C.ink }}>{fmtWeekday(langOrLt, d.date)}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 15, color: C.ink }}>
                        {Math.round(d.min)}…{Math.round(d.max)}°C · {compass(d.windDir, langOrLt)} {Math.round(d.wind)} m/s
                      </Text>
                      <Text style={{ fontSize: 13, color: C.muted }}>
                        {d.precip > 0 ? t('fcRain', { mm: decimal(langOrLt, d.precip) }) : t('fcDry')}
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={{ fontSize: 18, fontWeight: '800', color: tr.color }}>{tr.arrow} {Math.round(d.pPm)}</Text>
                      <Text style={{ fontSize: 11, color: tr.color }}>{tr.text}</Text>
                    </View>
                  </View>
                );
              })}
            </View>
            <Text style={[s.small, { fontSize: 11 }]}>{t('weatherCredit')}</Text>
          </>
        )}
      </ScrollView>
    </Screen>
  );
}
