import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';

import { useLedger } from '@/api';
import { Button, IconButton } from '@/components/button';
import { Segmented } from '@/components/segmented';
import { showToast } from '@/components/toast';
import { Pass } from '@/components/pass';
import { ErrorState, Loading, Screen } from '@/components/screen';
import { SectionLabel } from '@/components/section-label';
import { Text } from '@/components/text';
import { FAB_CLEARANCE } from '@/components/tab-bar';
import { TopBar } from '@/components/top-bar';
import { Spacing } from '@/constants/theme';
import { deleteAccount, signOut } from '@/features/session/actions';
import {
  CURRENCIES,
  currencySetting,
  useCurrencySetting,
  type CurrencyCode,
} from '@/features/settings/currency';

export default function YouScreen() {
  const { data: ledger, error, isPending, refetch } = useLedger();
  const currency = useCurrencySetting();
  const bar = (
    <TopBar
      title="You"
      right={
        <IconButton icon="scan" label="Scan someone’s code" onPress={() => router.push('/scan')} />
      }
    />
  );

  if (isPending)
    return (
      <Screen>
        {bar}
        <Loading />
      </Screen>
    );
  if (error)
    return (
      <Screen>
        {bar}
        <ErrorState error={error} onRetry={() => void refetch()} />
      </Screen>
    );

  const { me } = ledger;

  return (
    <Screen>
      {bar}
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.pass}>
          <Pass
            eyebrow="Scan to split with"
            name={me.name}
            code={me.code}
            onPressCode={async () => {
              await Clipboard.setStringAsync(me.code);
              showToast('Code copied');
            }}
          />
        </View>

        <SectionLabel>Currency</SectionLabel>
        <View style={styles.segments}>
          <Segmented
            label="Currency"
            value={currency}
            onChange={(code) => currencySetting.set(code)}
            options={(Object.keys(CURRENCIES) as CurrencyCode[]).map((code) => ({
              value: code,
              label: `${CURRENCIES[code].symbol}  ${code}`,
              accessibilityLabel: CURRENCIES[code].label,
            }))}
          />
        </View>
        <Text variant="meta" style={styles.note}>
          Every amount in the app uses this, on this device.
        </Text>

        <View style={styles.footer}>
          <Button
            label="Sign out"
            icon="signOut"
            variant="danger"
            onPress={() =>
              Alert.alert('Sign out?', 'Your tab stays saved. Sign back in any time.', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Sign out', style: 'destructive', onPress: () => void signOut() },
              ])
            }
          />
          <Button
            label="Delete account"
            icon="trash"
            variant="dangerGhost"
            onPress={() =>
              Alert.alert(
                'Delete your account?',
                'Your name, email, code and personal expenses are erased, and you leave every group. Expenses you shared stay on your friends’ tabs as “Deleted user”. This can’t be undone.',
                [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Delete account',
                    style: 'destructive',
                    onPress: () =>
                      deleteAccount().catch((e: unknown) =>
                        Alert.alert(
                          'Couldn’t delete your account',
                          e instanceof Error ? e.message : 'Try again.',
                        ),
                      ),
                  },
                ],
              )
            }
          />
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: FAB_CLEARANCE },
  pass: { paddingHorizontal: Spacing.four, paddingTop: Spacing.two },
  segments: { paddingHorizontal: Spacing.four, paddingTop: Spacing.two },
  note: { paddingHorizontal: Spacing.four, paddingTop: Spacing.two },
  footer: { padding: Spacing.four, paddingTop: Spacing.five, gap: Spacing.two },
});
