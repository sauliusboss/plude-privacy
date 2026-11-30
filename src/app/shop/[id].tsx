import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Screen, Btn, Pill, s } from '../../components/UI';
import { Basket, BackIcon, External } from '../../components/Icons';
import { C } from '../../lib/theme';
import { useApp } from '../../lib/store';
import { fmtKm } from '../../lib/i18n';
import { distanceKm } from '../../lib/geo';

// Partner shop page: the gateway to the shop's e-shop (commission per sale). Test version: example shops only.
export default function ShopPage() {
  const { t, langOrLt, shops, pos, showToast } = useApp();
  const { id } = useLocalSearchParams<{ id: string }>();
  const shop = shops.find((x) => x.id === id);
  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, padding: 8, backgroundColor: C.surface, borderBottomWidth: 1, borderBottomColor: C.line }}>
        <Pressable onPress={() => router.back()} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }} accessibilityRole="button" accessibilityLabel={t('back')}>
          <BackIcon />
        </Pressable>
        <Text style={[s.h1, { flex: 1 }]} numberOfLines={1}>{t('shops')}</Text>
      </View>
      {shop && (
        <View style={{ padding: 16, gap: 14 }}>
          <View style={{ backgroundColor: C.surface, borderRadius: 16, padding: 16, gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: '#FFF1DC', alignItems: 'center', justifyContent: 'center' }}>
                <Basket />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 19, fontWeight: '700', color: C.ink }}>{shop.name}</Text>
                <Text style={s.small}>
                  {shop.town ? `${shop.town} · ` : ''}
                  {fmtKm(langOrLt, distanceKm(pos, shop))} km
                </Text>
              </View>
            </View>
            <Text style={s.body}>{shop.offer[langOrLt]}</Text>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              <Pill tone="warn" text={t('exampleShop')} />
            </View>
          </View>
          <Btn big kind="report" label={t('openEshop')} icon={<External color={C.reportInk} />} onPress={() => showToast(t('eshopSoon'))} />
          <Text style={s.small}>{t('eshopTest')}</Text>
        </View>
      )}
    </Screen>
  );
}
