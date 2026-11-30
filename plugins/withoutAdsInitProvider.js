// Stops the Google ads SDK from starting by itself when the app opens.
// The SDK is started only when a banner is shown (free version), so a problem there can never block opening the app.
const { withAndroidManifest } = require('expo/config-plugins');

module.exports = function withoutAdsInitProvider(config) {
  return withAndroidManifest(config, (cfg) => {
    const manifest = cfg.modResults.manifest;
    manifest.$ = manifest.$ || {};
    manifest.$['xmlns:tools'] = manifest.$['xmlns:tools'] || 'http://schemas.android.com/tools';
    const app = manifest.application[0];
    app.provider = (app.provider || []).filter((p) => p.$['android:name'] !== 'com.google.android.gms.ads.MobileAdsInitProvider');
    app.provider.push({
      $: {
        'android:name': 'com.google.android.gms.ads.MobileAdsInitProvider',
        'android:authorities': '${applicationId}.mobileadsinitprovider',
        'tools:node': 'remove',
      },
    });
    return cfg;
  });
};
