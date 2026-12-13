import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { Alert, Linking, ScrollView, StyleSheet, View } from 'react-native';

import { useLedger } from '@/api';
import { Avatar } from '@/components/avatar';
import { Button, IconButton } from '@/components/button';
import { Segmented } from '@/components/segmented';
import { showToast } from '@/components/toast';
import { Pass } from '@/components/pass';
import { ErrorState, Loading, Screen } from '@/components/screen';
import { SectionLabel } from '@/components/section-label';
import { Text } from '@/components/text';
import { FAB_CLEARANCE } from '@/components/tab-bar';
import { TopBar } from '@/components/top-bar';
import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { API_URL } from '@/lib/config';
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
        <View style={styles.profile}>
          <Avatar name={me.name} image={me.image} size={52} />
          <View style={styles.profileWords}>
            <Text variant="bodyStrong" numberOfLines={1}>
              {me.name}
            </Text>
            <Text variant="meta">How friends see you</Text>
          </View>
          <Button
            label="Edit"
            icon="edit"
            variant="secondary"
            onPress={() => router.push('/profile')}
            style={styles.edit}
          />
        </View>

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

        <SectionLabel>In your AI app</SectionLabel>
        <Text variant="meta" style={styles.note}>
          Add Sober Spend to Claude or ChatGPT, sign in with Google, and ask who owes you or paste a
          bill to split.
        </Text>
        <View style={styles.connector}>
          <Text style={styles.address} numberOfLines={1} selectable>
            {MCP_URL}
          </Text>
          <IconButton
            icon="copy"
            label="Copy connector address"
            onPress={async () => {
              await Clipboard.setStringAsync(MCP_URL);
              showToast('Address copied');
            }}
          />
        </View>
        <View style={styles.aiButtons}>
          <Button
            label="Add to Claude"
            variant="secondary"
            style={styles.aiButton}
            onPress={() => void Linking.openURL(`${API_URL}/claude`)}
          />
          <Button
            label="Add to ChatGPT"
            variant="secondary"
            style={styles.aiButton}
            onPress={async () => {
              await Clipboard.setStringAsync(MCP_URL);
              showToast('Address copied: paste it in ChatGPT');
              void Linking.openURL(`${API_URL}/chatgpt`);
            }}
          />
        </View>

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

/** The AI connector's address: what Claude, ChatGPT and other MCP apps connect to. */
const MCP_URL = `${API_URL}/mcp`;

const styles = StyleSheet.create({
  content: { paddingBottom: FAB_CLEARANCE },
  profile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.three,
  },
  profileWords: { flex: 1, gap: 2 },
  edit: { minHeight: 44, paddingHorizontal: Spacing.three },
  pass: { paddingHorizontal: Spacing.four, paddingTop: Spacing.two },
  segments: { paddingHorizontal: Spacing.four, paddingTop: Spacing.two },
  note: { paddingHorizontal: Spacing.four, paddingTop: Spacing.two },
  connector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    marginHorizontal: Spacing.four,
    marginTop: Spacing.three,
    paddingLeft: Spacing.three,
    paddingRight: Spacing.one,
    paddingVertical: Spacing.one,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
  },
  address: { flex: 1, fontFamily: Fonts.medium, fontSize: 15, color: Colors.text },
  aiButtons: {
    flexDirection: 'row',
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
  },
  aiButton: { flex: 1 },
  footer: { padding: Spacing.four, paddingTop: Spacing.five, gap: Spacing.two },
});
