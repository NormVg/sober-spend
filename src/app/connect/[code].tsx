import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Loading } from '@/components/screen';
import { SheetHeader } from '@/components/sheet-header';
import { Text } from '@/components/text';
import { Colors, Spacing } from '@/constants/theme';
import { useConnectFlow } from '@/features/connect/use-connect-flow';

/** Deep link target: soberspend://connect/<code>, e.g. from the phone's camera app. */
export default function ConnectLinkScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const { run } = useConnectFlow();
  const [message, setMessage] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current || !code) return;
    started.current = true;
    run(code, setMessage);
  }, [code, run]);

  return (
    <View style={styles.sheet}>
      <SheetHeader title="Connecting" />
      {message ? (
        <Text variant="meta" color="owe" style={styles.message}>
          {message}
        </Text>
      ) : (
        <Loading />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1, backgroundColor: Colors.ink },
  message: { padding: Spacing.four },
});
