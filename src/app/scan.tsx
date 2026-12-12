import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { DEMO_CODES } from '@/api/mock/seed';
import { Button } from '@/components/button';
import { Field } from '@/components/field';
import { SheetHeader } from '@/components/sheet-header';
import { Text } from '@/components/text';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useConnectFlow } from '@/features/connect/use-connect-flow';

/** Scan a friend's or group's QR — or type the code under it. */
export default function ScanScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [code, setCode] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const { run, isPending } = useConnectFlow();
  const handled = useRef(false);

  const onScanned = ({ data }: { data: string }) => {
    if (handled.current || isPending) return;
    handled.current = true;
    run(data, (m) => {
      setMessage(m);
      setTimeout(() => (handled.current = false), 1500);
    });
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
                  ? 'Camera access is off. Turn it on in Settings, or type the code below.'
                  : 'Point your camera at a friend’s or a group’s code.'}
              </Text>
              {permission?.canAskAgain !== false && (
                <Button label="Allow camera" variant="secondary" onPress={requestPermission} />
              )}
            </View>
          )}
          <View pointerEvents="none" style={styles.frame} />
        </View>

        <Field
          label="Or type the code"
          value={code}
          onChangeText={(t) => {
            setCode(t);
            setMessage(null);
          }}
          placeholder="U-7KQ2MX"
          autoCapitalize="characters"
          autoCorrect={false}
          returnKeyType="go"
          onSubmitEditing={() => run(code, setMessage)}
        />
        {message && (
          <Text variant="meta" color="owe">
            {message}
          </Text>
        )}
        <Button
          label="Connect"
          onPress={() => run(code, setMessage)}
          disabled={!code.trim()}
          loading={isPending}
        />

        {__DEV__ && (
          <Text variant="meta" style={styles.center}>
            Demo codes: {DEMO_CODES.friend} (a friend) · {DEMO_CODES.group} (a group)
          </Text>
        )}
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
