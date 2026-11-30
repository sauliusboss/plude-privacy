// Web preview only: a simple drawn map of Lithuania with the same pins. The phone app uses the real map.
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Report, WATERS } from '../lib/data';
import { C } from '../lib/theme';
import { TypeBadge } from './UI';
import { AnglerDot, DepthDot, MeDot, ShopDot, SpotDot } from './MapDots';
import type { RealMapProps } from './RealMap';

const B = { w: 20.9, e: 26.9, s: 53.9, n: 56.45 };
const xy = (lat: number, lng: number) => ({ left: `${((lng - B.w) / (B.e - B.w)) * 100}%` as const, top: `${((B.n - lat) / (B.n - B.s)) * 100}%` as const });

export function RealMap({ reports, center, onPin, anglers, onAngler, me, onMe, shops, onShop, spots, onSpot, depths, lang = 'lt' }: RealMapProps) {
  const ordered = [...reports].sort((a, b) => (a.type === 'patrol' ? 1 : 0) - (b.type === 'patrol' ? 1 : 0));
  return (
    <View style={{ flex: 1, backgroundColor: C.land }}>
      <View style={{ position: 'absolute', left: '4%', right: '4%', top: '22%', bottom: '18%' }}>
        {WATERS.filter((w) => (w.size ?? 0) >= 1000 && !['river', 'stream', 'canal'].includes(w.kind)).map((w) => (
          <View key={w.id} style={[st.water, xy(w.lat, w.lng)]}>
            <View style={st.blob} />
            <Text style={st.label}>{w.name}</Text>
          </View>
        ))}
        {ordered.map((r: Report) => (
          <Pressable key={r.id} onPress={() => onPin?.(r)} style={[st.pin, xy(r.lat, r.lng)]}>
            <View style={{ borderRadius: 30, borderWidth: 3, borderColor: r.type === 'hazard' ? C.hazard : '#FFFFFF', backgroundColor: '#FFFFFF' }}>
              <TypeBadge type={r.type} size={r.type === 'patrol' ? 34 : 28} />
            </View>
          </Pressable>
        ))}
        {depths?.map((d) => (
          <View key={d.id} style={[st.dot, xy(d.lat, d.lng)]}>
            <DepthDot m={d.m} lang={lang} example={d.example} />
          </View>
        ))}
        {shops?.map((sh) => (
          <Pressable key={sh.id} onPress={() => onShop?.(sh)} style={[st.dot, xy(sh.lat, sh.lng)]}>
            <ShopDot />
          </Pressable>
        ))}
        {spots?.map((sp) => (
          <Pressable key={sp.id} onPress={() => onSpot?.(sp)} style={[st.dot, xy(sp.lat, sp.lng)]}>
            <SpotDot />
          </Pressable>
        ))}
        {anglers?.map((a) => (
          <Pressable key={a.id} onPress={() => onAngler?.(a)} style={[st.dot, xy(a.lat, a.lng)]}>
            <AnglerDot />
          </Pressable>
        ))}
        {me ? (
          <Pressable onPress={onMe} style={[st.dot, xy(me.pos.lat, me.pos.lng)]} accessibilityRole="button">
            <MeDot visible={me.visible} waiting={me.waiting} />
          </Pressable>
        ) : (
          <View style={[st.me, xy(center.lat, center.lng)]} />
        )}
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  water: { position: 'absolute', alignItems: 'center', transform: [{ translateX: -24 }, { translateY: -10 }] },
  blob: { width: 48, height: 22, borderRadius: 12, backgroundColor: C.water },
  label: { fontSize: 10, color: C.waterLabel, marginTop: 1 },
  pin: { position: 'absolute', transform: [{ translateX: -20 }, { translateY: -20 }] },
  dot: { position: 'absolute', transform: [{ translateX: -25 }, { translateY: -25 }] },
  me: { position: 'absolute', width: 18, height: 18, borderRadius: 9, backgroundColor: C.me, borderWidth: 3, borderColor: '#FFFFFF', transform: [{ translateX: -9 }, { translateY: -9 }] },
});
