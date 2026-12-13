import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { useLedger } from '@/api';
import { Avatar } from '@/components/avatar';
import { Button, IconButton } from '@/components/button';
import { showToast } from '@/components/toast';
import { Pass } from '@/components/pass';
import { ErrorState, Loading, Screen } from '@/components/screen';
import { ActionRow } from '@/components/action-row';
import { SectionLabel } from '@/components/section-label';
import { Text } from '@/components/text';
import { FAB_CLEARANCE } from '@/components/tab-bar';
import { TopBar } from '@/components/top-bar';
import { Spacing } from '@/constants/theme';

export default function YouScreen() {
  const { data: ledger, error, isPending, refetch } = useLedger();
  const bar = (
    <TopBar
      title="You"
      right={
        <>
          <IconButton
            icon="scan"
            label="Scan someone’s code"
            onPress={() => router.push('/scan')}
          />
          <IconButton icon="settings" label="Settings" onPress={() => router.push('/settings')} />
        </>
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
          <Avatar name={me.name} image={me.image} size={88} />
          <Text variant="heading" numberOfLines={1} style={styles.name}>
            {me.name}
          </Text>
          <Text variant="meta">This is how friends see you</Text>
          <Button
            label="Edit profile"
            icon="edit"
            variant="secondary"
            onPress={() => router.push('/profile')}
            style={styles.edit}
          />
        </View>

        <SectionLabel>Your code</SectionLabel>
        <Text variant="meta" style={styles.note}>
          Friends scan this to add you. Tap the code under it to copy it.
        </Text>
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

        <View style={styles.settings}>
          <ActionRow
            icon="settings"
            title="Settings"
            meta="Currency, AI apps, help, sign out"
            onPress={() => router.push('/settings')}
          />
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: FAB_CLEARANCE },
  profile: {
    alignItems: 'center',
    gap: Spacing.one,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.four,
  },
  name: { marginTop: Spacing.two, maxWidth: '100%' },
  edit: { minHeight: 44, marginTop: Spacing.three, paddingHorizontal: Spacing.four },
  note: { paddingHorizontal: Spacing.four, marginBottom: Spacing.two },
  pass: { paddingHorizontal: Spacing.four, paddingTop: Spacing.two },
  settings: { marginTop: Spacing.four },
});
