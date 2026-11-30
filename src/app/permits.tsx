import React, { useState } from 'react';
import { Image, Linking, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { Screen, Btn, Pill, s } from '../components/UI';
import { CloseIcon, External, Plus, Ticket } from '../components/Icons';
import { C } from '../lib/theme';
import { Permit, useApp, waterById } from '../lib/store';
import { fmtDate } from '../lib/i18n';
import { PERMIT_LABEL, parseDate, permitState, sortPermits } from '../lib/permits';
import { TICKET_URL } from '../lib/rules';
import { cancelReminder } from '../lib/reminders';
import { removeFile } from '../lib/media';

export default function Permits() {
  const { t, langOrLt, permits, setPrefs, showToast } = useApp();
  const [view, setView] = useState<string | null>(null);
  const [armed, setArmed] = useState<string | null>(null);
  const today = new Date();
  const list = sortPermits(permits, today);

  const stateText = (p: Permit) => {
    const st = permitState(p, today);
    if (st.kind === 'expired') return { text: t('permitExpired'), tone: 'bad' as const };
    if (st.kind === 'future') return { text: t('permitStarts', { n: st.days }), tone: 'warn' as const };
    if (st.days === 0) return { text: t('permitEndsToday'), tone: 'warn' as const };
    return { text: t('permitDaysLeft', { n: st.days }), tone: st.kind === 'ending' ? ('warn' as const) : ('ok' as const) };
  };

  const dateText = (v: string) => {
    const d = parseDate(v);
    return d ? `${d.getFullYear()} ${fmtDate(langOrLt, d)}` : v;
  };

  const open = async (p: Permit) => {
    if (!p.fileUri) return;
    if (p.fileKind === 'image') return setView(p.fileUri);
    try {
      if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(p.fileUri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' });
      else await Linking.openURL(p.fileUri);
    } catch {
      showToast(t('noAccess'));
    }
  };

  const remove = (p: Permit) => {
    if (armed !== p.id) {
      setArmed(p.id);
      showToast(t('confirmDelete'));
      return;
    }
    cancelReminder(p.reminderId);
    removeFile(p.fileUri);
    setPrefs({ permits: permits.filter((x) => x.id !== p.id) });
    setArmed(null);
  };

  return (
    <Screen nav>
      <View style={{ paddingHorizontal: 16, paddingVertical: 12, backgroundColor: C.surface, borderBottomWidth: 1, borderBottomColor: C.line }}>
        <Text style={s.h1}>{t('myPermits')}</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        <Text style={s.small}>{t('permitsIntro')}</Text>

        {list.length === 0 && (
          <View style={{ backgroundColor: C.surface, borderRadius: 14, padding: 20, alignItems: 'center', gap: 8 }}>
            <Ticket color={C.muted} />
            <Text style={[s.body, { color: C.muted }]}>{t('noPermits')}</Text>
          </View>
        )}

        {list.map((p) => {
          const st = stateText(p);
          return (
            <View key={p.id} style={{ backgroundColor: C.surface, borderRadius: 14, overflow: 'hidden' }}>
              {p.fileUri && p.fileKind === 'image' && (
                <Pressable onPress={() => open(p)} accessibilityRole="imagebutton" accessibilityLabel={t(PERMIT_LABEL[p.type])}>
                  <Image source={{ uri: p.fileUri }} style={{ width: '100%', height: 150, backgroundColor: C.soft }} resizeMode="cover" />
                </Pressable>
              )}
              <View style={{ padding: 14, gap: 6 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <Text style={{ fontSize: 16, fontWeight: '700', color: C.ink, flexShrink: 1 }}>{t(PERMIT_LABEL[p.type])}</Text>
                  <Pill tone={st.tone} text={st.text} />
                </View>
                <Text style={s.small}>
                  {p.waterId ? waterById(p.waterId).name : t('permitAllWaters')} · {t('permitDates', { a: dateText(p.from), b: dateText(p.until) })}
                </Text>
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
                  {p.fileUri && (
                    <Btn kind="secondary" label={p.fileKind === 'pdf' ? t('openPdf') : t('show')} onPress={() => open(p)} style={{ flex: 1, height: 44 }} />
                  )}
                  <Btn kind="secondary" label={armed === p.id ? t('confirmDelete') : t('deletePermit')} onPress={() => remove(p)} style={{ flex: 1, height: 44 }} />
                </View>
              </View>
            </View>
          );
        })}

        <Btn kind="report" label={t('addPermit')} icon={<Plus size={22} />} onPress={() => router.push('/permit-add')} />
        <Pressable onPress={() => Linking.openURL(TICKET_URL)} style={{ height: 52, borderRadius: 14, backgroundColor: C.ink, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }} accessibilityRole="link">
          <Text style={{ fontSize: 15, fontWeight: '700', color: '#FFFFFF' }}>{t('buyTicket')}</Text>
          <External color="#FFFFFF" />
        </Pressable>
        <Text style={s.small}>{t('remind')}</Text>
      </ScrollView>

      <Modal visible={!!view} transparent={false} animationType="fade" onRequestClose={() => setView(null)}>
        <View style={{ flex: 1, backgroundColor: '#000000' }}>
          {view && <Image source={{ uri: view }} style={{ flex: 1 }} resizeMode="contain" accessibilityLabel={t('myPermits')} />}
          <Pressable onPress={() => setView(null)} style={{ position: 'absolute', top: 40, right: 16, width: 48, height: 48, borderRadius: 24, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }} accessibilityRole="button" accessibilityLabel={t('close')}>
            <CloseIcon />
          </Pressable>
        </View>
      </Modal>
    </Screen>
  );
}
