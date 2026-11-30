import React, { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Pill, s } from './UI';
import { Search } from './Icons';
import { C } from '../lib/theme';
import { useApp } from '../lib/store';
import { fmtDayMonth } from '../lib/i18n';
import { ANNEX7, CLOSURES, Closure, isActive, norm, searchClosures } from '../lib/closures';

// Rules tab section: rivers and lakes closed today (annexes 1–6 and point 10), searchable, plus the annex 7 lakes.
export function ClosuresSection() {
  const { t, langOrLt } = useApp();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const today = new Date();
  const period = (c: Closure) => (c.from && c.to ? `${fmtDayMonth(langOrLt, c.from[0], c.from[1])} – ${fmtDayMonth(langOrLt, c.to[0], c.to[1])}` : t('closedAllYear'));
  const active = CLOSURES.filter((c) => isActive(c, today));
  const later = CLOSURES.filter((c) => !isActive(c, today));
  const hits = searchClosures(q);
  const lakeHits = q.trim().length >= 2 ? ANNEX7.lakes.filter((l) => norm(l).includes(norm(q.trim()))) : [];

  const Group = ({ c, on }: { c: Closure; on: boolean }) => {
    const isOpen = open === c.id;
    return (
      <View style={{ paddingHorizontal: 14, paddingVertical: 12, gap: 6, borderTopWidth: 1, borderTopColor: C.soft }}>
        <Text style={{ fontSize: 15, fontWeight: '700', color: C.ink }}>{c.title[langOrLt]}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          <Pill tone={on ? 'bad' : 'warn'} text={period(c)} />
          <Pill tone="warn" text={c.point} />
        </View>
        <Text style={s.small}>{c.what[langOrLt]}</Text>
        <Pressable onPress={() => setOpen(isOpen ? null : c.id)} accessibilityRole="button" accessibilityState={{ expanded: isOpen }} style={{ minHeight: 40, justifyContent: 'center' }}>
          <Text style={{ fontSize: 14, color: '#0A6E8A', textDecorationLine: 'underline' }}>{isOpen ? t('hideList') : t('showList', { n: c.items.length })}</Text>
        </Pressable>
        {isOpen && <Text style={[s.body, { fontSize: 14 }]}>{c.items.join(c.items.length > 30 ? ', ' : '\n')}</Text>}
      </View>
    );
  };

  return (
    <View style={{ gap: 8 }}>
      <Text style={[s.section, { marginTop: 8 }]}>{t('closedNowTitle')}</Text>
      <View style={{ height: 46, borderRadius: 12, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14 }}>
        <Search size={18} />
        <TextInput value={q} onChangeText={setQ} placeholder={t('closedSearch')} placeholderTextColor="#6B8290" style={{ flex: 1, fontSize: 15, color: C.ink }} accessibilityLabel={t('closedSearch')} />
      </View>
      {q.trim().length >= 2 && (
        <View style={{ backgroundColor: C.surface, borderRadius: 14, overflow: 'hidden' }}>
          {hits.length === 0 && lakeHits.length === 0 && <Text style={[s.small, { padding: 14 }]}>{t('closedNoMatch')}</Text>}
          {hits.slice(0, 40).map(({ c, item }, i) => {
            const on = isActive(c, today);
            return (
              <View key={c.id + i} style={{ paddingHorizontal: 14, paddingVertical: 10, gap: 4, borderTopWidth: i ? 1 : 0, borderTopColor: C.soft }}>
                <Text style={{ fontSize: 15, fontWeight: '700', color: C.ink }}>{item}</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  <Pill tone={on ? 'bad' : 'ok'} text={`${period(c)} (${c.point})`} />
                </View>
                <Text style={s.small}>{c.what[langOrLt]}</Text>
              </View>
            );
          })}
          {lakeHits.map((l, i) => (
            <View key={'a7' + i} style={{ paddingHorizontal: 14, paddingVertical: 10, gap: 4, borderTopWidth: hits.length + i ? 1 : 0, borderTopColor: C.soft }}>
              <Text style={{ fontSize: 15, fontWeight: '700', color: C.ink }}>{l}</Text>
              <Text style={s.small}>{t('annex7Title')}</Text>
            </View>
          ))}
        </View>
      )}
      <View style={{ backgroundColor: C.surface, borderRadius: 14, overflow: 'hidden' }}>
        <Text style={[s.small, { padding: 14 }]}>{active.length ? t('closedInland') : t('closedNone')}</Text>
        {active.map((c) => (
          <Group key={c.id} c={c} on />
        ))}
      </View>
      {later.length > 0 && (
        <>
          <Text style={[s.section, { marginTop: 4 }]}>{t('closedLater')}</Text>
          <View style={{ backgroundColor: C.surface, borderRadius: 14, overflow: 'hidden' }}>
            {later.map((c) => (
              <Group key={c.id} c={c} on={false} />
            ))}
          </View>
        </>
      )}
      <View style={{ backgroundColor: C.surface, borderRadius: 14, padding: 14, gap: 6 }}>
        <Text style={{ fontSize: 15, fontWeight: '700', color: C.ink }}>{t('annex7Title')}</Text>
        <Text style={[s.body, { fontSize: 14 }]}>{ANNEX7.rules[langOrLt]}</Text>
        <Pressable onPress={() => setOpen(open === 'a7' ? null : 'a7')} accessibilityRole="button" accessibilityState={{ expanded: open === 'a7' }} style={{ minHeight: 40, justifyContent: 'center' }}>
          <Text style={{ fontSize: 14, color: '#0A6E8A', textDecorationLine: 'underline' }}>{open === 'a7' ? t('hideList') : t('showList', { n: ANNEX7.lakes.length })}</Text>
        </Pressable>
        {open === 'a7' && <Text style={[s.body, { fontSize: 14 }]}>{ANNEX7.lakes.join('\n')}</Text>}
      </View>
    </View>
  );
}
