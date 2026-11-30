// Google Play: a portrait-only activity implies the hardware feature android.hardware.screen.portrait,
// which hides the app from landscape-only devices. Declare it optional so every device can install Plūdė.
const { withAndroidManifest } = require('expo/config-plugins');

module.exports = function withOptionalPortrait(config) {
  return withAndroidManifest(config, (cfg) => {
    const m = cfg.modResults.manifest;
    m['uses-feature'] = (m['uses-feature'] || []).filter((f) => f.$['android:name'] !== 'android.hardware.screen.portrait');
    m['uses-feature'].push({ $: { 'android:name': 'android.hardware.screen.portrait', 'android:required': 'false' } });
    return cfg;
  });
};
