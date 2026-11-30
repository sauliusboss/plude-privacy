import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Screen, Btn, PlusBadge, s } from '../components/UI';
import { BackIcon } from '../components/Icons';
import { C } from '../lib/theme';
import { useApp, waterById } from '../lib/store';
import { fishName } from '../lib/format';
import { Key, monthShort } from '../lib/i18n';
import { compass } from '../lib/weather';
import { analyse, Bucket, Dim, MIN_CATCHES } from '../lib/analysis';

type Period = 'all' | 'year' | 'month';

// Plūdė+: when, in what weather and on what bait your own catches came. Simple filters on top,
// a few plain sentences first, then one bar chart per condition.
export default function Analysis() {
  const app = useApp();
  const { t, langOrLt, catches, plus } = app;
  const [fish, setFish] = useState<string | null>(null);
  const [water, setWater] = useState<string | null>(null);
  const [period, setPeriod] = useState<Period>('all');

  const fishes = useMemo(() => [...new Set(catches.map((c) => c.species))], [catches]);
  const waters = useMemo(() => [...new Set(catches.map((c) => c.waterId).filter(Boolean))], [catches]);

  const list = useMemo(() => {
    const from = period === 'all' ? 0 : Date.now() - (period === 'year' ? 365 : 30) * 86400000;
    return catches.filter((c) => (!fish || c.species === fish) && (!water || c.waterId === water) && c.at >= from);
  }, [catches, fish, water, period]);

  const dims = useMemo(() => analyse(list), [list]);
  const noWx = list.filter((c) => !c.wx).length;
  const topWaters = useMemo(() => {
    const m = new Map<string, number>();
    for (const c of list) if (c.waterId) m.set(c.waterId, (m.get(c.waterId) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id, n]) => ({ id, label: waterById(id).name, n }));
  }, [list]);

  const label = (d: Dim, b: Bucket): string => {
    if (d.id === 'dir') return compass(Number(b.id) * 45, langOrLt);
    if (d.id === 'month') return monthShort(langOrLt, Number(b.id));
    return t(b.label as Key);
  };

  const chip = (on: boolean, text: string, onPress: () => void, key: string) => (
    <Pressable key={key} onPress={onPress} style={{ minHeight: 40, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1, borderColor: on ? C.ink : C.line2, backgroundColor: on ? C.ink : C.surface, justifyContent: 'center' }} accessibilityRole="button" accessibilityState={{ selected: on }}>
      <Text style={{ fontSize: 14, fontWeight: on ? '700' : '500', color: on ? '#FFFFFF' : C.ink }}>{text}</Text>
    </Pressable>
  );

  const Bars = ({ title, items }: { title: string; items: { key: string; text: string; n: number; best?: boolean }[] }) => {
    const total = items.reduce((a, x) => a + x.n, 0);
    const max = Math.max(1, ...items.map((x) => x.n));
    return (
      <View style={{ backgroundColor: C.surface, borderRadius: 16, padding: 16, gap: 8 }}>
        <Text style={s.section}>{title.toUpperCase()}</Text>
        {items.map((x) => (
          <View key={x.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Text style={{ width: 118, fontSize: 14, color: C.ink, fontWeight: x.best ? '700' : '400' }} numberOfLines={2}>{x.text}</Text>
            <View style={{ flex: 1, height: 22, backgroundColor: C.soft, borderRadius: 6, overflow: 'hidden' }}>
              <View style={{ width: `${(x.n / max) * 100}%`, height: '100%', backgroundColor: x.best ? C.bite : '#8FB9A0', borderRadius: 6 }} />
            </View>
            <Text style={{ width: 64, textAlign: 'right', fontSize: 13, color: C.muted }}>
              {x.n}{total ? ` · ${Math.round((x.n / total) * 100)}%` : ''}
            </Text>
          </View>
        ))}
      </View>
    );
  };

  const bests = dims.filter((d) => d.best);

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, padding: 8, backgroundColor: C.surface, borderBottomWidth: 1, borderBottomColor: C.line }}>
        <Pressable onPress={() => router.back()} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }} accessibilityRole="button" accessibilityLabel={t('back')}>
          <BackIcon />
        </Pressable>
        <Text style={[s.h1, { flex: 1 }]} numberOfLines={1}>{t('anTitle')}</Text>
        <PlusBadge />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        {!plus ? (
          <View style={{ backgroundColor: C.surface, borderRadius: 16, padding: 16, gap: 10 }}>
            <Text style={s.body}>{t('anPlusOnly')}</Text>
            <Btn label={t('plusTitle')} onPress={() => router.push('/plus')} />
          </View>
        ) : (
          <>
            <Text style={s.small}>{t('anIntro')}</Text>

            <View style={{ backgroundColor: C.surface, borderRadius: 16, padding: 14, gap: 10 }}>
              <Text style={s.section}>{t('anFish').toUpperCase()}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {chip(!fish, t('anAll'), () => setFish(null), 'all')}
                {fishes.map((f) => chip(fish === f, fishName(f, langOrLt), () => setFish(f), f))}
              </ScrollView>
              {waters.length > 1 && (
                <>
                  <Text style={s.section}>{t('anWater').toUpperCase()}</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                    {chip(!water, t('anAllWaters'), () => setWater(null), 'all')}
                    {waters.map((w) => chip(water === w, waterById(w).name, () => setWater(w), w))}
                  </ScrollView>
                </>
              )}
              <Text style={s.section}>{t('anPeriod').toUpperCase()}</Text>
              <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                {(['all', 'year', 'month'] as Period[]).map((p) => chip(period === p, t(`anP_${p}`), () => setPeriod(p), p))}
              </View>
              <Text style={{ fontSize: 15, fontWeight: '700', color: C.ink }}>{t('anCount', { n: list.length })}</Text>
            </View>

            {list.length < MIN_CATCHES ? (
              <View style={{ backgroundColor: C.warnBg, borderRadius: 16, padding: 16 }}>
                <Text style={{ fontSize: 15, color: C.warnFg }}>{t('anTooFew', { n: MIN_CATCHES, k: list.length })}</Text>
              </View>
            ) : (
              <>
                <View style={{ backgroundColor: C.biteBg, borderRadius: 16, padding: 16, gap: 8 }}>
                  <Text style={[s.section, { color: C.bite }]}>{t('anSummary')}</Text>
                  {bests.length === 0 ? (
                    <Text style={s.body}>{t('anNoClear')}</Text>
                  ) : (
                    bests.map((d) => (
                      <Text key={d.id} style={{ fontSize: 16, color: C.ink, lineHeight: 22 }}>
                        • {t('anBestLine', { dim: t(d.title), best: label(d, d.best!), p: Math.round((d.best!.n / d.total) * 100) })}
                      </Text>
                    ))
                  )}
                </View>

                {dims
                  .filter((d) => d.total > 0)
                  .map((d) => (
                    <Bars
                      key={d.id}
                      title={t(d.title)}
                      items={d.buckets
                        .filter((b) => b.n > 0 || ['trend', 'press', 'time', 'wind', 'moon'].includes(d.id))
                        .sort((a, b) => (d.id === 'bait' ? b.n - a.n : d.id === 'month' ? Number(a.id) - Number(b.id) : 0))
                        .map((b) => ({ key: b.id, text: label(d, b), n: b.n, best: d.best?.id === b.id }))}
                    />
                  ))}

                {topWaters.length > 1 && !water && <Bars title={t('anWaters')} items={topWaters.map((w, i) => ({ key: w.id, text: w.label, n: w.n, best: i === 0 && w.n > topWaters[1].n }))} />}

                {noWx > 0 && <Text style={s.small}>{t('anNoWx')}: {noWx}. {t('anNoWxNote')}</Text>}
              </>
            )}

            <View style={{ backgroundColor: C.surface, borderRadius: 16, padding: 16, gap: 6 }}>
              <Text style={s.section}>{t('anHowTitle').toUpperCase()}</Text>
              <Text style={s.small}>{t('anHow')}</Text>
            </View>
          </>
        )}
      </ScrollView>
    </Screen>
  );
}
