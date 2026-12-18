import { CameraView, useCameraPermissions } from 'expo-camera';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Field } from '@/components/field';
import { SheetHeader } from '@/components/sheet-header';
import { Text } from '@/components/text';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { cardCode, parseUpiPayload } from '@/domain/upi';
import { useConnectFlow } from '@/features/connect/use-connect-flow';
import { canScanFromPhoto, scanQrFromPhoto } from '@/features/scan/photo-qr';

/**
 * Scan a friend's or group's code, or any payment code. A payment opens the expense form
 * prefilled (split it if it's shared) and from there hands off to a UPI app; a friend's or
 * group's code connects, exactly as before.
 */
export default function ScanScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [code, setCode] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const { run, isPending } = useConnectFlow();
  const handled = useRef(false);

  /**
   * A payment code opens the expense form with it filled in; anything else is read as a
   * friend's or a group's code. A Sober Spend card is both: here it adds the friend (paying
   * them is one tap away on their page, from Settle up).
   */
  const open = (text: string) => {
    if (parseUpiPayload(text) && !cardCode(text)) {
      router.replace({ pathname: '/expense/new', params: { code: text } });
      return true;
    }
    return false;
  };

  const onScanned = ({ data }: { data: string }) => {
    if (handled.current || isPending) return;
    handled.current = true;
    if (open(data)) return;
    run(data, (m) => {
      setMessage(m);
      setTimeout(() => (handled.current = false), 1500);
    });
  };

  // A photo of a code (a screenshot, a saved QR): read it, then treat it like a scan.
  const [reading, setReading] = useState(false);
  const fromPhotos = async () => {
    setMessage(null);
    setReading(true);
    try {
      const found = await scanQrFromPhoto();
      if (!found) return;
      const text = found.find((data) => parseUpiPayload(data)) ?? found[0];
      if (!text) {
        setMessage('No QR code in that photo. Try a closer shot.');
        return;
      }
      handled.current = true;
      if (open(text)) return;
      run(text, (m) => {
        setMessage(m);
        handled.current = false;
      });
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Couldn’t read that photo.');
    } finally {
      setReading(false);
    }
  };

  // Typed or pasted: the same two things, read the same way.
  const onSubmit = () => {
    const text = code.trim();
    if (!text || open(text)) return;
    run(text, setMessage);
  };

  return (
    <View style={styles.sheet}>
      <SheetHeader title="Scan a code" />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={styles.content}>
        <View style={styles.viewfinder}>
          {permission?.granted ? (
            <CameraView
              style={StyleSheet.absoluteFill}
              facing="back"
              barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              onBarcodeScanned={onScanned}
            />
          ) : (
            <View style={styles.permission}>
              <Text variant="meta" style={styles.center}>
                {permission?.canAskAgain === false
                  ? 'Camera access is off. Turn it on in Settings, or paste the code below.'
                  : 'Allow camera access to scan codes.'}
              </Text>
              {permission?.canAskAgain !== false && (
                <Button label="Allow camera" variant="secondary" onPress={requestPermission} />
              )}
            </View>
          )}
          <View pointerEvents="none" style={styles.frame} />
        </View>

        <Text variant="meta" color="faint" style={styles.center}>
          A friend’s code, or any payment QR.
        </Text>
        {canScanFromPhoto ? (
          <Button
            label="Scan from photos"
            variant="secondary"
            icon="photos"
            onPress={fromPhotos}
            loading={reading}
            loadingLabel="Reading photo…"
            disabled={isPending}
          />
        ) : null}

        <Field
          label="Or paste a code"
          value={code}
          onChangeText={(t) => {
            setCode(t);
            setMessage(null);
          }}
          placeholder="U-7KQ2MX"
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="go"
          onSubmitEditing={onSubmit}
        />
        {message && (
          <Text variant="meta" color="owe">
            {message}
          </Text>
        )}
        <Button label="Continue" onPress={onSubmit} disabled={!code.trim()} loading={isPending} />
        {/* No QR to hand: the same expense, typed in. Replaces this sheet so close goes home. */}
        <Button
          label="Add without scanning"
          icon="plus"
          variant="ghost"
          onPress={() => router.replace('/expense/new')}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1, backgroundColor: Colors.ink },
  content: { padding: Spacing.four, gap: Spacing.four, paddingBottom: Spacing.six },
  viewfinder: {
    aspectRatio: 1,
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
    overflow: 'hidden',
    backgroundColor: Colors.surface,
  },
  frame: {
    ...StyleSheet.absoluteFill,
    margin: Spacing.five,
    borderWidth: 3,
    borderColor: Colors.rule,
    borderRadius: Radius.md,
  },
  permission: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    padding: Spacing.five,
  },
  center: { textAlign: 'center' },
});
