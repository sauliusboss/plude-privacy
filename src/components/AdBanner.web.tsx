// Web preview only: a grey box where the Google banner sits on the phone.
import React from 'react';
import { Text, View } from 'react-native';
import { useApp } from '../lib/store';
import { C } from '../lib/theme';

export function AdBanner() {
  const app = useApp();
  if (app.paid) return null;
  return (
    <View style={{ height: 56, alignItems: 'center', justifyContent: 'center', backgroundColor: C.soft, borderTopWidth: 1, borderTopColor: C.line }}>
      <Text style={{ fontSize: 12, color: C.muted }}>Google reklama (bandomoji)</Text>
    </View>
  );
}

export async function showAdPrivacy(): Promise<boolean> {
  return false;
}
