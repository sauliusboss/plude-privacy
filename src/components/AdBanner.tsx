// Google banner on every screen except the map. It sits in the layout below the content (never over it),
// with a gap and an "Ad" label so it is not next to the screen's buttons, and hides while the keyboard is open. Test builds: Google's test ads, which earn nothing.
// Until paid Plūdė+ exists everyone sees it; afterwards paying subscribers do not.
// The ad library is loaded only here, when a banner is really needed, and any failure just hides the banner.
import React, { useEffect, useState } from 'react';
import { Keyboard, Text, View } from 'react-native';
import { settled } from '../lib/settled';
import { useApp } from '../lib/store';
import { C } from '../lib/theme';
import { ADMOB_BANNER, DEMO } from '../lib/config';

type Lib = typeof import('react-native-google-mobile-ads');
let lib: Lib | null | undefined;
let started: Promise<boolean | null> | null = null;

function loadLib(): Lib | null {
  if (lib === undefined) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      lib = require('react-native-google-mobile-ads') as Lib;
    } catch {
      lib = null;
    }
  }
  return lib;
}

// EU consent first (Google's consent form), then the ads SDK.
// Resolves to whether personalised ads are allowed, or null when ads cannot run.
function startAds(): Promise<boolean | null> {
  if (!started) {
    started = (async () => {
      await settled();
      const L = loadLib();
      if (!L) return null;
      let personalised = false;
      try {
        const info = await L.AdsConsent.gatherConsent();
        // Google's consent says ads may not be requested yet: no SDK start, no banner.
        if (!info.canRequestAds) return null;
        const choices = await L.AdsConsent.getUserChoices();
        personalised = choices.selectPersonalisedAds;
      } catch {
        // Consent could not be asked (no consent message set up, or offline): no ads at all.
        // Test builds still show Google's test ads, non-personalised, so the banner can be checked.
        if (!DEMO) return null;
        personalised = false;
      }
      try {
        await L.default().initialize();
      } catch {
        return null;
      }
      return personalised;
    })();
  }
  return started;
}

export function AdBanner() {
  const app = useApp();
  const plus = app.paid; // only paying subscribers have no ads
  const [state, setState] = useState<'wait' | 'off' | boolean>('wait');
  const [kb, setKb] = useState(false);
  useEffect(() => {
    const a = Keyboard.addListener('keyboardDidShow', () => setKb(true));
    const b = Keyboard.addListener('keyboardDidHide', () => setKb(false));
    return () => {
      a.remove();
      b.remove();
    };
  }, []);
  useEffect(() => {
    if (plus) return;
    let alive = true;
    startAds()
      .then((p) => alive && setState(p === null ? 'off' : p))
      .catch(() => alive && setState('off'));
    return () => {
      alive = false;
    };
  }, [plus]);
  const L = lib;
  if (plus || kb || typeof state !== 'boolean' || !L) return null;
  const { BannerAd, BannerAdSize, TestIds } = L;
  return (
    <View style={{ alignItems: 'center', backgroundColor: C.surface, borderTopWidth: 1, borderTopColor: C.line, marginTop: 8, paddingTop: 2 }}>
      <Text style={{ fontSize: 10, color: C.muted, letterSpacing: 0.5, marginBottom: 2 }}>{app.t('adLabel')}</Text>
      <BannerAd unitId={ADMOB_BANNER || TestIds.ADAPTIVE_BANNER} size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER} requestOptions={{ requestNonPersonalizedAdsOnly: !state }} />
    </View>
  );
}

// "Reklamos sutikimas" in the Mano tab: reopens Google's consent form so the choice can be changed.
export async function showAdPrivacy(): Promise<boolean> {
  const L = loadLib();
  if (!L) return false;
  try {
    await L.AdsConsent.showPrivacyOptionsForm();
    started = null;
    return true;
  } catch {
    return false;
  }
}
