import React, { useState } from 'react';
import { Image, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Screen, Btn, Pill, TypeBadge, s } from '../../components/UI';
import { RealMap } from '../../components/RealMap';
import { CloseIcon } from '../../components/Icons';
import { SHOW_SHOPS } from '../../lib/config';
import { ShopRow, nearestShops } from '../../components/Shops';
import { C } from '../../lib/theme';
import { useApp } from '../../lib/store';
import { expiresAt } from '../../lib/data';
import { anglerCount, fmtDateTime, fmtKm } from '../../lib/i18n';
import { agoText, reportPlace, reportTitle, voteMessage } from '../../lib/format';
import { SPECIES, speciesFacts, speciesStatus } from '../../lib/rules';

export default function ReportCard() {
  const app = useApp();
  const { t, reports, langOrLt, now, vote, showToast } = app;
  const { height } = useWindowDimensions();
  const { id } = useLocalSearchParams<{ id: string }>();
  const r = reports.find((x) => x.id === id);
  const [flagOpen, setFlagOpen] = useState(false);

  if (!r)
    return (
      <Screen>
        <View style={{ padding: 20, gap: 16 }}>
          <Text style={s.body}>{t('nothingNearby')}</Text>
          <Btn label={t('back')} onPress={() => router.back()} />
        </View>
      </Screen>
    );

  const leftH = Math.max(0, Math.ceil((expiresAt(r) - now) / 3600000));
  const sp = r.type === 'bite' ? SPECIES.find((x) => x.id === r.detail) : undefined;
  const st = sp ? speciesStatus(sp, langOrLt, new Date()) : null;
  const iceRelated = r.type === 'ice' || (r.type === 'hazard' && r.detail !== 'closedAccess');
  const canVote = !r.mine && !r.myVote;

  const Tile = ({ label, value, tone }: { label: string; value: string; tone?: 'ok' }) => (
    <View style={{ flexBasis: '47%', flexGrow: 1, backgroundColor: tone ? C.biteBg : C.bg, borderRadius: 12, padding: 12, gap: 2 }}>
      <Text style={{ fontSize: 12, color: tone ? C.okFg : C.muted }}>{label}</Text>
      <Text style={{ fontSize: 16, fontWeight: '700', color: C.ink }}>{value}</Text>
    </View>
  );

  const doVote = (v: 'yes' | 'no') => {
    vote(r.id, v);
    showToast(voteMessage(r, v, t));
  };

  const mapH = height * 0.3;
  return (
    <Screen bg={C.surface}>
      <View style={{ height: mapH, overflow: 'hidden' }}>
        <RealMap reports={[r]} center={r} hasGps={app.hasGps} zoom={12} />
        <Pressable onPress={() => router.back()} style={{ position: 'absolute', top: 12, left: 12, width: 44, height: 44, borderRadius: 22, backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center' }} accessibilityRole="button" accessibilityLabel={t('close')}>
          <CloseIcon />
        </Pressable>
      </View>
      <ScrollView style={{ marginTop: -20, backgroundColor: C.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20 }} contentContainerStyle={{ padding: 20, gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <TypeBadge type={r.type} size={56} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 22, fontWeight: '700', color: C.ink }}>{reportTitle(r, app)}</Text>
            <Text style={[s.small, { fontSize: 15 }]} onPress={() => router.push(`/water/${r.waterId}`)} accessibilityRole="link">
              {reportPlace(r, app)} · {fmtKm(langOrLt, app.dist(r))} km ›
            </Text>
          </View>
        </View>

        {sp && st && (
          <View style={{ gap: 4 }}>
            <Pill tone={st.kind === 'allowed' ? 'ok' : st.kind === 'ending' ? 'warn' : 'bad'} text={`${sp.name[langOrLt]}: ${st.label}`} />
            <Text style={s.small}>{speciesFacts(sp, langOrLt)}</Text>
          </View>
        )}

        {[
          { uri: r.fishUri, label: t('fishPhoto') },
          { uri: r.baitUri, label: t('baitTitle') },
          { uri: r.sonarUri, label: t('sonarPhoto') },
        ]
          .filter((x) => x.uri)
          .map((x) => (
            <View key={x.label} style={{ gap: 6 }}>
              <Text style={{ fontSize: 13, fontWeight: '700', color: C.muted }}>{x.label}</Text>
              <Image source={{ uri: x.uri }} style={{ width: '100%', aspectRatio: 4 / 3, borderRadius: 14, backgroundColor: C.soft }} resizeMode="cover" accessibilityLabel={x.label} />
            </View>
          ))}

        {SHOW_SHOPS && r.type === 'bite' && (
          <View style={{ gap: 6 }}>
            <Text style={{ fontSize: 13, fontWeight: '700', color: C.muted }}>{t('whereToBuy')}</Text>
            <View style={{ backgroundColor: C.surface, borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: C.line }}>
              {nearestShops(app.shops, r, 2).map((sh, i, arr) => (
                <ShopRow key={sh.id} shop={sh} from={r} last={i === arr.length - 1} />
              ))}
            </View>
          </View>
        )}

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Tile label={t('reportedAt')} value={`${fmtDateTime(langOrLt, r.createdAt)}\n${agoText(now - r.createdAt, app)}`} />
          <Tile label={t('validFor')} value={t('hours', { h: leftH })} />
          <Tile label={t('confirmedBy')} value={anglerCount(langOrLt, r.yes)} tone={iceRelated ? undefined : 'ok'} />
          <Tile label={t('reportedBy')} value={r.mine ? t('you') : r.trusted ? t('trusted') : t('newAngler')} />
        </View>

        {iceRelated && (
          <View style={{ backgroundColor: C.warnBg, borderRadius: 12, padding: 12 }} accessibilityRole="alert">
            <Text style={{ fontSize: 14, lineHeight: 20, color: '#5C3A00' }}>
              <Text style={{ fontWeight: '700' }}>{t('iceWarnTitle')} </Text>
              {t('iceWarn')}
            </Text>
          </View>
        )}

        {canVote ? (
          <>
            <Text style={{ fontSize: 15, fontWeight: '700', color: C.ink }}>{t('stillTrue')}</Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Btn kind={iceRelated ? 'secondary' : 'ok'} label={t('yesTrue')} onPress={() => doVote('yes')} style={{ flex: 1, height: 56 }} />
              <Btn kind="secondary" label={t('notActual')} onPress={() => doVote('no')} style={{ flex: 1, height: 56 }} />
            </View>
          </>
        ) : (
          r.myVote && <Text style={s.small}>✓ {t(r.myVote === 'yes' ? 'stillThere' : 'gone')}</Text>
        )}
        {!r.mine && !flagOpen && (
          <Pressable onPress={() => setFlagOpen(true)} style={{ alignSelf: 'center', minHeight: 44, justifyContent: 'center' }} accessibilityRole="button">
            <Text style={{ fontSize: 14, color: C.muted, textDecorationLine: 'underline' }}>{t('flagBtn')}</Text>
          </Pressable>
        )}
        {flagOpen && (
          <View style={{ backgroundColor: C.bg, borderRadius: 12, padding: 12, gap: 8 }}>
            <Text style={{ fontSize: 15, fontWeight: '700', color: C.ink }}>{t('flagTitle')}</Text>
            {(
              [
                ['false', 'flagFalse'],
                ['personal', 'flagPersonal'],
                ['offensive', 'flagOffensive'],
                ['other', 'flagOther'],
              ] as const
            ).map(([reason, k]) => (
              <Btn
                key={reason}
                kind="secondary"
                label={t(k)}
                onPress={() => {
                  app.flag(r.id, reason);
                  showToast(t('flagDone'));
                  router.back();
                }}
                style={{ height: 48 }}
              />
            ))}
            <Pressable onPress={() => setFlagOpen(false)} style={{ alignSelf: 'center', minHeight: 44, justifyContent: 'center' }} accessibilityRole="button">
              <Text style={{ fontSize: 14, fontWeight: '700', color: C.ink }}>{t('cancel')}</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}
