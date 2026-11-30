// If any screen fails, show what went wrong instead of closing the app, so testers can send a screenshot.
import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

type S = { error: Error | null };

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, S> {
  state: S = { error: null };
  static getDerivedStateFromError(error: Error): S {
    return { error };
  }
  componentDidCatch(error: Error) {
    // The emulator smoke test looks for this line in the log.
    console.error('PLUDE_ERROR_SCREEN', error?.message);
  }
  render() {
    const e = this.state.error;
    if (!e) return this.props.children;
    return (
      <View style={{ flex: 1, backgroundColor: '#0E2533', paddingTop: 60, paddingHorizontal: 20 }}>
        <Text style={{ color: '#FFFFFF', fontSize: 22, fontWeight: '700' }}>Plūdė: klaida / error</Text>
        <Text style={{ color: '#DCE8EE', fontSize: 15, marginTop: 8 }}>Nufotografuok ekraną ir atsiųsk. / Take a screenshot and send it.</Text>
        <ScrollView style={{ marginTop: 16, flex: 1 }}>
          <Text selectable style={{ color: '#FFD08A', fontSize: 13 }}>
            {String(e.message)}
            {'\n\n'}
            {String(e.stack ?? '').split('\n').slice(0, 12).join('\n')}
          </Text>
        </ScrollView>
        <Pressable onPress={() => this.setState({ error: null })} style={{ height: 52, borderRadius: 14, backgroundColor: '#FF9F1C', alignItems: 'center', justifyContent: 'center', marginVertical: 24 }} accessibilityRole="button">
          <Text style={{ fontSize: 17, fontWeight: '700', color: '#1A1A1A' }}>Bandyti dar kartą / Try again</Text>
        </Pressable>
      </View>
    );
  }
}
