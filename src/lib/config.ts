// Build switches. Test builds are made with EXPO_PUBLIC_DEMO=1 (set in the GitHub workflows):
// they show example reports, anglers and depths and the "test version" banner. Without it, none of that appears.
export const DEMO = process.env.EXPO_PUBLIC_DEMO === '1';

// Store screenshot builds (EXPO_PUBLIC_SHOTS=1): Lithuanian, terms accepted, no test banner.
export const SHOTS = process.env.EXPO_PUBLIC_SHOTS === '1';

// Google AdMob. Test builds always use Google's test ads; the store build gets the real banner unit from the workflow.
export const ADMOB_BANNER = DEMO ? '' : process.env.EXPO_PUBLIC_ADMOB_BANNER ?? '';

// Partner shops stay hidden until a real shop signs an agreement.
export const SHOW_SHOPS = false;
