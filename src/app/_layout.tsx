import React from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AppProvider } from "../lib/store";
import { ErrorBoundary } from "../components/ErrorScreen";
import { PushTaps } from "../components/PushTaps";
import { CrashPrompt } from "../components/CrashPrompt";

export default function RootLayout() {
  return (
    <ErrorBoundary>
      <SafeAreaProvider>
        <AppProvider>
          <StatusBar style="light" />
          <PushTaps />
          <CrashPrompt />
          <Stack screenOptions={{ headerShown: false, animation: "fade" }} />
        </AppProvider>
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}
