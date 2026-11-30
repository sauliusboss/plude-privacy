import React from 'react';
import { Image, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { router } from 'expo-router';
import { PlusBadge, Screen, SectionTitle, s } from '../components/UI';
import { CloseIcon, Fish, Globe, HazardSign, Moon, Pin, Plus, Shield, Snowflake, Star } from '../components/Icons';
import { C } from '../lib/theme';
import { useApp, waterById } from '../lib/store';
import { ReportType } from '../lib/data';
import { fishName } from '../lib/format';
import { decimal, fmtDateTime, fmtKm, LANG_NAMES } from '../lib/i18n';
import { removeFile } from '../lib/media';
import { Lightbulb } from '../components/Icons';
import { showAdPrivacy } from '../components/AdBanner';
import { RECIPES, countFor } from '../lib/recipes';
import { getPushToken, PUSH_AVAILABLE, syncPush } from '../lib/push';

const RADII = [3, 10, 25, 50];
import { exportCsv } from '../lib/export';

export default function Waters() {
  const { t, langOrLt, saved, setPrefs, radiusKm, types, quiet, visible, nearWater, spots, catches, depths, dist, limits, plus, paid, showToast, deleteAllData, push } = useApp();
  const [armed, setArmed] = React.useState<string | null>(null);

  const typeRows: { id: ReportType; label: string; icon: React.ReactNode }[] = [
    { id: 'patrol', label: t('patrols'), icon: <Shield size={20} /> },
    { id: 'hazard', label: t('hazards'), icon: <HazardSign size={21} /> },
    { id: 'ice', label: t('ice'), icon: <Snowflake size={20} /> },
    { id: 'bite', label: t('bite'), icon: <Fish size={20} /> },
  ];

  return (
    <Screen nav>
      <View style={{ paddingHorizontal: 16, paddingVertical: 10, backgroundColor: C.surface, borderBottomWidth: 1, borderBottomColor: C.line, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <Text style={[s.h1, { flexShrink: 1 }]}>{t('mineTitle')}</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable onPress={() => router.push('/about')} style={{ height: 40, paddingHorizontal: 12, borderRadius: 20, borderWidth: 1, borderColor: C.line2, backgroundColor: C.bg, flexDirection: 'row', alignItems: 'center', gap: 6 }} accessibilityRole="button" accessibilityLabel={t('aboutTitle')}>
            <Text style={{ fontSize: 15, fontWeight: '800', color: C.patrol }}>i</Text>
            <Text style={{ fontSize: 14, fontWeight: '700', color: C.ink }}>{t('aboutBtn')}</Text>
          </Pressable>
          <Pressable onPress={() => router.push('/language')} style={{ height: 40, paddingHorizontal: 12, borderRadius: 20, borderWidth: 1, borderColor: C.line2, backgroundColor: C.bg, flexDirection: 'row', alignItems: 'center', gap: 6 }} accessibilityRole="button" accessibilityLabel={t('language')}>
            <Globe />
            <Text style={{ fontSize: 14, fontWeight: '700', color: C.ink }}>{LANG_NAMES[langOrLt]}</Text>
          </Pressable>
        </View>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>
        <Pressable onPress={() => router.push('/plus')} accessibilityRole="button" style={{ backgroundColor: C.surface, borderRadius: 14, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 2, borderColor: C.report }}>
          <Star size={22} color={C.report} filled />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 17, fontWeight: '700', color: C.ink }}>{t('plusTitle')}</Text>
            <Text style={s.small}>{paid ? t('plusPaid') : plus ? t('plusActiveTest') : `${t('plusOff')} · ${t('plusPrice')}`}</Text>
          </View>
          <Text style={{ fontSize: 22, color: C.muted }}>›</Text>
        </Pressable>

        <Pressable onPress={() => router.push('/recipes')} accessibilityRole="button" style={{ backgroundColor: C.surface, borderRadius: 14, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 2, borderColor: C.bite }}>
          <Fish size={24} color={C.bite} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 17, fontWeight: '700', color: C.ink }}>{t('recipes')}</Text>
            <Text style={s.small}>{t('recipesSub', { n: RECIPES.length })}</Text>
          </View>
          <Text style={{ fontSize: 22, color: C.muted }}>›</Text>
        </Pressable>

        <View style={{ backgroundColor: C.ink, borderRadius: 14, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Pin color="#FFFFFF" size={22} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 12, color: '#B9CCD6' }}>{t('showMeTitle')}</Text>
            <Text style={{ fontSize: 15, fontWeight: '700', color: '#FFFFFF' }}>{!visible ? t('visNoSub') : nearWater === true ? t('visAtWater') : t('visWaitWater')}</Text>
          </View>
          <Pressable
            onPress={() => {
              setPrefs({ visible: !visible });
              showToast(visible ? t('visOffToast') : t('visOnToast'));
            }}
            style={{ height: 44, paddingHorizontal: 16, borderRadius: 12, borderWidth: 1, borderColor: visible ? C.okFg : C.muted, backgroundColor: visible ? C.okBg : 'transparent', justifyContent: 'center' }}
            accessibilityRole="switch"
            accessibilityState={{ checked: !!visible }}
            accessibilityLabel={t('showMeTitle')}
          >
            <Text style={{ color: visible ? C.okFg : '#FFFFFF', fontSize: 14, fontWeight: '700' }}>{visible ? t('turnOff') : t('turnOn')}</Text>
          </Pressable>
        </View>

        <View style={{ gap: 6 }}>
          <SectionTitle>{t('savedWaters', { n: limits.saved })}</SectionTitle>
          <Text style={[s.small, { marginBottom: 8 }]}>{t('watchNote')}</Text>
          <View style={s.card}>
            {saved.map((id) => (
              <View key={id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 50, paddingLeft: 14, paddingRight: 4, borderBottomWidth: 1, borderBottomColor: C.soft }}>
                <Star size={18} color={C.report} filled />
                <Text onPress={() => router.push(`/water/${id}`)} style={{ flex: 1, fontSize: 16, fontWeight: '600', color: C.ink, paddingVertical: 12 }} accessibilityRole="link">
                  {waterById(id).name} ›
                </Text>
                <Pressable onPress={() => setPrefs({ saved: saved.filter((x) => x !== id) })} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }} accessibilityRole="button" accessibilityLabel={t('remove', { w: waterById(id).name })}>
                  <CloseIcon size={18} color={C.muted} />
                </Pressable>
              </View>
            ))}
            <Pressable onPress={() => router.push('/pick-water?next=save')} style={{ minHeight: 50, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 10 }} accessibilityRole="button">
              <Plus size={18} color="#0A6E8A" />
              <Text style={{ fontSize: 16, fontWeight: '700', color: '#0A6E8A' }}>{t('addWater')}</Text>
            </Pressable>
          </View>
        </View>

        <View style={{ gap: 6 }}>
          <SectionTitle>{t('mySpots')}</SectionTitle>
          <View style={s.card}>
            {spots.length === 0 && <Text style={[s.small, { padding: 14 }]}>{t('noSpots')}</Text>}
            {spots.map((sp) => (
              <View key={sp.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, paddingLeft: 14, paddingRight: 4, borderBottomWidth: 1, borderBottomColor: C.soft }}>
                {sp.photoUri ? <Image source={{ uri: sp.photoUri }} style={{ width: 40, height: 40, borderRadius: 8 }} /> : <Pin size={20} />}
                <View style={{ flex: 1, paddingVertical: 8 }}>
                  <Text style={{ fontSize: 16, fontWeight: '600', color: C.ink }}>{sp.name}</Text>
                  <Text style={s.small}>
                    {fmtKm(langOrLt, dist(sp))} km{sp.note ? ` · ${sp.note}` : ''}
                  </Text>
                </View>
                <Pressable
                  onPress={() => {
                    if (armed !== sp.id) return setArmed(sp.id);
                    removeFile(sp.photoUri);
                    setPrefs({ spots: spots.filter((x) => x.id !== sp.id) });
                    showToast(t('itemDeleted'));
                  }}
                  style={{ minWidth: 44, height: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 }}
                  accessibilityRole="button"
                  accessibilityLabel={t('deletePermit')}
                >
                  {armed === sp.id ? <Text style={{ color: C.hazard, fontWeight: '700' }}>{t('deletePermit')}</Text> : <CloseIcon size={18} color={C.muted} />}
                </Pressable>
              </View>
            ))}
            <Pressable onPress={() => (spots.length >= limits.spots ? showToast(t('maxSpots', { n: limits.spots })) : router.push('/spot-add'))} style={{ minHeight: 50, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 10 }} accessibilityRole="button">
              <Plus size={18} color="#0A6E8A" />
              <Text style={{ fontSize: 16, fontWeight: '700', color: '#0A6E8A' }}>{t('addSpot')}</Text>
            </Pressable>
          </View>
          <Text style={s.small}>{t('spotPrivate')}</Text>
        </View>

        <View style={{ gap: 6 }}>
          <SectionTitle>{t('catchLog')}</SectionTitle>
          <View style={s.card}>
            {catches.length === 0 && <Text style={[s.small, { padding: 14 }]}>{t('noCatches')}</Text>}
            {catches.slice(0, 20).map((c) => (
              <View key={c.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, paddingHorizontal: 14, borderBottomWidth: 1, borderBottomColor: C.soft }}>
                {c.photoUri ? <Image source={{ uri: c.photoUri }} style={{ width: 40, height: 40, borderRadius: 8 }} /> : <Fish size={20} />}
                <View style={{ flex: 1, paddingVertical: 8 }}>
                  <Text style={{ fontSize: 16, fontWeight: '600', color: C.ink }}>
                    {fishName(c.species, langOrLt)}
                    {c.lengthCm ? ` · ${c.lengthCm} cm` : ''}
                    {c.weightKg ? ` · ${c.weightKg} kg` : ''}
                  </Text>
                  <Text style={s.small}>
                    {c.waterId ? `${waterById(c.waterId).name} · ` : ''}{fmtDateTime(langOrLt, c.at)} · {c.kept ? t('kept') : t('released')}
                  </Text>
                  {c.kept && countFor(c.species) > 0 && (
                    <Text onPress={() => router.push(`/recipes?fish=${c.species}`)} style={{ fontSize: 14, fontWeight: '700', color: '#0A6E8A', paddingVertical: 4 }} accessibilityRole="link">
                      {t('recipesFor', { n: countFor(c.species) })} ›
                    </Text>
                  )}
                </View>
                <Pressable
                  onPress={() => {
                    if (armed !== c.id) return setArmed(c.id);
                    removeFile(c.photoUri);
                    setPrefs({ catches: catches.filter((x) => x.id !== c.id) });
                    showToast(t('itemDeleted'));
                  }}
                  style={{ minWidth: 44, height: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 }}
                  accessibilityRole="button"
                  accessibilityLabel={t('deleteItem')}
                >
                  {armed === c.id ? <Text style={{ color: C.hazard, fontWeight: '700' }}>{t('deleteItem')}</Text> : <CloseIcon size={18} color={C.muted} />}
                </Pressable>
              </View>
            ))}
            <Pressable onPress={() => router.push('/catch-add')} style={{ minHeight: 50, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 10 }} accessibilityRole="button">
              <Plus size={18} color="#0A6E8A" />
              <Text style={{ fontSize: 16, fontWeight: '700', color: '#0A6E8A' }}>{t('addCatch')}</Text>
            </Pressable>
          </View>
          <Pressable onPress={() => router.push('/analysis')} accessibilityRole="button" style={{ backgroundColor: C.biteBg, borderRadius: 14, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Fish size={22} color={C.bite} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: C.ink }}>{t('anOpen')}</Text>
              <Text style={s.small}>{t('anTitle')}</Text>
            </View>
            <PlusBadge />
            <Text style={{ fontSize: 22, color: C.muted }}>›</Text>
          </Pressable>
          <Pressable
            onPress={async () => {
              if (!plus) return router.push('/plus');
              const ok = await exportCsv(spots, catches, langOrLt).catch(() => false);
              showToast(ok ? t('exportDone') : t('exportEmpty'));
            }}
            accessibilityRole="button"
            style={{ minHeight: 48, borderRadius: 14, borderWidth: 1, borderColor: C.line2, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.surface }}
          >
            <Text style={{ flex: 1, fontSize: 15, fontWeight: '600', color: C.ink }}>{t('exportBtn')}</Text>
            <PlusBadge />
          </Pressable>
          <Text style={s.small}>{t('exportNote')}</Text>
        </View>

        <SectionTitle>{t('alertSettings')}</SectionTitle>
        {PUSH_AVAILABLE && (
          <View style={[s.card, { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingHorizontal: 14, paddingVertical: 10 }]}>
            <Shield size={20} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: C.ink }}>{t('pushTitle')}</Text>
              <Text style={s.small}>{t('pushNote')}</Text>
            </View>
            <Switch
              value={push === true}
              onValueChange={async (v) => {
                if (!v) {
                  setPrefs({ push: false });
                  syncPush(false, { lat: null, lng: null, radiusKm: 0, types: [], waters: [], quiet: true, lang: 'lt' });
                  return;
                }
                if (!(await getPushToken(true))) return showToast(t('pushDenied'));
                setPrefs({ push: true });
                showToast(t('pushEnabled'));
              }}
              accessibilityLabel={t('pushTitle')}
            />
          </View>
        )}
        <View style={{ gap: 6 }}>
          <SectionTitle>{t('alertIf')}</SectionTitle>
          <View style={[s.card, { flexDirection: 'row', padding: 6, gap: 6 }]}>
            {RADII.map((r) => {
              const on = radiusKm === r;
              const locked = r > limits.radiusKm;
              return (
                <Pressable key={r} onPress={() => (locked ? router.push('/plus') : setPrefs({ radiusKm: r }))} style={{ flex: 1, height: 44, borderRadius: 10, backgroundColor: on ? C.ink : 'transparent', alignItems: 'center', justifyContent: 'center' }} accessibilityRole="button" accessibilityState={{ selected: on }}>
                  <Text style={{ fontSize: 15, fontWeight: on ? '700' : '600', color: on ? '#FFFFFF' : locked ? C.muted : C.ink }}>
                    {r} km{locked ? ' +' : ''}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={{ gap: 6 }}>
          <SectionTitle>{t('alertAbout')}</SectionTitle>
          <View style={s.card}>
            {typeRows.map((row, i) => (
              <View key={row.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 50, paddingHorizontal: 14, borderTopWidth: i ? 1 : 0, borderTopColor: C.soft }}>
                {row.icon}
                <Text style={{ flex: 1, fontSize: 16, color: C.ink, fontWeight: row.id === 'patrol' ? '700' : '400' }}>{row.label}</Text>
                <Switch value={types[row.id]} onValueChange={(v) => setPrefs({ types: { ...types, [row.id]: v } })} accessibilityLabel={row.label} />
              </View>
            ))}
          </View>
        </View>

        <View style={[s.card, { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: 14 }]}>
          <Moon />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 16, color: C.ink }}>{t('quietHours')}</Text>
            <Text style={s.small}>{t('quietNote')}</Text>
          </View>
          <Switch value={quiet} onValueChange={(v) => setPrefs({ quiet: v })} accessibilityLabel={t('quietHours')} />
        </View>

        {depths.length > 0 && (
          <View style={{ gap: 6 }}>
            <SectionTitle>{t('depthPins').toUpperCase()}</SectionTitle>
            <View style={s.card}>
              {depths.map((d) => (
                <View key={d.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 50, paddingLeft: 14, paddingRight: 4, borderBottomWidth: 1, borderBottomColor: C.soft }}>
                  <Text style={{ flex: 1, fontSize: 16, color: C.ink }}>
                    {decimal(langOrLt, d.m)} m · {fmtKm(langOrLt, dist(d))} km · {fmtDateTime(langOrLt, d.at)}
                  </Text>
                  <Pressable
                    onPress={() => {
                      if (armed !== d.id) return setArmed(d.id);
                      setPrefs({ depths: depths.filter((x) => x.id !== d.id) });
                      showToast(t('itemDeleted'));
                    }}
                    style={{ minWidth: 44, height: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 }}
                    accessibilityRole="button"
                    accessibilityLabel={t('deleteItem')}
                  >
                    {armed === d.id ? <Text style={{ color: C.hazard, fontWeight: '700' }}>{t('deleteItem')}</Text> : <CloseIcon size={18} color={C.muted} />}
                  </Pressable>
                </View>
              ))}
            </View>
          </View>
        )}

        <Pressable onPress={() => router.push('/suggest')} style={[s.card, { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingHorizontal: 14 }]} accessibilityRole="button">
          <Lightbulb size={22} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: C.ink }}>{t('sugTitle')}</Text>
            <Text style={s.small}>{t('sugRow')}</Text>
          </View>
          <Text style={{ fontSize: 20, color: C.muted }}>›</Text>
        </Pressable>

        <SectionTitle>{t('aboutApp')}</SectionTitle>
        <View style={s.card}>
          <Pressable onPress={() => router.push('/legal')} style={{ minHeight: 50, paddingHorizontal: 14, justifyContent: 'center', borderBottomWidth: 1, borderBottomColor: C.soft }} accessibilityRole="button">
            <Text style={{ fontSize: 16, color: C.ink }}>
              {t('privacyTitle')} · {t('termsTitle')} ›
            </Text>
          </Pressable>
          <Pressable
            onPress={() => showAdPrivacy().then((ok) => !ok && showToast(t('adPrivacyNone')))}
            style={{ minHeight: 50, paddingHorizontal: 14, justifyContent: 'center', borderBottomWidth: 1, borderBottomColor: C.soft }}
            accessibilityRole="button"
          >
            <Text style={{ fontSize: 16, color: C.ink }}>{t('adPrivacy')} ›</Text>
          </Pressable>
          <Text style={[s.small, { padding: 14 }]}>{t('visStartHidden')}</Text>
        </View>
        <View style={[s.card, { padding: 14, gap: 10 }]}>
          {armed === 'all' && <Text style={[s.body, { color: C.hazardInk }]}>{t('deleteAllConfirm')}</Text>}
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            <Pressable
              onPress={() => {
                if (armed !== 'all') return setArmed('all');
                setArmed(null);
                deleteAllData();
                showToast(t('deleteAllDone'));
              }}
              style={{ minHeight: 44, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: C.hazard, justifyContent: 'center' }}
              accessibilityRole="button"
            >
              <Text style={{ fontSize: 15, fontWeight: '700', color: C.hazard }}>{armed === 'all' ? t('deleteAllYes') : t('deleteAllData')}</Text>
            </Pressable>
            {armed === 'all' && (
              <Pressable onPress={() => setArmed(null)} style={{ minHeight: 44, paddingHorizontal: 12, justifyContent: 'center' }} accessibilityRole="button">
                <Text style={{ fontSize: 15, fontWeight: '700', color: C.ink }}>{t('cancel')}</Text>
              </Pressable>
            )}
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}
