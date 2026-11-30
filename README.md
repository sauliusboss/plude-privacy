# Plūdė

Waze-style app for anglers in Lithuania: patrol, hazard, ice and bite reports on a map, alerts nearby, main fishing rules and the fishing ticket link.

**Status:** test version (step 1). All screens work with example data stored on the phone. Shared reports between users and Telegram alerts come in the next steps.

## Get the Android test app
1. Open this repository's **Releases** page on your phone.
2. Under **Plūdė test build**, download the `.apk` file.
3. Open it and allow installing from this source when Android asks.

Every push to `main` builds a new APK automatically (`.github/workflows/android-apk.yml`), free on GitHub.

## Built with
Expo (React Native), Expo Router, react-native-svg. Texts in `src/lib/i18n.ts` (Lithuanian and English live; Russian and Polish after checking). Fishing rules in `src/lib/rules.ts`, from the official AAD summary; check against the official rules text before launch.

## Run locally
```bash
npm install
npx expo start
```
