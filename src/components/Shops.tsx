import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Basket } from './Icons';
import { C } from '../lib/theme';
import { useApp } from '../lib/store';
import { fmtKm } from '../lib/i18n';
import { Shop } from '../lib/data';
import { Pos } from '../lib/geo';
import { distanceKm } from '../lib/geo';

export function nearestShops(shops: Shop[], from: Pos, n = 2): Shop[] {
  return [...shops].sort((a, b) => distanceKm(from, a) - distanceKm(from, b)).slice(0, n);
}

// One partner shop line; opens the shop page with the e-shop link.
export function ShopRow({ shop, from, last }: { shop: Shop; from: Pos; last?: boolean }) {
  const { t, langOrLt } = useApp();
  return (
    <Pressable
      onPress={() => router.push(`/shop/${shop.id}`)}
      accessibilityRole="button"
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 10, minHeight: 56, borderBottomWidth: last ? 0 : 1, borderBottomColor: C.soft }}
    >
      <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#FFF1DC', alignItems: 'center', justifyContent: 'center' }}>
        <Basket />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 15, fontWeight: '700', color: C.ink }}>{shop.name}</Text>
        <Text style={{ fontSize: 13, color: C.muted }}>
          {shop.offer[langOrLt]} · {fmtKm(langOrLt, distanceKm(from, shop))} km · {t('exampleShop')}
        </Text>
      </View>
      <Text style={{ fontSize: 22, color: C.muted }}>›</Text>
    </Pressable>
  );
}
