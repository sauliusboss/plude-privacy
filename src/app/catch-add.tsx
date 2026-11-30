import React, { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Screen, Btn, Pill, s } from '../components/UI';
import { BackIcon, Check, Search } from '../components/Icons';
import { C } from '../lib/theme';
import { useApp, waterById } from '../lib/store';
import { BAITS, BITE_SPECIES, CatchWx, nearestWaterTo } from '../lib/data';
import { fishName } from '../lib/format';
import { fmt, DICT } from '../lib/i18n';
import { SPECIES, speciesStatus } from '../lib/rules';
import { choosePhoto, PickResult, takePhoto } from '../lib/media';
import { closuresFor } from '../lib/closures';
import { WaterPicker } from '../components/WaterRow';
import { getForecast, pressureTrend } from '../lib/weather';

const input = { height: 48, borderRadius: 12, borderWidth: 1, borderColor: C.line2, backgroundColor: C.surface, paddingHorizontal: 12, fontSize: 16, color: C.ink } as const;
const num = (v: string) => {
  const n = Number(v.replace(',', '.'));
  return v.trim() && isFinite(n) && n > 0 ? n : undefined;
};

// Private catch log (phone only), with a rules check: too small, closed season or card needed.
export default function CatchAdd() {
  const { t, langOrLt, catches, setPrefs, showToast, pos, hasGps } = useApp();
  const [species, setSpecies] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [len, setLen] = useState('');
  const [kg, setKg] = useState('');
  const [kept, setKept] = useState(false);
  const [photo, setPhoto] = useState<string | null>(null);
  const [bait, setBait] = useState<string | undefined>(undefined);
  const [saving, setSaving] = useState(false);

  const norm = (v: string) => v.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const list = useMemo(() => BITE_SPECIES.filter((f) => !q.trim() || norm(fishName(f, langOrLt)).includes(norm(q.trim()))), [q, langOrLt]);

  // What the rules say about this fish.
  const warn = useMemo(() => {
    if (!species) return null;
    const sp = SPECIES.find((x) => x.id === species);
    if (!sp) return null;
    const name = sp.name[langOrLt];
    if (sp.card) return t('catchWarnCard', { f: name });
    const st = speciesStatus(sp, langOrLt, new Date());
    if (st.kind === 'banned') return t('catchWarnClosed', { f: name, st: st.label });
    const l = num(len);
    if (l && ((sp.minCm && l < sp.minCm) || (sp.maxCm && l > sp.maxCm))) {
      const r = sp.minCm && sp.maxCm ? fmt(DICT[langOrLt].rangeCm, { a: sp.minCm, b: sp.maxCm }) : fmt(DICT[langOrLt].fromCm, { n: sp.minCm ?? 0 });
      return t('catchWarnSize', { f: name, r });
    }
    return null;
  }, [species, len, langOrLt, t]);

  const [waterId, setWaterId] = useState<string | undefined>(hasGps ? nearestWaterTo(pos).id : undefined);
  const waterBans = waterId ? closuresFor(waterId, new Date()) : [];

  const pick = async (fn: () => Promise<PickResult>) => {
    const r = await fn().catch(() => null);
    if (r === 'denied') showToast(t('noAccess'));
    else if (r) setPhoto(r.uri);
  };

  // Weather right now at the water (or at you) for the personal analysis; saving never waits more than 4 s.
  const weatherNow = async (): Promise<CatchWx | undefined> => {
    const at = waterId ? waterById(waterId) : hasGps ? pos : null;
    if (!at) return undefined;
    const fc = await Promise.race([getForecast(at.lat, at.lng), new Promise<null>((r) => setTimeout(() => r(null), 4000))]).catch(() => null);
    const h = fc?.hours[0];
    if (!fc || !h) return undefined;
    return { p: Math.round(h.pressure * 10) / 10, dp6: pressureTrend(fc), temp: Math.round(h.temp * 10) / 10, wind: Math.round(h.wind * 10) / 10, dir: Math.round(h.windDir) };
  };

  const save = async () => {
    if (!species || saving) return;
    setSaving(true);
    const wx = await weatherNow();
    setPrefs({
      catches: [
        { id: `c${Date.now()}`, species, lengthCm: num(len), weightKg: num(kg), kept, waterId: waterId ?? '', lat: hasGps ? pos.lat : 0, lng: hasGps ? pos.lng : 0, photoUri: photo ?? undefined, at: Date.now(), bait, wx },
        ...catches,
      ],
    });
    showToast(t('catchSaved'));
    router.back();
  };

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, padding: 8, backgroundColor: C.surface, borderBottomWidth: 1, borderBottomColor: C.line }}>
        <Pressable onPress={() => (species ? setSpecies(null) : router.back())} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }} accessibilityRole="button" accessibilityLabel={t('back')}>
          <BackIcon />
        </Pressable>
        <Text style={[s.h1, { flex: 1 }]}>{species ? fishName(species, langOrLt) : t('addCatch')}</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }} keyboardShouldPersistTaps="handled">
        {!species ? (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, height: 48, borderRadius: 12, borderWidth: 1, borderColor: C.line2, backgroundColor: C.surface, paddingHorizontal: 12 }}>
              <Search />
              <TextInput value={q} onChangeText={setQ} placeholder={t('searchFish')} placeholderTextColor="#6B8290" style={{ flex: 1, fontSize: 16, color: C.ink }} accessibilityLabel={t('searchFish')} />
            </View>
            <View style={{ backgroundColor: C.surface, borderRadius: 14, overflow: 'hidden' }}>
              {list.map((f, i) => (
                <Pressable key={f} onPress={() => setSpecies(f)} accessibilityRole="button" style={{ minHeight: 52, paddingHorizontal: 16, justifyContent: 'center', borderTopWidth: i ? 1 : 0, borderTopColor: C.line }}>
                  <Text style={{ fontSize: 17, fontWeight: '600', color: C.ink }}>{fishName(f, langOrLt)}</Text>
                </Pressable>
              ))}
            </View>
          </>
        ) : (
          <>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={s.small}>{t('lengthCm')}</Text>
                <TextInput value={len} onChangeText={setLen} keyboardType="decimal-pad" style={input} accessibilityLabel={t('lengthCm')} />
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={s.small}>{t('weightKg')}</Text>
                <TextInput value={kg} onChangeText={setKg} keyboardType="decimal-pad" style={input} accessibilityLabel={t('weightKg')} />
              </View>
            </View>
            {warn && <Pill tone="bad" text={warn} />}
            <Text style={s.small}>{t('permitWater')}</Text>
            <WaterPicker value={waterId} onChange={setWaterId} />
            {waterBans.length > 0 && <Pill tone="bad" text={t('catchClosedWarn', { w: waterById(waterId ?? '').name })} />}
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Btn kind={!kept ? 'ok' : 'secondary'} label={t('released')} onPress={() => setKept(false)} style={{ flex: 1, height: 48 }} />
              <Btn kind={kept ? 'primary' : 'secondary'} label={t('kept')} onPress={() => setKept(true)} style={{ flex: 1, height: 48 }} />
            </View>
            <Text style={s.small}>{t('catchBait')}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {BAITS.map((b) => {
                const on = bait === b;
                return (
                  <Pressable key={b} onPress={() => setBait(on ? undefined : b)} style={{ minHeight: 40, paddingHorizontal: 12, borderRadius: 20, borderWidth: 1, borderColor: on ? C.ink : C.line2, backgroundColor: on ? C.ink : C.surface, justifyContent: 'center' }} accessibilityRole="button" accessibilityState={{ selected: on }}>
                    <Text style={{ fontSize: 14, fontWeight: on ? '700' : '500', color: on ? '#FFFFFF' : C.ink }}>{t(`bait_${b}`)}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={s.small}>{t('photoOptional')}</Text>
            {photo && <Image source={{ uri: photo }} style={{ width: '100%', height: 180, borderRadius: 14, backgroundColor: C.soft }} />}
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Btn kind="secondary" label={t('takePhoto')} onPress={() => pick(() => takePhoto('catches'))} style={{ flex: 1, height: 48 }} />
              <Btn kind="secondary" label={t('choosePhoto')} onPress={() => pick(() => choosePhoto('catches'))} style={{ flex: 1, height: 48 }} />
            </View>
            <Btn big kind="primary" label={saving ? '…' : t('save')} icon={<Check />} onPress={save} />
            <Text style={[s.small, { textAlign: 'center' }]}>{t('catchPersonal')}</Text>
          </>
        )}
      </ScrollView>
    </Screen>
  );
}
