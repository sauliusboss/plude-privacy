import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';

const Native = Platform.OS === 'android' ? requireOptionalNativeModule<{ take(): string | null }>('CrashLog') : null;

// The stack trace of the last native crash (Android), or null. Reading it removes it.
export function takeLastCrash(): string | null {
  try {
    return Native?.take() ?? null;
  } catch {
    return null;
  }
}
