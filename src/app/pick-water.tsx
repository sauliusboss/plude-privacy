import React, { useMemo, useState } from 'react';
import { FlatList, Platform, Pressable, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Screen, s } from '../components/UI';
import { BackIcon, Search } from '../components/Icons';
import { WaterRow } from '../components/WaterRow';
import { C } from '../lib/theme';
import { useApp } from '../lib/store';
import { searchWaters, watersNear, WATERS } from '../lib/waters';

// Shared water body picker: saving a water body, "I'm at the water" and other places.
// Empty search shows the ones closest to you; typing searches all named Lithuanian waters.
export default function PickWater() {
  const { t, saved, setPrefs, showToast, limits, pos, hasGps } = useApp();
  const { next } = useLocalSearchParams<{ next?: string }>();
  const [q, setQ] = useState('');
  // Without GPS the "closest" list would be a guess, so only search is offered.
  const list = useMemo(() => (q.trim() ? searchWaters(q) : hasGps || Platform.OS === 'web' ? watersNear(pos, 30) : []), [q, pos, hasGps]);

  const choose = (id: string) => {
    if (next === 'save') {
      if (saved.includes(id)) return router.back();
      if (saved.length >= limits.saved) {
        showToast(t('max3', { n: limits.saved }));
        return;
      }
      setPrefs({ saved: [...saved, id] });
      router.back();
    } else router.push(`/water/${id}`);
  };

  return (
    <Screen bg={C.bg}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, padding: 8, backgroundColor: C.surface, borderBottomWidth: 1, borderBottomColor: C.line }}>
        <Pressable onPress={() => router.back()} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }} accessibilityRole="button" accessibilityLabel={t('back')}>
          <BackIcon />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={s.h1}>{t('pickWater')}</Text>
          <Text style={s.small}>{t('watersCount', { n: WATERS.length })}</Text>
        </View>
      </View>
      <View style={{ margin: 16, marginBottom: 8, height: 48, borderRadius: 12, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14 }}>
        <Search size={18} />
        <TextInput value={q} onChangeText={setQ} placeholder={t('waterSearch')} placeholderTextColor="#6B8290" style={{ flex: 1, fontSize: 16, color: C.ink }} accessibilityLabel={t('waterSearch')} autoFocus />
      </View>
      <Text style={[s.small, { marginHorizontal: 16, marginBottom: 8 }]}>{q.trim() ? (list.length ? '' : t('noWaterFound')) : list.length ? t('nearYou') : ''}</Text>
      <FlatList
        data={list}
        keyExtractor={(w) => w.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ marginHorizontal: 16, backgroundColor: C.surface, borderRadius: 14, paddingBottom: 4 }}
        renderItem={({ item, index }) => <WaterRow w={item} first={index === 0} onPress={() => choose(item.id)} />}
        ListFooterComponent={<Text style={[s.small, { fontSize: 11, padding: 14 }]}>{t('watersCredit')}</Text>}
      />
    </Screen>
  );
}
