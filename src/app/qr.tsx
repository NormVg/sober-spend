import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { useLedger } from '@/api';
import { Pass } from '@/components/pass';
import { Loading } from '@/components/screen';
import { SheetHeader } from '@/components/sheet-header';
import { Text } from '@/components/text';
import { Colors, Spacing } from '@/constants/theme';

/** A group's invite pass. Anyone who scans it joins the group. */
export default function GroupInviteScreen() {
  const { groupId } = useLocalSearchParams<{ groupId: string }>();
  const { data: ledger } = useLedger();
  const group = ledger?.groups.find((g) => g.id === groupId);

  return (
    <View style={styles.sheet}>
      <SheetHeader title="Invite" />
      {!group ? (
        <Loading />
      ) : (
        <View style={styles.content}>
          <Pass eyebrow="Scan to join" name={group.name} code={group.inviteCode} />
          <Text variant="meta" style={styles.note}>
            Friends scan this in Sober Spend or type the code. They see the group’s expenses once
            they join.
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
