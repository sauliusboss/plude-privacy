import React from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Screen, Btn, Pill, TypeBadge, s } from '../components/UI';
import { CloseIcon, Moon, Shield } from '../components/Icons';
import { C } from '../lib/theme';
import { useApp } from '../lib/store';
import { expiresAt, Report } from '../lib/data';
import { fmtDateTime, fmtKm } from '../lib/i18n';
import { agoText, reportPlace, reportTitle, voteMessage } from '../lib/format';
import { SPECIES, speciesStatus, speciesFacts } from '../lib/rules';
import { getPushToken, PUSH_AVAILABLE } from '../lib/push';

export default function Alerts() {
  const app = useApp();
  const { t, reports, langOrLt, now, quiet, vote, showToast, dist, dismissed, dismiss, setPrefs, alertable, watched, push } = app;
  const near = reports.filter(alertable);
  // Every patrol gets its own card, nearest first. Patrols cannot be closed: they disappear 2 h after the last confirmation.
  const patrols = near.filter((r) => r.type === 'patrol').sort((a, b) => dist(a) - dist(b));
  const others = near.filter((r) => r.type !== 'patrol').sort((a, b) => b.createdAt - a.createdAt);
  const open = others.filter((r) => !dismissed.includes(r.id));
  const closedCount = others.length - open.length;

  const doVote = (r: Report, v: 'yes' | 'no') => {
    vote(r.id, v);
    showToast(voteMessage(r, v, t));
  };

  return (
    <Screen nav bg="#E6EEF2">
      <View style={{ paddingHorizontal: 16, paddingVertical: 12, backgroundColor: C.surface, borderBottomWidth: 1, borderBottomColor: C.line }}>
        <Text style={s.h1}>{t('alertsTitle')}</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}>
        {PUSH_AVAILABLE && push !== true && (
          <View style={{ backgroundColor: C.surface, borderRadius: 16, padding: 14, gap: 10, borderWidth: 2, borderColor: C.patrol }}>
            <Text style={[s.body, { fontWeight: '600' }]}>{t('pushAsk')}</Text>
            <Btn
              label={t('pushOn')}
              onPress={async () => {
                if (!(await getPushToken(true))) return showToast(t('pushDenied'));
                setPrefs({ push: true });
                showToast(t('pushEnabled'));
              }}
            />
          </View>
        )}
        {patrols.map((p) => {
          const left = Math.max(1, Math.round((expiresAt(p) - now) / 60000));
          return (
            <View key={p.id} style={{ backgroundColor: C.surface, borderRadius: 16, overflow: 'hidden' }}>
              <View style={{ backgroundColor: C.patrol, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center' }}>
                  <Shield size={26} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: '700' }}>
                    {t('patrol')} · {t('kmFromYou', { d: fmtKm(langOrLt, dist(p)) })}
                  </Text>
                  <Text style={{ color: C.patrolSoft, fontSize: 14 }}>
                    {reportPlace(p, app)}
                    {watched(p) ? ` · ★ ${t('myWater')}` : ''}
                  </Text>
                </View>
              </View>
              <View style={{ padding: 14, gap: 10 }}>
                <Text style={[s.body, { fontWeight: '600' }]}>
                  {t('reportedWhen', { d: fmtDateTime(langOrLt, p.createdAt) })} · {agoText(now - p.createdAt, app)}
                </Text>
                <Text style={s.small}>
                  {t('confirmed', { n: p.yes })} · {t('rejected', { n: p.no })} · {t('expiresIn', { m: left })}
                </Text>
                <Btn label={t('showOnMap')} onPress={() => router.push(`/card/${p.id}`)} />
                {!p.myVote && (
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <Btn kind="secondary" label={t('stillThere')} onPress={() => doVote(p, 'yes')} style={{ flex: 1, height: 48 }} />
                    <Btn kind="secondary" label={t('gone')} onPress={() => doVote(p, 'no')} style={{ flex: 1, height: 48 }} />
                  </View>
                )}
              </View>
            </View>
          );
        })}
        {open.map((r) => {
          const sp = r.type === 'bite' ? SPECIES.find((x) => x.id === r.detail) : undefined;
          const st = sp ? speciesStatus(sp, langOrLt, new Date()) : null;
          const photos = [r.fishUri, r.baitUri].filter(Boolean) as string[];
          return (
            <Pressable key={r.id} onPress={() => router.push(`/card/${r.id}`)} accessibilityRole="button" style={{ backgroundColor: C.surface, borderRadius: 16, padding: 14, gap: 10 }}>
              <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
                <TypeBadge type={r.type} size={40} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ fontSize: 15, fontWeight: '700', color: C.ink }}>{reportTitle(r, app)}</Text>
                  <Text style={s.small}>
                    {reportPlace(r, app)} · {fmtKm(langOrLt, dist(r))} km{watched(r) ? ` · ★ ${t('myWater')}` : ''}
                  </Text>
                  <Text style={[s.small, { color: C.ink }]}>
                    {fmtDateTime(langOrLt, r.createdAt)} · {agoText(now - r.createdAt, app)}
                  </Text>
                </View>
                <Pressable
                  onPress={() => dismiss(r.id)}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={t('closeAlert')}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 4, height: 36, paddingHorizontal: 10, borderRadius: 18, backgroundColor: C.soft }}
                >
                  <CloseIcon size={14} />
                  <Text style={{ fontSize: 13, fontWeight: '700', color: C.ink }}>{t('closeAlert')}</Text>
                </Pressable>
              </View>
              {photos.length > 0 && (
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {photos.map((u) => (
                    <Image key={u} source={{ uri: u }} style={{ width: 96, height: 72, borderRadius: 10, backgroundColor: C.soft }} accessibilityLabel={t('baitTitle')} />
                  ))}
                </View>
              )}
              {sp && st && <Pill tone={st.kind === 'allowed' ? 'ok' : st.kind === 'ending' ? 'warn' : 'bad'} text={`${sp.name[langOrLt]}: ${st.label} · ${speciesFacts(sp, langOrLt)}`} />}
            </Pressable>
          );
        })}
        {patrols.length === 0 && open.length === 0 && <Text style={[s.body, { textAlign: 'center', paddingVertical: 24 }]}>{t('nothingNearby')}</Text>}
        {closedCount > 0 && (
          <Text onPress={() => setPrefs({ dismissed: [] })} style={{ alignSelf: 'center', paddingVertical: 10, fontSize: 14, color: '#0A6E8A', textDecorationLine: 'underline' }} accessibilityRole="button">
            {t('showClosed', { n: closedCount })}
          </Text>
        )}
        <Text style={[s.small, { textAlign: 'center', marginTop: 4 }]}>{push === true ? t('alertsNoteOn') : t('alertsNote')}</Text>
      </ScrollView>
      {quiet && push === true && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: C.surface, borderTopWidth: 1, borderTopColor: C.line }}>
          <Moon size={18} />
          <Text style={s.small}>
            {t('quietHours')}: {t('quietNote')}
          </Text>
        </View>
      )}
    </Screen>
  );
}
