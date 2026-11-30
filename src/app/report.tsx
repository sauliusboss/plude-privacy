import React, { useMemo, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Screen, Btn, s } from '../components/UI';
import { BackIcon, Check, Fish, HazardSign, Search, Shield, Snowflake } from '../components/Icons';
import { RealMap } from '../components/RealMap';
import { GpsNotice, useReportPlace } from '../components/PlaceStep';
import { C } from '../lib/theme';
import { useApp } from '../lib/store';
import { BITE_SPECIES, HAZARD_KINDS, ICE_BANDS, LIFETIME_H, nearestWaterTo, ReportType } from '../lib/data';
import { choosePhoto, PickResult, takePhoto } from '../lib/media';
import { fishName, iceBandLabel } from '../lib/format';
import { Key } from '../lib/i18n';

type Kind = Exclude<ReportType, 'patrol'>;

export default function ReportFlow() {
  const app = useApp();
  const { t, langOrLt, addReport, showToast, pos: me, hasGps } = app;
  const [type, setType] = useState<Kind | null>(null);
  const [detail, setDetail] = useState<string | null>(null);
  const [fish, setFish] = useState<string | null>(null);
  const [bait, setBait] = useState<string | null>(null);
  const [sonar, setSonar] = useState<string | null>(null);
  const [photosDone, setPhotosDone] = useState(false);
  const [q, setQ] = useState('');
  const sent = useRef(false);
  const place = useReportPlace();

  // Reports are placed where you are (up to 1 km away), never somewhere else in the country.
  const submit = () => {
    if (!type || !detail || sent.current || !place.ready) return;
    sent.current = true;
    const at = place.at;
    addReport({
      type,
      waterId: nearestWaterTo(at).id,
      detail,
      lat: at.lat,
      lng: at.lng,
      fishUri: type === 'bite' ? fish ?? undefined : undefined,
      baitUri: type === 'bite' ? bait ?? undefined : undefined,
      sonarUri: type === 'bite' ? sonar ?? undefined : undefined,
    });
    showToast(t('reported'));
    router.replace('/map');
  };

  const withPhotos = type === 'bite';
  const steps = withPhotos ? 4 : 3;
  const stepNo = !type ? 1 : !detail ? 2 : withPhotos && !photosDone ? 3 : steps;

  const snap = async (set: (u: string) => void, folder: string) => {
    try {
      const r: PickResult = await takePhoto(folder, [4, 3]);
      if (r === 'denied') showToast(t('noAccess'));
      else if (r) set(r.uri);
    } catch {
      showToast(t('noAccess'));
    }
  };

  // Accent-insensitive search: "esery" finds "Ešerys".
  const norm = (v: string) => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const fishList = useMemo(() => BITE_SPECIES.filter((f) => !q.trim() || norm(fishName(f, langOrLt)).includes(norm(q.trim()))), [q, langOrLt]);

  const Tile = ({ label, icon, bg, onPress, border }: { label: string; icon: React.ReactNode; bg: string; onPress: () => void; border?: string }) => (
    <Pressable onPress={onPress} accessibilityRole="button" style={{ flexBasis: '47%', flexGrow: 1, height: 72, borderRadius: 14, backgroundColor: bg, borderWidth: border ? 2 : 1, borderColor: border ?? C.line, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
      {icon}
      <Text style={{ fontSize: 17, fontWeight: '700', color: C.ink }}>{label}</Text>
    </Pressable>
  );

  const Option = ({ label, onPress }: { label: string; onPress: () => void }) => (
    <Pressable onPress={onPress} accessibilityRole="button" style={{ flexBasis: '47%', flexGrow: 1, minHeight: 56, borderRadius: 12, borderWidth: 1, borderColor: C.line2, backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 }}>
      <Text style={{ fontSize: 16, fontWeight: '700', color: C.ink, textAlign: 'center' }}>{label}</Text>
    </Pressable>
  );

  const back = () => {
    if (withPhotos && photosDone) setPhotosDone(false);
    else if (detail) setDetail(null);
    else if (type) setType(null);
    else router.back();
  };

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, padding: 8, backgroundColor: C.surface, borderBottomWidth: 1, borderBottomColor: C.line }}>
        <Pressable onPress={back} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }} accessibilityRole="button" accessibilityLabel={t('back')}>
          <BackIcon />
        </Pressable>
        <Text style={[s.h1, { flex: 1 }]}>{stepNo === 1 ? t('whatSee') : stepNo === 2 ? (type === 'ice' ? t('iceThickness') : type === 'hazard' ? t('hazardKind') : t('whichFish')) : stepNo === 3 && withPhotos ? t('baitStep') : t('where')}</Text>
        <Text style={[s.small, { marginRight: 12 }]}>{t('step', { a: stepNo, b: steps })}</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>
        {stepNo === 1 && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            <Tile label={t('patrol')} icon={<Shield size={26} />} bg={C.patrolBg} border={C.patrol} onPress={() => router.replace('/patrol')} />
            <Tile label={t('hazard')} icon={<HazardSign size={28} />} bg={C.hazardBg} onPress={() => setType('hazard')} />
            <Tile label={t('ice')} icon={<Snowflake size={26} />} bg={C.iceBg} onPress={() => setType('ice')} />
            <Tile label={t('bite')} icon={<Fish size={26} />} bg={C.biteBg} onPress={() => setType('bite')} />
            <Tile label={t('depth')} icon={<Text style={{ fontSize: 18, fontWeight: '800', color: '#1F4E80' }}>m</Text>} bg="#E6F0FA" onPress={() => router.replace('/depth-add')} />
          </View>
        )}
        {stepNo === 2 && type === 'ice' && (
          <>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {ICE_BANDS.map((b) => (
                <Option key={b} label={iceBandLabel(b, langOrLt)} onPress={() => setDetail(b)} />
              ))}
            </View>
            <Text style={s.small}>{t('cm')}</Text>
          </>
        )}
        {stepNo === 2 && type === 'hazard' && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {HAZARD_KINDS.map((k) => (
              <Option key={k} label={t(k as Key)} onPress={() => setDetail(k)} />
            ))}
          </View>
        )}
        {stepNo === 2 && type === 'bite' && (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, height: 48, borderRadius: 12, borderWidth: 1, borderColor: C.line2, backgroundColor: C.surface, paddingHorizontal: 12 }}>
              <Search />
              <TextInput value={q} onChangeText={setQ} placeholder={t('searchFish')} placeholderTextColor="#6B8290" style={{ flex: 1, fontSize: 16, color: C.ink }} accessibilityLabel={t('searchFish')} />
            </View>
            <View style={{ backgroundColor: C.surface, borderRadius: 14, overflow: 'hidden' }}>
              {fishList.map((f, i) => (
                <Pressable
                  key={f}
                  onPress={() => setDetail(f)}
                  accessibilityRole="button"
                  style={{ minHeight: 54, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: i ? 1 : 0, borderTopColor: C.line }}
                >
                  <Fish size={20} />
                  <Text style={{ flex: 1, fontSize: 17, fontWeight: '600', color: C.ink }}>{fishName(f, langOrLt)}</Text>
                  <Text style={{ fontSize: 22, color: C.muted }}>›</Text>
                </Pressable>
              ))}
            </View>
          </>
        )}
        {stepNo === 3 && withPhotos && (
          <>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {[
                { label: t('fishPhoto'), uri: fish, set: setFish, folder: 'fish' },
                { label: t('baitTitle'), uri: bait, set: setBait, folder: 'bait' },
              ].map((x) => (
                <View key={x.folder} style={{ flex: 1, gap: 8 }}>
                  <Text style={{ fontSize: 15, fontWeight: '700', color: C.ink }}>{x.label}</Text>
                  <Pressable onPress={() => snap(x.set, x.folder)} accessibilityRole="button" accessibilityLabel={`${x.label}: ${t('addPhoto')}`}>
                    {x.uri ? (
                      <Image source={{ uri: x.uri }} style={{ width: '100%', aspectRatio: 3 / 4, borderRadius: 14, backgroundColor: C.soft }} resizeMode="cover" />
                    ) : (
                      <View style={{ width: '100%', aspectRatio: 3 / 4, borderRadius: 14, borderWidth: 2, borderStyle: 'dashed', borderColor: C.line2, alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: C.surface }}>
                        <Fish size={30} />
                        <Text style={{ fontSize: 15, fontWeight: '700', color: C.ink }}>{t('addPhoto')}</Text>
                      </View>
                    )}
                  </Pressable>
                </View>
              ))}
            </View>
            <Text style={s.body}>{t('baitHint')}</Text>
            <Text style={s.small}>{t('photosCamera')}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.surface, borderRadius: 14, padding: 10 }}>
              {sonar ? (
                <Image source={{ uri: sonar }} style={{ width: 64, height: 64, borderRadius: 10 }} accessibilityLabel={t('sonarPhoto')} />
              ) : (
                <View style={{ width: 64, height: 64, borderRadius: 10, borderWidth: 2, borderStyle: 'dashed', borderColor: C.line2 }} />
              )}
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ fontSize: 15, fontWeight: '700', color: C.ink }}>{t('sonarPhoto')}</Text>
                <Text style={s.small}>{t('sonarHint')}</Text>
              </View>
              <Btn
                kind="secondary"
                label={t('choosePhoto')}
                onPress={async () => {
                  const r = await choosePhoto('sonar').catch(() => null);
                  if (r === 'denied') showToast(t('noAccess'));
                  else if (r) setSonar(r.uri);
                }}
                style={{ height: 44, paddingHorizontal: 12 }}
              />
            </View>
            <Btn big kind={fish || bait || sonar ? 'ok' : 'secondary'} label={fish || bait || sonar ? t('next') : t('skip')} onPress={() => setPhotosDone(true)} />
            <Text style={s.small}>{t('baitLocal')}</Text>
          </>
        )}
        {stepNo === steps && stepNo > 2 && type && detail && (
          <>
            <View style={{ height: 260, borderRadius: 14, overflow: 'hidden' }}>
              <RealMap
                reports={[{ id: 'preview', type, waterId: nearestWaterTo(place.at).id, detail, lat: place.at.lat, lng: place.at.lng, createdAt: 0, yes: 0, no: 0 }]}
                center={me}
                hasGps={hasGps}
                zoom={13}
                ring={hasGps ? me : undefined}
                onMapPress={place.move}
              />
            </View>
            {place.ready ? (
              <>
                <Text style={s.small}>{t('movePin')}</Text>
                <Btn big kind="primary" label={t('yesReport')} icon={<Check />} onPress={submit} />
              </>
            ) : (
              <GpsNotice gpsOk={place.gpsOk} accuracy={place.accuracy} />
            )}
            <Text style={s.small}>
              {nearestWaterTo(place.at).name} · {t('visibleFor', { h: LIFETIME_H[type] })}
            </Text>
          </>
        )}
      </ScrollView>
    </Screen>
  );
}
