import { requireOptionalNativeModule } from 'expo';
import { scanFromURLAsync } from 'expo-camera';

/**
 * Whether this build can pick a photo. The picker is native code, so a build made before it
 * was added (or Expo Go without it) doesn't have it — then the option is simply not offered,
 * instead of the import crashing the app at start.
 */
export const canScanFromPhoto = requireOptionalNativeModule('ExponentImagePicker') != null;

/**
 * Lets the person choose a photo and reads the QR codes in it. Null when they cancel; an empty
 * list when the photo has no code in it.
 */
export async function scanQrFromPhoto(): Promise<string[] | null> {
  // Loaded on demand, for the same reason as above.
  const { launchImageLibraryAsync } = await import('expo-image-picker');
  const picked = await launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
  const uri = picked.canceled ? null : picked.assets[0]?.uri;
  if (!uri) return null;
  const found = await scanFromURLAsync(uri, ['qr']);
  return found.map((code) => code.data);
}
