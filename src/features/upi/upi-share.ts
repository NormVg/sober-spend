import { requireOptionalNativeModule } from 'expo';

import type { UpiAppId } from '@/domain/upi';
import UpiShareNative, { type InstalledUpiApp } from '../../../modules/upi-share';

export type { InstalledUpiApp };

/**
 * The Android workaround for UPI apps refusing third-party payment links:
 * the payment is rendered as a QR PNG and handed straight to one installed
 * UPI app, which reads it like a scanned QR. Native module is Android-only,
 * so this is null on iOS and in Expo Go — those keep the deep-link handoff.
 */
export const isUpiShareAvailable = UpiShareNative != null;

/** UPI apps actually installed on this phone, or null when unavailable here. */
export function listInstalledUpiApps(): Promise<InstalledUpiApp[] | null> {
  if (!UpiShareNative) return Promise.resolve(null);
  return UpiShareNative.listUpiApps();
}

/** Hands the QR PNG to one installed UPI app by package name. */
export function shareQrToUpiApp(pngBase64: string, packageName: string): Promise<boolean> {
  if (!UpiShareNative)
    return Promise.reject(new Error('QR sharing is only available in the Android build.'));
  return UpiShareNative.shareQrToApp(pngBase64, packageName);
}

// Native code, so a build made before it was added hasn't got it; then nothing is opened.
const canOpenApps = requireOptionalNativeModule('ExpoIntentLauncher') != null;

/**
 * Opens an installed app by package name, as if from the home screen. For apps that won't
 * take the QR image (BHIM, for one): the person scans the code in the app themselves.
 * False when it couldn't be opened.
 */
export async function openUpiApp(packageName: string): Promise<boolean> {
  if (!canOpenApps) return false;
  try {
    const { openApplication } = await import('expo-intent-launcher');
    openApplication(packageName);
    return true;
  } catch {
    return false;
  }
}

/**
 * Apps that can't pay from a QR image sent to them, so it isn't sent: BHIM refuses it, and
 * WhatsApp takes it as a chat attachment, which looks like success but pays nobody. For these,
 * the person opens the app and scans the code there.
 */
export const QR_IMAGE_UNSUPPORTED: ReadonlySet<string> = new Set([
  'in.org.npci.upiapp', // BHIM
  'com.whatsapp',
  'com.whatsapp.w4b', // WhatsApp Business
]);

/** Packages whose picker icon/label we already know, keyed by package name. */
export const KNOWN_UPI_PACKAGE_IDS: Readonly<Record<string, UpiAppId>> = {
  'com.google.android.apps.nbu.paisa.user': 'gpay',
  'com.phonepe.app': 'phonepe',
  'net.one97.paytm': 'paytm',
  'in.org.npci.upiapp': 'any',
  'in.amazon.mShop.android.shopping': 'any',
};
