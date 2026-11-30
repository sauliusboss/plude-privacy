import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Screen, Btn, s } from '../components/UI';
import { BackIcon, Check, Layers } from '../components/Icons';
import { C } from '../lib/theme';
import { useApp } from '../lib/store';
import { Key } from '../lib/i18n';
import { PLUS_FEATURES } from '../lib/plus-features';
import { buyPlus, manageSubscription, Offer, onPurchase, plusOffer, subscriptionActive } from '../lib/billing';
import { DEMO } from '../lib/config';

// Plūdė+ subscription screen: 30 € a year through Google Play, 14-day free trial. Free for everyone until 1 March 2027.
export default function Plus() {
  const { t, showToast, plus, paid, freeNow, testFree, setPrefs } = useApp();
  const [offer, setOffer] = useState<Offer | null | 'loading'>('loading');
  useEffect(() => {
    let alive = true;
    if (!paid) plusOffer().then((o) => alive && setOffer(o));
    const off = onPurchase(() => {
      setPrefs({ sub: true });
      showToast(t('plusThanks'));
    });
    return () => {
      alive = false;
      off();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paid]);
  const buy = async () => {
    if (!offer || offer === 'loading') return showToast(t('plusNoPay'));
    if (!(await buyPlus(offer))) showToast(t('plusNoPay'));
  };
  const restore = async () => {
    const v = await subscriptionActive();
    if (v === null) return showToast(t('plusNoPay'));
    setPrefs({ sub: v });
    showToast(v ? t('plusRestored') : t('plusNoSub'));
  };
  const now: Key[] = PLUS_FEATURES;
  const soon: Key[] = ['plusB6'];
  const Item = ({ k, muted }: { k: Key; muted?: boolean }) => (
    <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
      <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: muted ? C.soft : C.biteBg, alignItems: 'center', justifyContent: 'center', marginTop: 1 }}>
        <Check color={muted ? C.muted : C.bite} size={14} />
      </View>
      <Text style={[s.body, { flex: 1 }, muted ? { color: C.muted } : null]}>{t(k)}</Text>
    </View>
  );
  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, padding: 8, backgroundColor: C.surface, borderBottomWidth: 1, borderBottomColor: C.line }}>
        <Pressable onPress={() => router.back()} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }} accessibilityRole="button" accessibilityLabel={t('back')}>
          <BackIcon />
        </Pressable>
        <Text style={[s.h1, { flex: 1 }]}>{t('plusTitle')}</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        <View style={{ backgroundColor: C.ink, borderRadius: 16, padding: 16, gap: 6 }}>
          <Text style={{ fontSize: 13, color: '#B9CCD6' }}>{t('plusStatus')}</Text>
          <Text style={{ fontSize: 20, fontWeight: '700', color: '#FFFFFF' }}>{paid ? t('plusPaid') : plus ? t('plusActiveTest') : t('plusOff')}</Text>
          {!paid && <Text style={{ fontSize: 22, fontWeight: '700', color: '#FFD08A' }}>{t('plusPrice')}</Text>}
          {!paid && freeNow && <Text style={{ fontSize: 14, lineHeight: 20, color: '#DCE7EC' }}>{t('plusFreeAds')}</Text>}
          {!paid && !freeNow && <Text style={{ fontSize: 14, lineHeight: 20, color: '#DCE7EC' }}>{t('plusEndedNote')}</Text>}
        </View>

        {!paid && (
          <Pressable
            onPress={buy}
            disabled={offer === 'loading'}
            accessibilityRole="button"
            style={{ backgroundColor: '#F28C28', borderRadius: 16, paddingVertical: 14, paddingHorizontal: 16, alignItems: 'center', gap: 2, opacity: offer === 'loading' ? 0.6 : 1 }}
          >
            <Text style={{ fontSize: 18, fontWeight: '800', color: '#FFFFFF' }}>
              {offer === 'loading' ? t('plusLoading') : offer && offer.trialDays > 0 ? t('plusBuyTrial', { d: offer.trialDays }) : t('plusBuy', { p: offer ? offer.price : t('plusPrice') })}
            </Text>
            {offer && offer !== 'loading' && offer.trialDays > 0 && <Text style={{ fontSize: 14, color: '#FFF3E4' }}>{t('plusBuyThen', { p: offer.price })}</Text>}
          </Pressable>
        )}

        <View style={{ backgroundColor: C.surface, borderRadius: 16, padding: 16, gap: 10 }}>
          <Text style={s.section}>{t('plusAll')}</Text>
          {now.map((k) => (
            <Item key={k} k={k} />
          ))}
        </View>

        <View style={{ backgroundColor: C.surface, borderRadius: 16, padding: 16, gap: 10 }}>
          <Text style={s.section}>{t('plusSoon')}</Text>
          {soon.map((k) => (
            <Item key={k} k={k} muted />
          ))}
        </View>

        <View style={{ backgroundColor: C.surface, borderRadius: 16, padding: 16, gap: 6 }}>
          <Text style={s.section}>{t('plusFree')}</Text>
          <Text style={s.body}>{t('plusF0')}</Text>
        </View>

        <Btn kind="secondary" label={t('plusLayers')} icon={<Layers size={18} />} onPress={() => router.push('/layers')} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Btn kind="secondary" label={t('plusManage')} onPress={manageSubscription} style={{ flex: 1, height: 48 }} />
          <Btn kind="secondary" label={t('plusRestore')} onPress={restore} style={{ flex: 1, height: 48 }} />
        </View>
        <Text style={s.small}>{t('plusRenew')}</Text>
        <Pressable onPress={() => router.push('/suggest')} style={{ minHeight: 44, justifyContent: 'center' }} accessibilityRole="link">
          <Text style={{ fontSize: 15, fontWeight: '600', color: '#0A6E8A', textDecorationLine: 'underline' }}>{t('sugPlusLink')}</Text>
        </Pressable>

        {DEMO && (
        <View style={{ backgroundColor: C.warnBg, borderRadius: 14, padding: 14, gap: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Text style={{ flex: 1, fontSize: 15, fontWeight: '700', color: C.warnFg }}>{t('testFreeSwitch')}</Text>
            <Switch value={testFree} onValueChange={(v) => setPrefs({ testFree: v })} accessibilityLabel={t('testFreeSwitch')} />
          </View>
          <Text style={[s.small, { color: C.warnFg }]}>{t('testFreeNote')}</Text>
        </View>
        )}
      </ScrollView>
    </Screen>
  );
}
