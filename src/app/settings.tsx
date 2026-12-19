import Constants from 'expo-constants';
import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Modal, ScrollView, StyleSheet, View } from 'react-native';

import { confirmAction, showError } from '@/components/dialog';
import { useLedger } from '@/api';
import { Avatar } from '@/components/avatar';
import { Icon, type IconName } from '@/components/icon';
import { LogoLoader } from '@/components/logo-loader';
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
import { useFeedbackStore } from '@/stores/feedback';

/**
 * Settings, in plain groups: who you are, how money shows, AI apps, your account, and the app.
 * Each row says what it does; anything that can't be undone is red and asks first.
 */
export default function SettingsScreen() {
  const { data: ledger } = useLedger();
  const currency = useCurrencySetting();
  const sounds = useFeedbackStore((s) => s.sounds);
  const [leaving, setLeaving] = useState(false);
  const me = ledger?.me;

  const confirmSignOut = () =>
    confirmAction({
      title: 'Sign out?',
      message: 'Your tab stays saved. Sign in again any time.',
      confirmLabel: 'Sign out',
      destructive: true,
      onConfirm: () => {
        // The logo holds the screen until the sign-in page takes over.
        setLeaving(true);
        signOut().catch((e: unknown) => {
          setLeaving(false);
          showError('Couldn’t sign out', e instanceof Error ? e.message : undefined);
        });
      },
    });

  const confirmDelete = () =>
    confirmAction({
      title: 'Delete your account?',
      message:
        'Your profile, code and personal expenses are erased, and you leave every group. Shared expenses stay on your friends’ tabs as “Deleted user”. This can’t be undone.',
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
      <Modal visible={leaving} transparent animationType="fade" statusBarTranslucent>
        <View style={styles.veil}>
          <LogoLoader size={72} label="Signing out" />
          <Text variant="bodyStrong">Signing out…</Text>
        </View>
      </Modal>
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
              meta="Name, UPI ID and budget"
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
            note="Changes the symbol on this phone only. Amounts aren’t converted.">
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
            label="Sounds"
            note="Short, quiet sounds when you save, pay or connect. Silent mode mutes them too.">
            <View style={styles.inset}>
              <Segmented
                label="Sounds"
                value={sounds ? 'on' : 'off'}
                onChange={(v) => useFeedbackStore.setState({ sounds: v === 'on' })}
                options={[
                  { value: 'on', label: 'On' },
                  { value: 'off', label: 'Off' },
                ]}
              />
            </View>
          </Group>

          <Group label="AI apps">
            <Row
              icon="tab"
              title="Claude and ChatGPT"
              meta="Ask about your tab in your own words"
              onPress={() => router.push('/ai')}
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
  veil: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    backgroundColor: Colors.ink,
  },
});
