import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { useLedger } from '@/api';
import { Avatar } from '@/components/avatar';
import { IconButton } from '@/components/button';
import { showToast } from '@/components/toast';
import { Pass } from '@/components/pass';
import { Segmented } from '@/components/segmented';
import { ErrorState, Loading, Screen } from '@/components/screen';
import { ActionRow } from '@/components/action-row';
import { Icon } from '@/components/icon';
import { PressableScale } from '@/components/motion';
import { Text } from '@/components/text';
import { TopBar } from '@/components/top-bar';
import { Watermark } from '@/components/watermark';
import { Colors, Spacing } from '@/constants/theme';
import { payMeUri } from '@/domain/upi';

export default function YouScreen() {
  const { data: ledger, error, isPending, refetch } = useLedger();
  // Your card has two jobs: friends scan it to split with you; any UPI app scans it to pay you.
  const [card, setCard] = useState<'split' | 'pay'>('split');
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
        <View>
          <PressableScale
            scaleTo={0.98}
            onPress={() => router.push('/profile')}
            accessibilityRole="button"
            accessibilityLabel="Edit profile"
            style={styles.profile}>
            <Avatar name={me.name} image={me.image} size={56} />
            <View style={styles.profileWords}>
              <Text variant="heading" numberOfLines={1}>
                {me.name}
              </Text>
              <Text variant="meta">How friends see you · Edit</Text>
            </View>
            <Icon name="edit" size={20} color={Colors.muted} />
          </PressableScale>

          <View style={styles.pass}>
            {me.upiId ? (
              <Segmented
                label="Your card"
                value={card}
                onChange={setCard}
                options={[
                  { value: 'split', label: 'Split with me' },
                  { value: 'pay', label: 'Pay me' },
                ]}
              />
            ) : null}
            {me.upiId && card === 'pay' ? (
              <Pass
                eyebrow="Scan with any UPI app to pay"
                name={me.name}
                code={me.code}
                upiId={me.upiId}
                payQr={payMeUri(me.upiId, me.name)}
                onPressCode={async () => {
                  await Clipboard.setStringAsync(me.upiId ?? '');
                  showToast('UPI ID copied');
                }}
              />
            ) : (
              <Pass
                eyebrow="Scan in Sober Spend to split with"
                name={me.name}
                code={me.code}
                upiId={me.upiId}
                onPressCode={async () => {
                  await Clipboard.setStringAsync(me.code);
                  showToast('Code copied');
                }}
              />
            )}
          </View>
          {me.upiId ? null : (
            <View style={styles.settings}>
              <ActionRow
                icon="wallet"
                title="Add your UPI ID"
                meta="So friends can pay you, from Sober Spend or any UPI app"
                onPress={() => router.push('/profile')}
              />
            </View>
          )}

          <View style={styles.settings}>
            <ActionRow
              icon="settings"
              title="Settings"
              meta="Currency, AI apps, help, sign out"
              onPress={() => router.push('/settings')}
            />
          </View>
        </View>
        <Watermark />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, justifyContent: 'space-between' },
  profile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.one,
    paddingBottom: Spacing.three,
  },
  profileWords: { flex: 1, gap: 2 },
  pass: { paddingHorizontal: Spacing.four, paddingTop: Spacing.two, gap: Spacing.three },
  settings: { marginTop: Spacing.four },
});
