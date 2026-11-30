import React, { useState } from 'react';
import { Image, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Screen, Btn, s } from '../components/UI';
import { BackIcon, Check } from '../components/Icons';
import { GpsNotice, useReportPlace } from '../components/PlaceStep';
import { C } from '../lib/theme';
import { useApp } from '../lib/store';
import { choosePhoto, PickResult, takePhoto } from '../lib/media';

const input = { height: 48, borderRadius: 12, borderWidth: 1, borderColor: C.line2, backgroundColor: C.surface, paddingHorizontal: 12, fontSize: 16, color: C.ink } as const;

// Save a private spot at your current position (phone only).
export default function SpotAdd() {
  const { t, spots, setPrefs, showToast } = useApp();
  const place = useReportPlace();
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);

  const pick = async (fn: () => Promise<PickResult>) => {
    const r = await fn().catch(() => null);
    if (r === 'denied') showToast(t('noAccess'));
    else if (r) setPhoto(r.uri);
  };

  const save = () => {
    if (!place.ready) return showToast(t('needGps'));
    if (!name.trim()) return showToast(t('nameNeeded'));
    setPrefs({ spots: [{ id: `s${Date.now()}`, name: name.trim(), note: note.trim() || undefined, lat: place.at.lat, lng: place.at.lng, photoUri: photo ?? undefined, createdAt: Date.now() }, ...spots] });
    showToast(t('spotSaved'));
    router.back();
  };

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, padding: 8, backgroundColor: C.surface, borderBottomWidth: 1, borderBottomColor: C.line }}>
        <Pressable onPress={() => router.back()} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }} accessibilityRole="button" accessibilityLabel={t('back')}>
          <BackIcon />
        </Pressable>
        <Text style={[s.h1, { flex: 1 }]}>{t('addSpot')}</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }} keyboardShouldPersistTaps="handled">
        {!place.ready && <GpsNotice gpsOk={place.gpsOk} accuracy={place.accuracy} />}
        <View style={{ gap: 4 }}>
          <Text style={s.small}>{t('spotName')}</Text>
          <TextInput value={name} onChangeText={setName} style={input} maxLength={40} accessibilityLabel={t('spotName')} />
        </View>
        <View style={{ gap: 4 }}>
          <Text style={s.small}>{t('spotNote')}</Text>
          <TextInput value={note} onChangeText={setNote} style={[input, { height: 88, paddingTop: 10, textAlignVertical: 'top' }]} multiline maxLength={300} accessibilityLabel={t('spotNote')} />
        </View>
        <Text style={s.small}>{t('photoOptional')}</Text>
        {photo && <Image source={{ uri: photo }} style={{ width: '100%', height: 180, borderRadius: 14, backgroundColor: C.soft }} />}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Btn kind="secondary" label={t('takePhoto')} onPress={() => pick(() => takePhoto('spots'))} style={{ flex: 1, height: 48 }} />
          <Btn kind="secondary" label={t('choosePhoto')} onPress={() => pick(() => choosePhoto('spots'))} style={{ flex: 1, height: 48 }} />
        </View>
        <Text style={s.small}>{t('spotPrivate')}</Text>
        {place.ready && <Btn big kind="primary" label={t('save')} icon={<Check />} onPress={save} />}
      </ScrollView>
    </Screen>
  );
}
