import { router } from 'expo-router';
import { useRef } from 'react';
import { Linking, Platform, StyleSheet, View } from 'react-native';
import QRCodeSvg from 'react-native-qrcode-svg';

import { showDialog, showError } from '@/components/dialog';
import { Icon } from '@/components/icon';
import { PressableScale } from '@/components/motion';
import { Text } from '@/components/text';
import { Colors, Radius, Spacing } from '@/constants/theme';
import {
  qrSharePayload,
  upiAppLabel,
  upiAppUri,
  type UpiAppId,
  type UpiPayment,
} from '@/domain/upi';
import { useUpiApp, useUpiAppPackage } from '@/features/settings/upi-app';

import {
  isUpiShareAvailable,
  KNOWN_UPI_PACKAGE_IDS,
  openUpiApp,
  QR_IMAGE_UNSUPPORTED,
  shareQrToUpiApp,
} from './upi-share';

/** The slice of the QR component ref used to render the payment QR as a PNG. */
type QrImageRef = { toDataURL: (callback: (base64: string) => void) => void };

/**
 * After the hand-off: `done` when the payment went to an app (or the person was sent to scan
 * it there), `stay` when nothing opened and they should pick another app and try again.
 */
export type HandoffResult = 'done' | 'stay';

/**
 * Hands a payment to the chosen UPI app. Shared by Pay & record and Settle up, so both behave
 * the same. Whatever this is for is already saved when it runs; `saved` says so in the
 * person's words ("Your expense is saved.").
 *
 * Android sends the payment as a QR image straight into one installed app (UPI apps refuse
 * payment links from other apps); apps that can't pay from an image are opened to scan it
 * there instead. iOS, and builds without the native module, open the app by its link.
 *
 * Render `qr` somewhere on the screen: it's the off-screen code the image is made from.
 */
export function useUpiHandoff(payment: UpiPayment | null, amountMinor: number, saved: string) {
  const upiApp = useUpiApp();
  const installedApp = useUpiAppPackage();
  const qrRef = useRef<QrImageRef | null>(null);
  const androidShare = Platform.OS === 'android' && isUpiShareAvailable;

  const appId: UpiAppId =
    androidShare && installedApp
      ? (KNOWN_UPI_PACKAGE_IDS[installedApp.packageName] ?? 'any')
      : upiApp;
  const appLabel = androidShare && installedApp ? installedApp.label : upiAppLabel(upiApp);

  const qr =
    payment && androidShare ? (
      <View style={styles.hiddenQr} pointerEvents="none">
        <QRCodeSvg
          value={qrSharePayload(payment, amountMinor)}
          size={700}
          quietZone={40}
          backgroundColor="#ffffff"
          color="#000000"
          getRef={(c: unknown) => {
            qrRef.current = c as QrImageRef | null;
          }}
        />
      </View>
    ) : null;

  /** The app won't pay from an image: open it so the person scans the code there. */
  const scanThere = (label: string, packageName: string) =>
    new Promise<HandoffResult>((resolve) => {
      showDialog({
        title: `Scan in ${label} to pay`,
        message: `${label} can’t take a payment code from another app. ${saved} Open ${label} and scan the same code there.`,
        actions: [
          {
            label: `Open ${label}`,
            kind: 'primary',
            onPress: () => {
              void openUpiApp(packageName).then((opened) => {
                if (!opened) {
                  showError(
                    `Couldn’t open ${label}`,
                    `Open ${label} from your home screen and scan the code there.`,
                  );
                }
                resolve('done');
              });
            },
          },
          { label: 'Not now', kind: 'cancel', onPress: () => resolve('done') },
        ],
      });
    });

  const handOff = async (): Promise<HandoffResult> => {
    if (!payment) return 'done';

    if (androidShare) {
      if (!installedApp) {
        showDialog({
          title: 'Choose a payment app',
          message: `${saved} Choose an app under Pay with, then tap Open to pay.`,
          actions: [
            { label: 'Choose app', kind: 'primary', onPress: () => router.push('/payment-app') },
            { label: 'Later', kind: 'cancel' },
          ],
        });
        return 'stay';
      }
      const { label, packageName } = installedApp;
      if (QR_IMAGE_UNSUPPORTED.has(packageName)) return scanThere(label, packageName);

      const sent = await new Promise<boolean>((resolve) => {
        if (!qrRef.current) {
          resolve(false);
          return;
        }
        qrRef.current.toDataURL((base64) => {
          shareQrToUpiApp(base64, packageName)
            .then(() => resolve(true))
            .catch(() => resolve(false));
        });
      });
      return sent ? 'done' : scanThere(label, packageName);
    }

    try {
      await Linking.openURL(upiAppUri(upiApp, payment, amountMinor));
      return 'done';
    } catch {
      showError(
        upiApp === 'any' ? 'No UPI app found' : `${upiAppLabel(upiApp)} isn’t installed`,
        `${saved} Choose another app under Pay with, then tap Open to pay.`,
      );
      return 'stay';
    }
  };

  /** Label for the button that opens the app again, once the payment is saved. */
  const openLabel =
    androidShare && installedApp
      ? `Open ${installedApp.label}`
      : upiApp === 'any'
        ? 'Open UPI app'
        : `Open ${upiAppLabel(upiApp)}`;

  return { appId, appLabel, androidShare, installedApp, qr, handOff, openLabel };
}

/** “Pay with”: the app a payment goes to. Tapping it changes the app. */
export function PayWith({
  handoff,
  note,
}: {
  handoff: ReturnType<typeof useUpiHandoff>;
  note: string;
}) {
  const { appId, appLabel, androidShare, installedApp } = handoff;
  return (
    <View style={styles.block}>
      <Text variant="label">Pay with</Text>
      <PressableScale
        onPress={() => router.push('/payment-app')}
        accessibilityRole="button"
        accessibilityLabel={`Payment app: ${appLabel}. Change app.`}
        style={styles.choice}>
        <View style={styles.mark}>
          {appId === 'gpay' ? (
            <Icon name="google" size={20} color={Colors.text} />
          ) : appId === 'any' ? (
            <Icon name="wallet" size={20} color={Colors.text} />
          ) : (
            <Text variant="bodyStrong">{appId === 'phonepe' ? 'Pe' : 'P'}</Text>
          )}
        </View>
        <View style={styles.words}>
          <Text variant="bodyStrong" numberOfLines={1}>
            {androidShare && !installedApp ? 'Choose a payment app' : appLabel}
          </Text>
          <Text variant="meta" color="faint" numberOfLines={1}>
            {androidShare
              ? installedApp
                ? QR_IMAGE_UNSUPPORTED.has(installedApp.packageName)
                  ? 'You’ll scan the code in the app'
                  : 'Gets the payment QR'
                : 'From the apps on this phone'
              : appId === 'any'
                ? 'Opens a UPI app'
                : 'Opens the app'}
          </Text>
        </View>
        <Icon name="forward" size={16} color={Colors.faint} />
      </PressableScale>
      <Text variant="meta" color="faint">
        {note}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: Spacing.two },
  choice: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    backgroundColor: Colors.surface,
  },
  mark: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderCurve: 'continuous',
    backgroundColor: Colors.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  words: { flex: 1, gap: 2 },
  hiddenQr: { position: 'absolute', left: -9999, top: 0, opacity: 0 },
});
