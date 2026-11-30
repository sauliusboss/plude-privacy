// Taking photos, picking PDFs and keeping copies inside the app folder (phone only, never uploaded).
import { Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';

export type Picked = { uri: string; kind: 'image' | 'pdf' };
export type PickResult = Picked | 'denied' | null;

async function keep(uri: string, folder: string, ext: string): Promise<string> {
  if (Platform.OS === 'web') return uri;
  try {
    const dir = new Directory(Paths.document, folder);
    if (!dir.exists) dir.create({ intermediates: true });
    const dest = new File(dir, `${Date.now()}.${ext}`);
    await new File(uri).copy(dest);
    return dest.uri;
  } catch {
    return uri;
  }
}

export async function takePhoto(folder: string, aspect?: [number, number]): Promise<PickResult> {
  const perm = await ImagePicker.requestCameraPermissionsAsync();
  if (!perm.granted) return 'denied';
  const res = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.7, allowsEditing: !!aspect, aspect });
  if (res.canceled || !res.assets?.[0]) return null;
  return { uri: await keep(res.assets[0].uri, folder, 'jpg'), kind: 'image' };
}

export async function choosePhoto(folder: string, aspect?: [number, number]): Promise<PickResult> {
  const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7, allowsEditing: !!aspect, aspect });
  if (res.canceled || !res.assets?.[0]) return null;
  return { uri: await keep(res.assets[0].uri, folder, 'jpg'), kind: 'image' };
}

export async function choosePdf(folder: string): Promise<PickResult> {
  const res = await DocumentPicker.getDocumentAsync({ type: 'application/pdf', copyToCacheDirectory: true });
  if (res.canceled || !res.assets?.[0]) return null;
  return { uri: await keep(res.assets[0].uri, folder, 'pdf'), kind: 'pdf' };
}

export function removeFile(uri?: string) {
  if (!uri || Platform.OS === 'web') return;
  try {
    const f = new File(uri);
    if (f.exists) f.delete();
  } catch {
    // ignore
  }
}

export const MEDIA_FOLDERS = ['permits', 'catches', 'spots', 'fish', 'bait', 'sonar'];

// The app folder path can change after an update or a restore. Saved paths point into one of our folders,
// so rebuild them from the current app folder.
export function fixUri(uri?: string): string | undefined {
  if (!uri || Platform.OS === 'web') return uri;
  try {
    const base = Paths.document.uri.replace(/\/?$/, '/');
    if (uri.startsWith(base)) return uri;
    const m = uri.match(new RegExp(`/(${MEDIA_FOLDERS.join('|')})/([^/]+)$`));
    return m ? `${base}${m[1]}/${m[2]}` : uri;
  } catch {
    return uri;
  }
}

// Delete every photo and file the app kept.
export function removeAllMedia() {
  if (Platform.OS === 'web') return;
  for (const f of MEDIA_FOLDERS) {
    try {
      const d = new Directory(Paths.document, f);
      if (d.exists) d.delete();
    } catch {
      // ignore
    }
  }
}
