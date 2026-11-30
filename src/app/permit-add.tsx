import React, { useState } from 'react';
import { Image, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Screen, Btn, s } from '../components/UI';
import { BackIcon, Check } from '../components/Icons';
import { C } from '../lib/theme';
import { PermitType, useApp } from '../lib/store';
import { WaterPicker } from '../components/WaterRow';
import { fmtDate } from '../lib/i18n';
import { PERMIT_LABEL, isoDate, parseDate } from '../lib/permits';
import { choosePdf, choosePhoto, Picked, PickResult, takePhoto } from '../lib/media';
import { scheduleExpiryReminder } from '../lib/reminders';

const TYPES: PermitType[] = ['ticket', 'card', 'lease'];

function Choice({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
  <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: active }} style={{ minHeight: 44, paddingHorizontal: 14, borderRadius: 12, borderWidth: active ? 2 : 1, borderColor: active ? C.ink : C.line2, backgroundColor: active ? C.navActive : C.surface, justifyContent: 'center' }}>
    <Text style={{ fontSize: 15, fontWeight: active ? '700' : '600', color: C.ink }}>{label}</Text>
  </Pressable>
  );
}

function DateField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
  <View style={{ flex: 1, gap: 4 }}>
    <Text style={s.small}>{label}</Text>
    <TextInput
      value={value}
      onChangeText={onChange}
      placeholder="2026-12-31"
      placeholderTextColor="#8FA5AF"
      keyboardType="numbers-and-punctuation"
      maxLength={10}
      style={{ height: 48, borderRadius: 12, borderWidth: 1, borderColor: C.line2, backgroundColor: C.surface, paddingHorizontal: 12, fontSize: 16, color: C.ink }}
      accessibilityLabel={label}
    />
  </View>
  );
}


export default function PermitAdd() {
  const { t, langOrLt, permits, setPrefs, showToast } = useApp();
  const [file, setFile] = useState<Picked | null>(null);
  const [type, setType] = useState<PermitType>('ticket');
  const [waterId, setWaterId] = useState<string | undefined>(undefined);
  const [from, setFrom] = useState(isoDate(new Date()));
  const [until, setUntil] = useState('');
  const [busy, setBusy] = useState(false);

  const pick = async (fn: () => Promise<PickResult>) => {
    try {
      const r = await fn();
      if (r === 'denied') showToast(t('noAccess'));
      else if (r) setFile(r);
    } catch {
      showToast(t('noAccess'));
    }
  };

  const save = async () => {
    const f = parseDate(from);
    const u = parseDate(until);
    if (!f || !u || u < f) return showToast(t('dateBad'));
    setBusy(true);
    const reminderId = await scheduleExpiryReminder(u, t('reminderTitle'), t('reminderBody', { type: t(PERMIT_LABEL[type]), date: fmtDate(langOrLt, u) }));
    setPrefs({
      permits: [...permits, { id: `p${Date.now()}`, type, waterId, from: from.trim(), until: until.trim(), fileUri: file?.uri, fileKind: file?.kind, reminderId }],
    });
    // A reminder is skipped on purpose when the end is less than 3 days away.
    const needed = u.getTime() - Date.now() > 3 * 86400000;
    showToast(reminderId || !needed ? t('permitSaved') : t('reminderOff'));
    router.back();
  };

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, padding: 8, backgroundColor: C.surface, borderBottomWidth: 1, borderBottomColor: C.line }}>
        <Pressable onPress={() => router.back()} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }} accessibilityRole="button" accessibilityLabel={t('back')}>
          <BackIcon />
        </Pressable>
        <Text style={[s.h1, { flex: 1 }]}>{t('addPermit')}</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 18 }} keyboardShouldPersistTaps="handled">
        <View style={{ backgroundColor: C.surface, borderRadius: 14, borderWidth: 1, borderColor: C.line, padding: 14, gap: 6 }}>
          <Text style={{ fontSize: 16, fontWeight: '700', color: C.ink }}>{t('alisHowTitle')}</Text>
          <Text style={s.small}>{t('alisHowPdf')}</Text>
          <Text style={s.small}>{t('alisHowShot')}</Text>
          <Text style={s.small}>{t('alisHowPaper')}</Text>
          <Text style={s.small}>{t('alisHowDates')}</Text>
        </View>

        <View style={{ gap: 8 }}>
          <Text style={s.section}>{t('permitFile')}</Text>
          {file?.kind === 'image' && <Image source={{ uri: file.uri }} style={{ width: '100%', height: 180, borderRadius: 14, backgroundColor: C.soft }} resizeMode="cover" />}
          {file?.kind === 'pdf' && (
            <View style={{ height: 56, borderRadius: 14, backgroundColor: C.okBg, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14 }}>
              <Check color={C.okFg} />
              <Text style={{ fontSize: 15, fontWeight: '700', color: C.okFg }}>PDF</Text>
            </View>
          )}
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Btn kind="secondary" label={t('takePhoto')} onPress={() => pick(() => takePhoto('permits'))} style={{ flex: 1, height: 48 }} />
            <Btn kind="secondary" label={t('choosePhoto')} onPress={() => pick(() => choosePhoto('permits'))} style={{ flex: 1, height: 48 }} />
          </View>
          <Btn kind="secondary" label={t('choosePdf')} onPress={() => pick(() => choosePdf('permits'))} style={{ height: 48 }} />
        </View>

        <View style={{ gap: 8 }}>
          <Text style={s.section}>{t('permitType')}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {TYPES.map((k) => (
              <Choice key={k} label={t(PERMIT_LABEL[k])} active={type === k} onPress={() => setType(k)} />
            ))}
          </View>
        </View>

        <View style={{ gap: 8 }}>
          <Text style={s.section}>{t('permitWater')}</Text>
          <WaterPicker value={waterId} onChange={setWaterId} allowNone noneLabel={t('permitAllWaters')} />
        </View>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <DateField label={t('permitFrom')} value={from} onChange={setFrom} />
          <DateField label={t('permitUntil')} value={until} onChange={setUntil} />
        </View>
        <Text style={s.small}>{t('remind')}</Text>

        <Btn big kind="primary" label={t('save')} icon={<Check />} onPress={busy ? () => {} : save} />
      </ScrollView>
    </Screen>
  );
}
