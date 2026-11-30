import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Redirect } from 'expo-router';
import { useApp } from '../lib/store';
import { C } from '../lib/theme';

// First run asks for the language; after that the app opens on the map.
export default function Start() {
  const { ready, lang, legalAccepted } = useApp();
  if (!ready)
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg }}>
        <ActivityIndicator color={C.ink} />
      </View>
    );
  return <Redirect href={!lang ? '/language' : !legalAccepted ? '/legal' : '/map'} />;
}
