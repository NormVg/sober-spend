import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { useLedger, useWishlist } from '@/api';
import { Avatar } from '@/components/avatar';
import { IconButton } from '@/components/button';
import { showToast } from '@/components/toast';
import { Pass } from '@/components/pass';
import { ErrorState, Loading, Screen } from '@/components/screen';
import { ActionRow } from '@/components/action-row';
import { Icon } from '@/components/icon';
import { PressableScale } from '@/components/motion';
import { Text } from '@/components/text';
import { TopBar } from '@/components/top-bar';
import { Watermark } from '@/components/watermark';
import { Colors, Spacing } from '@/constants/theme';
import { dayOf, dueToConfirm, monthlyCost } from '@/domain/subscriptions';
import { useCurrency } from '@/features/settings/currency';
import { wishlistDetail } from '@/features/wishlist/words';
import { formatMoney } from '@/lib/money';

export default function YouScreen() {
  const { data: ledger, error, isPending, refetch } = useLedger();
  const { data: wishlist } = useWishlist();
  const currency = useCurrency();
  const bar = (
    <TopBar
      title="You"
      right={
        <>
          <IconButton
            icon="plus"
            label="Add an expense"
            onPress={() => router.push('/expense/new')}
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
  const subs = ledger.subscriptions ?? [];
  const subsDue = dueToConfirm(subs, dayOf(new Date())).length;
  const subsMeta =
    subs.length === 0
      ? 'Netflix, the gym, your phone plan'
      : `${formatMoney(monthlyCost(subs), currency.code)} a month${subsDue ? ` · ${subsDue} due` : ''}`;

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
            <Pass
              eyebrow={me.upiId ? 'Scan to split with or pay' : 'Scan to split with'}
              name={me.name}
              code={me.code}
              upiId={me.upiId}
              onPressCode={async () => {
                await Clipboard.setStringAsync(me.code);
                showToast('Code copied');
              }}
            />
          </View>
          {me.upiId ? null : (
            <View style={styles.settings}>
              <ActionRow
                icon="wallet"
                title="Add your UPI ID"
                meta="So friends can pay you from any UPI app"
                onPress={() => router.push('/profile')}
              />
            </View>
          )}

          <View style={styles.settings}>
            <ActionRow
              icon="shopping"
              title="Wishlist"
              meta={wishlist ? wishlistDetail(wishlist, currency.code) : 'Things to buy later'}
              onPress={() => router.push('/wishlist')}
            />
            <ActionRow
              icon="repeat"
              title="Subscriptions"
              meta={subsMeta}
              onPress={() => router.push('/subscriptions')}
            />
            <ActionRow
              icon="tab"
              title="Ask Claude or ChatGPT"
              meta="Ask about your tab in your own words"
              onPress={() => router.push('/ai')}
            />
            <ActionRow
              icon="settings"
              title="Settings"
              meta="Currency, help, sign out"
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
