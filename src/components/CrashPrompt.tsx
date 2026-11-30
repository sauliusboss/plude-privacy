// After a native crash: ask whether to send the error report (nothing is sent without "Siųsti").
import React, { useEffect, useState } from 'react';
import { Modal, Text, View } from 'react-native';
import { takeLastCrash } from '../../modules/crash-log/src';
import { useApp } from '../lib/store';
import { sendCrashReport, ONLINE } from '../lib/server';
import { Btn, s } from './UI';
import { C } from '../lib/theme';

export function CrashPrompt() {
  const { ready, legalAccepted, t, showToast } = useApp();
  const [report, setReport] = useState<string | null>(null);
  useEffect(() => {
    if (ready && legalAccepted && ONLINE) setReport(takeLastCrash());
  }, [ready, legalAccepted]);
  if (!report) return null;
  return (
    <Modal transparent animationType="fade" onRequestClose={() => setReport(null)}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 24 }}>
        <View style={{ backgroundColor: C.surface, borderRadius: 18, padding: 18, gap: 12 }}>
          <Text style={s.h1}>{t('crashTitle')}</Text>
          <Text style={s.body}>{t('crashText')}</Text>
          <Btn
            kind="primary"
            label={t('crashSend')}
            onPress={() => {
              const r = report;
              setReport(null);
              sendCrashReport(r)
                .then(() => showToast(t('crashSent')))
                .catch(() => showToast(t('srvFailed')));
            }}
          />
          <Btn kind="secondary" label={t('crashNo')} onPress={() => setReport(null)} />
        </View>
      </View>
    </Modal>
  );
}
