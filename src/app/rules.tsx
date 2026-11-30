import React, { useState } from 'react';
import { router } from 'expo-router';
import { Linking, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Screen, Pill, s } from '../components/UI';
import { Basket, Search, Ticket } from '../components/Icons';
import { C } from '../lib/theme';
import { useApp } from '../lib/store';
import { fmtDate } from '../lib/i18n';
import { GENERAL, PROTECTED, RULES_CHECKED, RULES_EDITION, RULES_SOURCES, SPECIES, speciesFacts, speciesStatus } from '../lib/rules';
import { permitState, sortPermits } from '../lib/permits';
import { ClosuresSection } from '../components/Closures';
import { countFor } from '../lib/recipes';

export default function Rules() {
  const { t, langOrLt, permits } = useApp();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const today = new Date();
  const top = sortPermits(permits, today)[0];
  const topState = top ? permitState(top, today) : null;
  const permitLine = !topState
    ? t('noPermits')
    : topState.kind === 'expired'
      ? t('permitExpired')
      : topState.kind === 'future'
        ? t('permitStarts', { n: topState.days })
        : t('permitDaysLeft', { n: topState.days });

  const list = SPECIES.filter((sp) => sp.name[langOrLt].toLowerCase().includes(q.trim().toLowerCase()));

  return (
    <Screen nav>
      <View style={{ paddingHorizontal: 16, paddingVertical: 12, backgroundColor: C.surface, borderBottomWidth: 1, borderBottomColor: C.line, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={s.h1}>{t('rulesTitle')}</Text>
        <Text style={s.small}>{t('today', { date: fmtDate(langOrLt, today) })}</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }} keyboardShouldPersistTaps="handled">
        <Pressable onPress={() => router.replace('/permits')} style={{ backgroundColor: C.ink, borderRadius: 14, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 10 }} accessibilityRole="button">
          <Ticket />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 12, color: '#B9CCD6' }}>{t('myPermits')}</Text>
            <Text style={{ fontSize: 16, fontWeight: '700', color: '#FFFFFF' }}>{permitLine}</Text>
          </View>
          <Text style={{ color: '#FFFFFF', fontSize: 22 }}>›</Text>
        </Pressable>

        <View style={{ backgroundColor: C.surface, borderRadius: 14, padding: 12, flexDirection: 'row', gap: 10, alignItems: 'center' }}>
          <Basket />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 14, fontWeight: '700', color: C.ink }}>{t('limit5')}</Text>
            <Text style={s.small}>{t('limitNote')}</Text>
          </View>
        </View>

        <View style={{ height: 46, borderRadius: 12, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14 }}>
          <Search size={18} />
          <TextInput value={q} onChangeText={setQ} placeholder={t('searchFish')} placeholderTextColor="#6B8290" style={{ flex: 1, fontSize: 15, color: C.ink }} accessibilityLabel={t('searchFish')} />
        </View>

        <View style={{ backgroundColor: C.surface, borderRadius: 14 }}>
          {list.length === 0 && <Text style={[s.small, { padding: 14 }]}>{t('noFish')}</Text>}
          {list.map((sp, i) => {
            const st = speciesStatus(sp, langOrLt, today);
            const isOpen = open === sp.id;
            return (
              <Pressable
                key={sp.id}
                onPress={() => setOpen(isOpen ? null : sp.id)}
                accessibilityRole="button"
                accessibilityState={{ expanded: isOpen }}
                style={{ paddingHorizontal: 14, paddingVertical: 10, gap: 4, borderTopWidth: i ? 1 : 0, borderTopColor: C.soft }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <Text style={{ fontSize: 16, fontWeight: '700', color: C.ink, flexShrink: 1 }}>{sp.name[langOrLt]}</Text>
                  <Pill tone={st.kind === 'allowed' ? 'ok' : st.kind === 'ending' ? 'warn' : 'bad'} text={st.label} />
                </View>
                <Text style={s.small}>
                  {speciesFacts(sp, langOrLt)}
                  {(sp.note || countFor(sp.id) > 0) && !isOpen ? ' · ›' : ''}
                </Text>
                {isOpen && sp.note && <Text style={[s.body, { fontSize: 14 }]}>{sp.note[langOrLt]}</Text>}
                {isOpen && countFor(sp.id) > 0 && (
                  <Text onPress={() => router.push(`/recipes?fish=${sp.id}`)} style={{ fontSize: 15, fontWeight: '700', color: '#0A6E8A', paddingVertical: 6 }} accessibilityRole="link">
                    {t('recipesFor', { n: countFor(sp.id) })} ›
                  </Text>
                )}
              </Pressable>
            );
          })}
        </View>

        <ClosuresSection />

        <Text style={[s.section, { marginTop: 8 }]}>{t('rulesProtected')}</Text>
        <View style={{ backgroundColor: C.hazardBg, borderRadius: 14, padding: 14 }}>
          <Text style={{ fontSize: 15, color: C.hazardInk, lineHeight: 22 }}>{PROTECTED.map((p) => p[langOrLt]).join(', ')}</Text>
        </View>

        <Text style={[s.section, { marginTop: 8 }]}>{t('rulesGeneral')}</Text>
        <View style={{ backgroundColor: C.surface, borderRadius: 14 }}>
          {GENERAL.map((g, i) => {
            const id = `g${i}`;
            const isOpen = open === id;
            return (
              <Pressable
                key={id}
                onPress={() => setOpen(isOpen ? null : id)}
                accessibilityRole="button"
                accessibilityState={{ expanded: isOpen }}
                style={{ paddingHorizontal: 14, paddingVertical: 12, gap: 6, borderTopWidth: i ? 1 : 0, borderTopColor: C.soft }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={{ fontSize: 16, fontWeight: '700', color: C.ink, flex: 1 }}>{g.title[langOrLt]}</Text>
                  <Text style={{ fontSize: 20, color: C.muted }}>{isOpen ? '−' : '+'}</Text>
                </View>
                {isOpen && <Text style={[s.body, { fontSize: 14 }]}>{g.text[langOrLt]}</Text>}
              </Pressable>
            );
          })}
        </View>

        <View style={{ backgroundColor: C.warnBg, borderRadius: 14, padding: 14, gap: 6 }}>
          <Text style={{ fontSize: 14, fontWeight: '700', color: C.warnFg }}>{t('rulesDisclaimer')}</Text>
          <Text style={[s.small, { color: C.warnFg }]}>{t('rulesChecked', { e: RULES_EDITION, c: RULES_CHECKED })}</Text>
        </View>
        <Text style={s.small}>{t('rulesSources')}</Text>
        {RULES_SOURCES.map((src) => (
          <Pressable key={src.url} onPress={() => Linking.openURL(src.url)} accessibilityRole="link" style={{ minHeight: 40, justifyContent: 'center' }}>
            <Text style={{ fontSize: 14, color: '#0A6E8A', textDecorationLine: 'underline' }}>{src.label}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </Screen>
  );
}
