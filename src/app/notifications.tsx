import { router } from 'expo-router';
import { useEffect } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { useLedger, useMarkNotificationsRead, useNotifications } from '@/api';
import { Avatar } from '@/components/avatar';
import { PressableScale } from '@/components/motion';
import { EmptyState, ErrorState, Loading, Screen } from '@/components/screen';
import { Refresh } from '@/components/refresh';
import { Text } from '@/components/text';
import { TopBar } from '@/components/top-bar';
import { Watermark } from '@/components/watermark';
import { Colors, Spacing } from '@/constants/theme';
import type { Ledger, Notification } from '@/domain/types';
import { firstName } from '@/domain/views';
import { useCurrency } from '@/features/settings/currency';
import { formatDay } from '@/lib/dates';
import { formatMoney } from '@/lib/money';

/**
 * What happened while you were away, newest first: an expense landed in a group you're in,
 * someone put you in a group, a payment between you two was recorded, someone asked to join
 * a group you're in, or you were let into one. Opening the page
 * is what marks them seen.
 */
export default function NotificationsScreen() {
  const { data: ledger, isPending: ledgerPending } = useLedger();
  const { data, error, isPending, refetch } = useNotifications();
  const markRead = useMarkNotificationsRead();
  const bar = <TopBar back />;

  // The page was open, so everything here has been seen.
  useEffect(() => {
    if (data?.unread) markRead.mutate();
  }, [data?.unread, markRead]);

  if (isPending || ledgerPending)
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

  return (
    <Screen>
      {bar}
      <FlatList
        style={{ flex: 1 }}
        data={data?.notifications ?? []}
        keyExtractor={(n) => n.id}
        refreshControl={<Refresh onRefresh={refetch} />}
        contentContainerStyle={{ flexGrow: 1 }}
        ListHeaderComponent={
          <View style={styles.heading}>
            <Text variant="title">Notifications</Text>
          </View>
        }
        renderItem={({ item }) => <Row n={item} ledger={ledger!} />}
        ListFooterComponent={
          data && data.notifications.length === 0 ? <Watermark /> : <View style={styles.fill} />
        }
        ListFooterComponentStyle={{ flex: 1, justifyContent: 'flex-end' }}
        ListEmptyComponent={
          <EmptyState
            art={[
              { icon: 'group', color: Colors.muted },
              { icon: 'tab', color: Colors.blush },
              { icon: 'settle', color: Colors.muted },
            ]}
            title="No notifications yet"
            body="Expenses, payments and groups your friends add you to show up here."
          />
        }
      />
    </Screen>
  );
}

/** One thing that happened: who did it, what it touched, when, and where it leads. */
function Row({ n, ledger }: { n: Notification; ledger: Ledger }) {
  const currency = useCurrency();
  // Someone asking to join isn't connected to you yet: their details come with the request.
  const actor =
    ledger.users[n.actorId] ?? ledger.joinRequests.find((r) => r.user.id === n.actorId)?.user;
  const who = firstName(actor, ledger.me.id);
  const group = n.groupId ? ledger.groups.find((g) => g.id === n.groupId)?.name : null;
  const unread = n.readAt === null;

  const amount = n.amountMinor !== null ? formatMoney(n.amountMinor, currency.code) : null;
  const words =
    n.kind === 'expense'
      ? group
        ? `${who} added ${amount ?? 'an expense'} to ${group}`
        : `${who} split ${amount ?? 'an expense'} with you`
      : n.kind === 'edit'
        ? `${who} changed an expense to ${amount ?? 'a new amount'}${group ? ` in ${group}` : ''}`
        : n.kind === 'delete'
          ? `${who} deleted ${amount ? `a ${amount} expense` : 'an expense'}${group ? ` in ${group}` : ''}`
          : n.kind === 'member'
            ? `${who} added you to ${group ?? 'a group'}`
            : n.kind === 'request'
              ? `${who} wants to join ${group ?? 'a group'}`
              : n.kind === 'joined'
                ? `You’re in ${group ?? 'the group'}`
                : n.kind === 'renewed'
                  ? `${n.label ?? 'A subscription'} renewed · ${amount ?? 'it’s'} added`
                  : n.kind === 'due'
                    ? `${n.label ?? 'A subscription'} renews today · Add it or skip`
                    : `${who} recorded ${amount ? `a ${amount} payment` : 'a payment'} with you`;

  const open = () => {
    if ((n.kind === 'expense' || n.kind === 'edit') && n.expenseId)
      router.push(`/expense/${n.expenseId}`);
    else if (
      (n.kind === 'member' || n.kind === 'delete' || n.kind === 'request' || n.kind === 'joined') &&
      n.groupId
    )
      router.push(`/group/${n.groupId}`);
    else if (n.kind === 'settle') router.push(`/person/${n.actorId}`);
    else if (n.kind === 'renewed' && n.expenseId) router.push(`/expense/${n.expenseId}`);
    else if (n.kind === 'renewed' || n.kind === 'due') router.push('/subscriptions');
  };

  return (
    <>
      <PressableScale onPress={open} accessibilityRole="button" accessibilityLabel={words}>
        <View style={styles.row}>
          <Avatar name={actor?.name ?? 'Someone'} image={actor?.image} />
          <View style={styles.words}>
            <Text
              variant="bodyStrong"
              color={unread ? 'text' : 'muted'}
              numberOfLines={2}
              style={styles.line}>
              {words}
            </Text>
            <Text variant="meta" color="faint">
              {formatDay(n.createdAt)}
            </Text>
          </View>
          {unread && <View style={styles.dot} />}
        </View>
      </PressableScale>
      <View style={styles.hairline} />
    </>
  );
}

const styles = StyleSheet.create({
  heading: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.two,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingVertical: 16,
  },
  words: { flex: 1, gap: 3 },
  line: { fontSize: 15 },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.blush,
  },
  fill: { flex: 1 },
  hairline: {
    height: StyleSheet.hairlineWidth * 2,
    marginHorizontal: Spacing.four,
    backgroundColor: Colors.hairline,
  },
});
