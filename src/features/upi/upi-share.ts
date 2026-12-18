import { requireOptionalNativeModule } from 'expo';

import { NAMED_UPI_APPS, type UpiAppId } from '@/domain/upi';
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
    return Promise.reject(new Error('Sharing a payment QR works only in the Android app.'));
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
 * Apps that get "scan the code in the app" instead of the QR image. WhatsApp takes the image
 * as a chat attachment, which looks like success but pays nobody; BHIM refuses it. Every other
 * app here is on the list because nothing shows it reads a shared image as a QR to pay, so
 * the image isn't sent: the person opens the app and scans the same code there. Only Google
 * Pay, PhonePe and Paytm are known to take the image.
 */
export const SCAN_IN_APP: ReadonlySet<string> = new Set([
  'in.org.npci.upiapp', // BHIM: refuses the image
  'com.whatsapp', // chat attachment, pays nobody
  'com.whatsapp.w4b', // WhatsApp Business, same
  'money.super.payments', // super.money: image handling unverified
  'com.naviapp', // Navi: image handling unverified
  'indwin.c3.shareapp', // slice: image handling unverified
  'com.dreamplug.androidapp', // CRED: image handling unverified
  'in.amazon.mShop.android.shopping', // Amazon Pay: a shopping app, image handling unverified
  'com.mobikwik_new', // MobiKwik: image handling unverified
]);

/** Packages whose picker icon/label we already know, keyed by package name. */
export const KNOWN_UPI_PACKAGE_IDS: Readonly<Record<string, UpiAppId>> = Object.fromEntries(
  NAMED_UPI_APPS.map((app) => [app.packageName, app.id]),
);
