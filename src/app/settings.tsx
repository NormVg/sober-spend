import Constants from 'expo-constants';
import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Linking, ScrollView, StyleSheet, View } from 'react-native';

import { confirmAction, showError } from '@/components/dialog';
import { useLedger } from '@/api';
import { Avatar } from '@/components/avatar';
import { Icon, type IconName } from '@/components/icon';
import { PressableScale } from '@/components/motion';
import { Screen } from '@/components/screen';
import { Segmented } from '@/components/segmented';
import { Text } from '@/components/text';
import { showToast } from '@/components/toast';
import { TopBar } from '@/components/top-bar';
import { Watermark } from '@/components/watermark';
import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { deleteAccount, signOut } from '@/features/session/actions';
import {
  CURRENCIES,
  currencySetting,
  useCurrencySetting,
  type CurrencyCode,
} from '@/features/settings/currency';
import { openPage } from '@/features/settings/links';
import { API_URL } from '@/lib/config';

/** The AI connector's address: what Claude, ChatGPT and other MCP apps connect to. */
const MCP_URL = `${API_URL}/mcp`;

/**
 * Settings, in plain groups: who you are, how money shows, AI apps, your account, and the app.
 * Each row says what it does; anything that can't be undone is red and asks first.
 */
export default function SettingsScreen() {
  const { data: ledger } = useLedger();
  const currency = useCurrencySetting();
  const me = ledger?.me;

  const confirmSignOut = () =>
    confirmAction({
      title: 'Sign out?',
      message:
        'Everything stays saved to your account. Sign in again to pick up where you left off.',
      confirmLabel: 'Sign out',
      destructive: true,
      onConfirm: () => void signOut(),
    });

  const confirmDelete = () =>
    confirmAction({
      title: 'Delete your account?',
      message:
        'This permanently erases your profile and personal expenses, and removes you from every group. Expenses you shared stay with your friends, shown as “Deleted user”. This can’t be undone.',
      confirmLabel: 'Delete account',
      destructive: true,
      onConfirm: () =>
        void deleteAccount().catch((e: unknown) =>
          showError(
            'Couldn’t delete your account',
            e instanceof Error ? e.message : 'Check your connection and try again.',
          ),
        ),
    });

  return (
    <Screen>
      <TopBar back />
      <ScrollView contentContainerStyle={styles.content}>
        <View>
          <Text variant="title" accessibilityRole="header" style={styles.title}>
            Settings
          </Text>

          <Group label="Profile">
            <Row
              leading={me ? <Avatar name={me.name} image={me.image} size={40} /> : undefined}
              title={me?.name ?? 'Your name'}
              meta="Change the name friends see"
              onPress={() => router.push('/profile')}
            />
            <Row
              icon="copy"
              title="Copy your code"
              action
              meta={me?.code ? `${me.code} · friends type it to add you` : undefined}
              onPress={async () => {
                if (!me?.code) return;
                await Clipboard.setStringAsync(me.code);
                showToast('Code copied');
              }}
            />
          </Group>

          <Group
            label="Currency"
            note="Every amount in the app shows in this, on this phone. It doesn’t convert anything.">
            <View style={styles.inset}>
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
          </Group>

          <Group
            label="AI apps"
            note="Connect Claude or ChatGPT, sign in with Google, then ask “who owes me?” or paste a bill to split.">
            <Row
              icon="copy"
              title="Copy connector address"
              action
              meta={MCP_URL.replace(/^https:\/\//, '')}
              onPress={async () => {
                await Clipboard.setStringAsync(MCP_URL);
                showToast('Address copied');
              }}
            />
            <Row
              icon="plus"
              title="Add to Claude"
              action
              meta="Opens Claude with Sober Spend filled in"
              onPress={() => void Linking.openURL(`${API_URL}/claude`)}
            />
            <Row
              icon="plus"
              title="Add to ChatGPT"
              action
              meta="Copies the address, then opens ChatGPT’s connectors"
              onPress={async () => {
                await Clipboard.setStringAsync(MCP_URL);
                showToast('Address copied: paste it in ChatGPT');
                void Linking.openURL(`${API_URL}/chatgpt`);
              }}
            />
          </Group>

          <Group label="Account">
            <Row icon="signOut" title="Sign out" danger onPress={confirmSignOut} />
            <Row
              icon="trash"
              title="Delete account"
              meta="Erases your account for good"
              danger
              onPress={confirmDelete}
            />
          </Group>

          <Group label="Help & legal">
            <Row
              icon="search"
              title="Help & FAQ"
              meta="How splitting, groups and settling work"
              onPress={() => router.push('/help')}
            />
            <Row icon="home" title="About Sober Spend" onPress={() => router.push('/about')} />
            <Row
              icon="check"
              title="Privacy policy"
              meta="What we collect and who sees it"
              onPress={() => void openPage('privacy')}
            />
            <Row icon="tab" title="Terms of use" onPress={() => void openPage('terms')} />
          </Group>

          <Text variant="meta" style={styles.about}>
            Sober Spend {Constants.expoConfig?.version ?? ''}
          </Text>
        </View>
        <Watermark />
      </ScrollView>
    </Screen>
  );
}

function Group({ label, note, children }: { label: string; note?: string; children: ReactNode }) {
  return (
    <View style={styles.group}>
      <Text variant="label" style={styles.groupLabel}>
        {label}
      </Text>
      <View style={styles.card}>{children}</View>
      {note ? (
        <Text variant="meta" style={styles.note}>
          {note}
        </Text>
      ) : null}
    </View>
  );
}

function Row({
  icon,
  leading,
  title,
  meta,
  danger = false,
  action = false,
  onPress,
}: {
  icon?: IconName;
  leading?: ReactNode;
  title: string;
  meta?: string;
  danger?: boolean;
  /** Does something here (copy, open an app) rather than open another screen: no chevron. */
  action?: boolean;
  onPress: () => void;
}) {
  const tint = danger ? Colors.danger : Colors.text;
  return (
    <PressableScale
      scaleTo={0.98}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={styles.row}>
      {leading ??
        (icon ? (
          <Icon name={icon} size={20} color={danger ? Colors.danger : Colors.muted} />
        ) : null)}
      <View style={styles.rowWords}>
        <Text style={[styles.rowTitle, { color: tint }]} numberOfLines={1}>
          {title}
        </Text>
        {meta ? (
          <Text variant="meta" numberOfLines={1}>
            {meta}
          </Text>
        ) : null}
      </View>
      {!danger && !action ? <Icon name="forward" size={16} color={Colors.faint} /> : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: Spacing.four,
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  title: { marginTop: Spacing.two, marginBottom: Spacing.three },
  group: { marginTop: Spacing.four },
  groupLabel: { marginBottom: Spacing.two },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  note: { marginTop: Spacing.two },
  inset: { padding: Spacing.three },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    minHeight: 56,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderBottomWidth: StyleSheet.hairlineWidth * 2,
    borderBottomColor: Colors.hairline,
  },
  rowWords: { flex: 1, gap: 2 },
  rowTitle: { fontFamily: Fonts.semibold, fontSize: 16, lineHeight: 21 },
  about: { textAlign: 'center', marginTop: Spacing.five },
});
