import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { useLedger } from '@/api';
import { Pass } from '@/components/pass';
import { EmptyState, ErrorState, Loading } from '@/components/screen';
import { SheetHeader } from '@/components/sheet-header';
import { Text } from '@/components/text';
import { Colors, Spacing } from '@/constants/theme';
import { goBack } from '@/lib/navigation';

/** A group's invite pass. Anyone who scans it joins the group, or asks to if it asks first. */
export default function GroupInviteScreen() {
  const { groupId } = useLocalSearchParams<{ groupId: string }>();
  const { data: ledger, error, isPending, refetch } = useLedger();
  const group = ledger?.groups.find((g) => g.id === groupId);

  return (
    <View style={styles.sheet}>
      <SheetHeader title="Invite" />
      {isPending ? (
        <Loading />
      ) : error ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : !group ? (
        <EmptyState
          art={[
            { icon: 'person', color: Colors.faint },
            { icon: 'group', color: Colors.muted },
            { icon: 'person', color: Colors.faint },
          ]}
          title="Group not found"
          body="You may have left it, or it was deleted."
          primary={{ label: 'Back to groups', onPress: () => goBack('/groups') }}
        />
      ) : (
        <View style={styles.content}>
          <Pass eyebrow="Scan to join" name={group.name} code={group.inviteCode} />
          <Text variant="meta" style={styles.note}>
            {group.askBeforeJoin
              ? 'Friends scan this in Sober Spend or type the code to ask to join. Someone in the group lets them in.'
              : 'Friends scan this in Sober Spend or type the code. They see the group’s expenses once they join.'}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1, backgroundColor: Colors.ink },
  content: { paddingHorizontal: Spacing.four, gap: Spacing.four },
  note: { textAlign: 'center', paddingHorizontal: Spacing.three },
});
