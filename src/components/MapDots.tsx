// Small map icons shared by the phone map and the web preview.
import React from 'react';
import { Text, View } from 'react-native';
import { C } from '../lib/theme';
import { Lang, decimal } from '../lib/i18n';
import { Basket, FloatLogo, Pin } from './Icons';

// Another angler who chose to be visible.
export function AnglerDot() {
  return (
    <View style={{ padding: 6 }}>
      <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: '#FFFFFF', borderWidth: 2.5, borderColor: C.bite, alignItems: 'center', justifyContent: 'center' }}>
        <FloatLogo size={18} />
      </View>
    </View>
  );
}

// A depth marked by an angler, e.g. "4,5 m".
export function DepthDot({ m, lang, example }: { m: number; lang: Lang; example?: boolean }) {
  const txt = `${decimal(lang, m)} m`;
  return (
    <View style={{ padding: 4 }}>
      <View style={{ paddingHorizontal: 6, height: 22, borderRadius: 11, backgroundColor: '#FFFFFF', borderWidth: 1.5, borderColor: '#2B6CB0', borderStyle: example ? 'dashed' : 'solid', justifyContent: 'center' }}>
        <Text style={{ fontSize: 12, fontWeight: '700', color: '#1F4E80' }}>{txt}</Text>
      </View>
    </View>
  );
}

// A partner shop (test version: example shops).
export function ShopDot() {
  return (
    <View style={{ padding: 6 }}>
      <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: '#FFF1DC', borderWidth: 2.5, borderColor: C.report, alignItems: 'center', justifyContent: 'center' }}>
        <Basket />
      </View>
    </View>
  );
}

// One of your private spots.
export function SpotDot() {
  return (
    <View style={{ padding: 6 }}>
      <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center' }}>
        <Pin size={16} color="#FFFFFF" />
      </View>
    </View>
  );
}

// You. Green ring = others see you; orange dashed = visible but not at the water yet; grey dashed = hidden.
export function MeDot({ visible, waiting }: { visible: boolean; waiting?: boolean }) {
  return (
    <View style={{ padding: 8 }}>
      <View
        style={{
          width: 34,
          height: 34,
          borderRadius: 17,
          borderWidth: 3,
          borderStyle: visible && !waiting ? 'solid' : 'dashed',
          borderColor: visible ? (waiting ? C.report : C.bite) : C.muted,
          backgroundColor: '#FFFFFF',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: C.me, borderWidth: 2, borderColor: '#FFFFFF' }} />
      </View>
    </View>
  );
}
