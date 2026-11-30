import React from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { C } from '../lib/theme';
import { useApp } from '../lib/store';
import { fmtKm, Key } from '../lib/i18n';
import { findWater, isRiver, searchWaters, Water, waterDistKm, watersNear } from '../lib/waters';

// One water body in a list: name, kind, municipality, size and how far it is.
export function waterInfo(w: Water, t: (k: Key, v?: Record<string, string | number>) => string) {
  const size = w.size ? (isRiver(w.kind) ? t('lengthKm', { n: Math.round(w.size) }) : t('areaHa', { n: w.size >= 10 ? Math.round(w.size) : w.size })) : '';
  return [t(w.kind as Key), w.muni, size].filter(Boolean).join(' · ');
}

export function WaterRow({ w, first, onPress, right }: { w: Water; first?: boolean; onPress: () => void; right?: React.ReactNode }) {
  const { t, langOrLt, pos } = useApp();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={{ minHeight: 58, paddingHorizontal: 14, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 10, borderTopWidth: first ? 0 : 1, borderTopColor: C.soft }}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ fontSize: 16, fontWeight: '600', color: C.ink }} numberOfLines={1}>
          {w.name}
        </Text>
        <Text style={{ fontSize: 13, color: C.muted }} numberOfLines={1}>
          {waterInfo(w, t)}
        </Text>
      </View>
      {right ?? <Text style={{ fontSize: 13, color: C.muted }}>{fmtKm(langOrLt, waterDistKm(w, pos))} km</Text>}
    </Pressable>
  );
}

// Inline chooser: the chosen water body, a search field and up to 5 matches (or the closest ones).
export function WaterPicker({ value, onChange, allowNone, noneLabel }: { value?: string; onChange: (id: string | undefined) => void; allowNone?: boolean; noneLabel?: string }) {
  const { t, pos, hasGps } = useApp();
  const [q, setQ] = React.useState('');
  const [open, setOpen] = React.useState(!value);
  const chosen = value ? findWater(value) : undefined;
  const list = q.trim() ? searchWaters(q, 5) : hasGps ? watersNear(pos, 4) : [];
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {allowNone && (
          <Pressable onPress={() => onChange(undefined)} accessibilityRole="button" accessibilityState={{ selected: !value }} style={chip(!value)}>
            <Text style={{ fontSize: 15, fontWeight: !value ? '700' : '600', color: C.ink }}>{noneLabel}</Text>
          </Pressable>
        )}
        {chosen && (
          <Pressable onPress={() => setOpen(true)} accessibilityRole="button" accessibilityState={{ selected: true }} style={chip(true)}>
            <Text style={{ fontSize: 15, fontWeight: '700', color: C.ink }}>
              {chosen.name} · {t(chosen.kind as Key)}
            </Text>
          </Pressable>
        )}
        {!open && (
          <Pressable onPress={() => setOpen(true)} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 6 }}>
            <Text style={{ fontSize: 15, fontWeight: '700', color: '#0A6E8A' }}>{t('changeWater')}</Text>
          </Pressable>
        )}
      </View>
      {open && (
        <>
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder={t('waterSearch')}
            placeholderTextColor="#8FA5AF"
            style={{ height: 48, borderRadius: 12, borderWidth: 1, borderColor: C.line2, backgroundColor: C.surface, paddingHorizontal: 12, fontSize: 16, color: C.ink }}
            accessibilityLabel={t('waterSearch')}
          />
          {(list.length > 0 || q.trim() !== '') && (
            <View style={{ backgroundColor: C.surface, borderRadius: 12, borderWidth: 1, borderColor: C.line }}>
              {list.map((w, i) => (
                <WaterRow
                  key={w.id}
                  w={w}
                  first={i === 0}
                  onPress={() => {
                    onChange(w.id);
                    setQ('');
                    setOpen(false);
                  }}
                />
              ))}
              {q.trim() !== '' && list.length === 0 && <Text style={{ fontSize: 14, color: C.muted, padding: 12 }}>{t('noWaterFound')}</Text>}
            </View>
          )}
        </>
      )}
    </View>
  );
}

const chip = (on: boolean) => ({ minHeight: 44, paddingHorizontal: 14, borderRadius: 12, borderWidth: on ? 2 : 1, borderColor: on ? C.ink : C.line2, backgroundColor: on ? C.navActive : C.surface, justifyContent: 'center' as const });
