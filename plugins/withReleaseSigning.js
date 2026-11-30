// Signs release builds with the Google Play upload key when PLUDE_UPLOAD_STORE is set (store build workflow).
// Without it, release builds keep the debug key (test APKs).
const { withAppBuildGradle } = require('expo/config-plugins');

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (c) => {
    let g = c.modResults.contents;
    if (!g.includes('PLUDE_UPLOAD_STORE')) {
      g = g.replace(
        /signingConfigs \{\n/,
        `signingConfigs {
        release {
            if (System.getenv('PLUDE_UPLOAD_STORE')) {
                storeFile file(System.getenv('PLUDE_UPLOAD_STORE'))
                storePassword System.getenv('PLUDE_UPLOAD_PASSWORD')
                keyAlias 'plude-upload'
                keyPassword System.getenv('PLUDE_UPLOAD_PASSWORD')
            }
        }
`,
      );
      g = g.replace(
        /(release \{\n\s*\/\/ Caution![^\n]*\n\s*\/\/ see[^\n]*\n\s*)signingConfig signingConfigs\.debug/,
        "$1signingConfig System.getenv('PLUDE_UPLOAD_STORE') ? signingConfigs.release : signingConfigs.debug",
      );
    }
    c.modResults.contents = g;
    return c;
  });
};
