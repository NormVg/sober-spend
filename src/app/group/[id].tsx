import { router, useLocalSearchParams } from 'expo-router';
import { FlatList, StyleSheet, View } from 'react-native';

import { confirmAction, showDialog, showError } from '@/components/dialog';
import {
  useAcceptJoinRequest,
  useDeclineJoinRequest,
  useLeaveGroup,
  useLedger,
  useSetAskBeforeJoin,
} from '@/api';
import { ActionRow } from '@/components/action-row';
import { Avatar, personColor } from '@/components/avatar';
import { Button, IconButton } from '@/components/button';
import { Hero } from '@/components/hero';
import { LedgerRow } from '@/components/ledger-row';
import { EmptyState, ErrorState, Loading, Screen } from '@/components/screen';
import { SectionLabel } from '@/components/section-label';
import { Refresh } from '@/components/refresh';
import { Segmented } from '@/components/segmented';
import { showToast } from '@/components/toast';
import { Text } from '@/components/text';
import { TopBar } from '@/components/top-bar';
import { Watermark } from '@/components/watermark';
import { Colors, Spacing } from '@/constants/theme';
import { canChangeJoinSetting } from '@/domain/joining';
import type { Group, JoinRequest } from '@/domain/types';
import { groupWords } from '@/features/ledger/balance-words';
import { pairBalance } from '@/domain/balances';
import { groupSummary } from '@/features/ledger/derive';
import { CATEGORY_META } from '@/features/ledger/categories';
import { ExpenseRow } from '@/features/ledger/expense-row';
import { useCurrency } from '@/features/settings/currency';
import { formatMoney } from '@/lib/money';
import { goBack } from '@/lib/navigation';
import { peopleCount } from '@/lib/plural';

export default function GroupScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const currency = useCurrency();
  const { data: ledger, error, isPending, refetch } = useLedger();
  const leave = useLeaveGroup();
  const setAsk = useSetAskBeforeJoin();
  const bar = (
    <TopBar
      back
      right={
        <IconButton
          icon="qr"
          label="Invite people"
          onPress={() => router.push({ pathname: '/qr', params: { groupId: id } })}
        />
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

  const group = ledger.groups.find((g) => g.id === id);
  if (!group)
    return (
      <Screen>
        {bar}
        <EmptyState
          art={[
            { icon: 'group', color: Colors.faint },
            { icon: 'group', color: Colors.muted },
            { icon: 'group', color: Colors.faint },
          ]}
          title="Group not found"
          body="You may have left it, or it was removed. Scan its code to join again."
          primary={{
            label: 'Scan a group code',
            icon: 'scan',
            onPress: () => router.push('/scan'),
          }}
          secondary={{ label: 'Back to groups', onPress: () => goBack('/groups') }}
        />
      </Screen>
    );

  const { expenses, nets, myNet, spentMinor } = groupSummary(ledger, group);
  const words = groupWords(myNet);
  const members = [...group.memberIds].sort((a, b) => (nets.get(b) ?? 0) - (nets.get(a) ?? 0));
  const lastOne = group.memberIds.length <= 1;
  // People you're connected to who aren't in the group yet: add them without a code.
  const connected = new Set(ledger.friendIds);
  for (const g of ledger.groups)
    for (const m of g.memberIds) if (m !== ledger.me.id) connected.add(m);
  const canAdd = [...connected].some((id) => !group.memberIds.includes(id));
  // Balances are person-wise: you can leave once you're square with everyone in the group.
  const openWith = group.memberIds.filter(
    (m) =>
      m !== ledger.me.id &&
      pairBalance(ledger.me.id, m, ledger.expenses, ledger.settlements).totalMinor !== 0,
  );

  const requests = ledger.joinRequests.filter((r) => r.groupId === group.id);
  const canChangeAsk = canChangeJoinSetting(group, ledger.me.id);
  // While the change is on its way, show where it's going.
  const askFirst =
    setAsk.isPending && setAsk.variables ? setAsk.variables.askBeforeJoin : group.askBeforeJoin;
  const changeAsk = (on: boolean) => {
    if (on === group.askBeforeJoin) return;
    setAsk.mutate(
      { groupId: group.id, askBeforeJoin: on },
      {
        onSuccess: () =>
          showToast(on ? 'New people ask first' : 'Anyone with the code joins straight away'),
        onError: (e) => showError('Couldn’t change the setting', e.message),
      },
    );
  };

  const confirmLeave = () => {
    if (openWith.length > 0) {
      const first = openWith[0]!;
      const names = openWith.map((m) => ledger.users[m]?.name ?? 'someone').join(', ');
      showDialog({
        title: 'Settle up before you leave',
        message: `Settle up with ${names}, then you can leave ${group.name}.`,
        actions: [
          {
            label: 'Settle up',
            kind: 'primary',
            onPress: () => router.push({ pathname: '/settle', params: { friendId: first } }),
          },
          { label: 'Not now', kind: 'cancel' },
        ],
      });
      return;
    }
    confirmAction({
      title: lastOne ? `Delete ${group.name}?` : `Leave ${group.name}?`,
      message: lastOne
        ? 'You’re the last member, so leaving deletes the group and all its expenses. This can’t be undone.'
        : 'You’ll stop seeing its expenses and won’t be added to new ones. Expenses you’re already in stay visible to the others.',
      confirmLabel: lastOne ? 'Delete group' : 'Leave group',
      destructive: true,
      onConfirm: () =>
        leave.mutate(group.id, {
          onSuccess: (r) => {
            goBack('/groups');
            showToast(r.deleted ? `Deleted ${r.name}` : `Left ${r.name}`);
          },
          onError: (e) => showError(`Couldn’t leave ${group.name}`, e.message),
        }),
    });
  };

  return (
    <Screen>
      {bar}
      <FlatList
        style={{ flex: 1 }}
        data={expenses}
        keyExtractor={(e) => e.id}
        refreshControl={<Refresh onRefresh={refetch} />}
        contentContainerStyle={{ flexGrow: 1 }}
        ListHeaderComponent={
          <>
            <View style={styles.heading}>
              <Text variant="title">{group.name}</Text>
              <Text variant="meta">
                {peopleCount(group.memberIds.length)} · {formatMoney(spentMinor, currency.code)}{' '}
                spent together
              </Text>
            </View>
            {requests.length > 0 && (
              <>
                <SectionLabel aside={`${requests.length}`}>Waiting to join</SectionLabel>
                {requests.map((r) => (
                  <RequestRow key={r.user.id} request={r} group={group} />
                ))}
              </>
            )}
            <Hero
              label={
                myNet === 0 ? 'You’re settled up' : myNet > 0 ? 'You get back' : 'You owe the group'
              }
              minor={Math.abs(myNet)}
              color={myNet === 0 ? 'settled' : words.color}
            />
            <View style={styles.actions}>
              <Button
                label="Add expense"
                icon="plus"
                style={styles.action}
                onPress={() =>
                  router.push({ pathname: '/expense/new', params: { groupId: group.id } })
                }
              />
              <Button
                label="Invite"
                icon="invite"
                variant="secondary"
                style={styles.action}
                onPress={() => router.push({ pathname: '/qr', params: { groupId: group.id } })}
              />
            </View>

            <SectionLabel>Who’s where</SectionLabel>
            {members.map((memberId) => {
              const net = nets.get(memberId) ?? 0;
              const w = groupWords(net);
              const isMe = memberId === ledger.me.id;
              const name = isMe ? 'You' : (ledger.users[memberId]?.name ?? 'Someone');
              return (
                <LedgerRow
                  key={memberId}
                  leading={<Avatar name={name} image={ledger.users[memberId]?.image} />}
                  minor={Math.abs(net)}
                  numeralColor={net === 0 ? 'settled' : 'text'}
                  title={name}
                  note={{
                    text: net > 0 ? 'gets back' : net < 0 ? 'owes' : 'settled up',
                    color: w.color,
                  }}
                  onPress={isMe ? undefined : () => router.push(`/person/${memberId}`)}
                />
              );
            })}

            {canAdd && (
              <ActionRow
                icon="plus"
                title="Add people"
                meta="From people you’re connected to"
                onPress={() =>
                  router.push({ pathname: '/group/add', params: { groupId: group.id } })
                }
              />
            )}

            {canChangeAsk ? (
              <View style={styles.setting}>
                <View style={styles.settingWords}>
                  <Text variant="bodyStrong">Ask before people join</Text>
                  <Text variant="meta">
                    New people send a request and someone here lets them in.
                  </Text>
                </View>
                <Segmented
                  compact
                  label="Ask before people join"
                  value={askFirst ? 'on' : 'off'}
                  onChange={(v) => changeAsk(v === 'on')}
                  options={[
                    {
                      value: 'off',
                      label: 'Off',
                      accessibilityLabel: 'Off: anyone with the code joins',
                    },
                    { value: 'on', label: 'On', accessibilityLabel: 'On: new people ask first' },
                  ]}
                />
              </View>
            ) : group.askBeforeJoin ? (
              <View style={styles.setting}>
                <View style={styles.settingWords}>
                  <Text variant="bodyStrong">New people ask before they join</Text>
                  <Text variant="meta">They send a request and someone here lets them in.</Text>
                </View>
              </View>
            ) : null}

            {expenses.length > 0 && (
              <SectionLabel aside={`${expenses.length}`}>Expenses</SectionLabel>
            )}
          </>
        }
        renderItem={({ item, index }) => (
          <ExpenseRow expense={item} ledger={ledger} showDate index={index} />
        )}
        ListFooterComponent={
          <>
            {expenses.length > 10 ? (
              <ActionRow
                icon="tab"
                title={`See all ${expenses.length} expenses`}
                meta="Search, and filter by date or kind"
                onPress={() => router.push({ pathname: '/expenses', params: { group: group.id } })}
              />
            ) : null}
            <View style={styles.danger}>
              <Button
                label={lastOne ? 'Delete group' : 'Leave group'}
                icon={lastOne ? 'trash' : 'leave'}
                variant="dangerGhost"
                loading={leave.isPending}
                onPress={confirmLeave}
              />
            </View>
            <Watermark />
          </>
        }
        ListFooterComponentStyle={{ flex: 1, justifyContent: 'space-between' }}
        ListEmptyComponent={
          <EmptyState
            art={[
              { icon: 'stay', color: CATEGORY_META.stay.color },
              { icon: 'group', color: personColor(group.name) },
              { icon: 'food', color: CATEGORY_META.food.color },
            ]}
            title="No expenses in this group yet"
            body="Add a bill and it splits between everyone in the group."
            primary={{
              label: 'Add the first expense',
              icon: 'plus',
              onPress: () =>
                router.push({ pathname: '/expense/new', params: { groupId: group.id } }),
            }}
            secondary={{
              label: 'Invite people',
              icon: 'invite',
              onPress: () => router.push({ pathname: '/qr', params: { groupId: group.id } }),
            }}
          />
        }
      />
    </Screen>
  );
}

/** Someone who scanned the code and is waiting: let them in, or decline (after asking). */
function RequestRow({ request, group }: { request: JoinRequest; group: Group }) {
  const accept = useAcceptJoinRequest();
  const decline = useDeclineJoinRequest();
  const name = request.user.name;
  const first = name.split(' ')[0] || name;
  const busy = accept.isPending || decline.isPending;
  const input = { groupId: group.id, userId: request.user.id };

  const letIn = () =>
    accept.mutate(input, {
      onSuccess: () => showToast(`${first} is in`),
      onError: (e) => showError(`Couldn’t let ${first} in`, e.message),
    });
  const confirmDecline = () =>
    confirmAction({
      title: `Decline ${first}?`,
      message: `They won’t be told. They can ask again with the code for ${group.name}.`,
      confirmLabel: 'Decline',
      destructive: true,
      onConfirm: () =>
        decline.mutate(input, {
          onSuccess: () => showToast('Request declined'),
          onError: (e) => showError('Couldn’t decline the request', e.message),
        }),
    });

  return (
    <View>
      <View style={styles.request}>
        <Avatar name={name} image={request.user.image} />
        <View style={styles.requestWords}>
          <Text variant="bodyStrong" numberOfLines={1}>
            {name}
          </Text>
          <Text variant="meta">wants to join</Text>
        </View>
        <Button
          label="Decline"
          variant="ghost"
          style={styles.compact}
          disabled={busy}
          onPress={confirmDecline}
        />
        <Button
          label="Let in"
          style={styles.compact}
          loading={accept.isPending}
          disabled={decline.isPending}
          onPress={letIn}
        />
      </View>
      <View style={styles.hairline} />
    </View>
  );
}

const styles = StyleSheet.create({
  request: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingVertical: 12,
  },
  requestWords: { flex: 1, gap: 3, marginLeft: Spacing.one },
  compact: { minHeight: 44, paddingHorizontal: Spacing.three },
  hairline: {
    height: StyleSheet.hairlineWidth * 2,
    marginHorizontal: Spacing.four,
    backgroundColor: Colors.hairline,
  },
  setting: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingVertical: 14,
  },
  settingWords: { flex: 1, gap: 3 },
  heading: { paddingHorizontal: Spacing.four, paddingBottom: Spacing.two, gap: Spacing.one },
  actions: { flexDirection: 'row', gap: Spacing.two, padding: Spacing.four },
  action: { flex: 1 },
  danger: { paddingHorizontal: Spacing.four, paddingTop: Spacing.five },
});
