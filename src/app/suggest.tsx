import React, { useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import Constants from 'expo-constants';
import { Screen, Btn, s } from '../components/UI';
import { BackIcon } from '../components/Icons';
import { C } from '../lib/theme';
import { useApp } from '../lib/store';
import { Key } from '../lib/i18n';
import { CONTACT_EMAIL } from '../lib/contact';

const TOPICS: Key[] = ['sugMap', 'sugAlerts', 'sugRules', 'sugPermits', 'sugOther'];

// "Pasiūlymai": an angler writes what is missing; the phone's email app opens with the text ready to send.
// Only the app version and phone model are added. No name or location.
export default function Suggest() {
  const { t, showToast } = useApp();
  const [topic, setTopic] = useState<Key>('sugOther');
  const [text, setText] = useState('');

  const send = async () => {
    if (text.trim().length < 3) return showToast(t('sugEmpty'));
    const pc = Platform.constants as { Model?: string; Release?: string };
    const ver = `${Constants.expoConfig?.version ?? '?'} (${Constants.expoConfig?.android?.versionCode ?? '?'})`;
    const device = Platform.OS === 'android' ? `Android ${pc.Release ?? ''}, ${pc.Model ?? ''}` : Platform.OS;
    const body = `${text.trim()}\n\n—\n${t('sugTopic')}: ${t(topic)}\nPlūdė ${ver} · ${device}`;
    const url = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`Plūdė: ${t(topic)}`)}&body=${encodeURIComponent(body)}`;
    try {
      await Linking.openURL(url);
    } catch {
      showToast(t('sugNoMail', { e: CONTACT_EMAIL }));
    }
  };

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, padding: 8, backgroundColor: C.surface, borderBottomWidth: 1, borderBottomColor: C.line }}>
        <Pressable onPress={() => router.back()} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }} accessibilityRole="button" accessibilityLabel={t('back')}>
          <BackIcon />
        </Pressable>
        <Text style={[s.h1, { flex: 1 }]}>{t('sugTitle')}</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }} keyboardShouldPersistTaps="handled">
        <Text style={s.body}>{t('sugIntro')}</Text>
        <View style={{ gap: 8 }}>
          <Text style={s.section}>{t('sugTopic').toUpperCase()}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {TOPICS.map((k) => {
              const on = k === topic;
              return (
                <Pressable key={k} onPress={() => setTopic(k)} style={{ minHeight: 40, paddingHorizontal: 14, borderRadius: 20, justifyContent: 'center', backgroundColor: on ? C.ink : C.surface, borderWidth: 1, borderColor: on ? C.ink : C.line2 }} accessibilityRole="radio" accessibilityState={{ selected: on }}>
                  <Text style={{ fontSize: 15, fontWeight: '600', color: on ? '#FFFFFF' : C.ink }}>{t(k)}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder={t('sugPlaceholder')}
          placeholderTextColor="#6B8290"
          multiline
          maxLength={2000}
          textAlignVertical="top"
          style={{ minHeight: 160, backgroundColor: C.surface, borderRadius: 14, borderWidth: 1, borderColor: C.line, padding: 14, fontSize: 16, color: C.ink }}
          accessibilityLabel={t('sugPlaceholder')}
        />
        <Btn big kind="primary" label={t('sugSend')} onPress={send} />
        <Text style={s.small}>{t('sugNote', { e: CONTACT_EMAIL })}</Text>
      </ScrollView>
    </Screen>
  );
}
