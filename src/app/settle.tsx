import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { useLedger } from '@/api';
import { EmptyState, ErrorState, Loading } from '@/components/screen';
import { SheetHeader } from '@/components/sheet-header';
import { Colors } from '@/constants/theme';
import { MoneyForm } from '@/features/ledger/money-form';
import { goBack } from '@/lib/navigation';

export default function SettleScreen() {
  const { friendId } = useLocalSearchParams<{ friendId: string }>();
  const { data: ledger, error, isPending, refetch } = useLedger();
  const friend = ledger?.users[friendId];

  return (
    <View style={styles.sheet}>
      <SheetHeader title="Settle up" />
      {isPending ? (
        <Loading />
      ) : error ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : friend ? (
        // The same money form as Add · Gave / Got: settling up is money given, with the
        // amount starting at what's owed.
        <MoneyForm ledger={ledger} kind="settle" friendId={friend.id} />
      ) : (
        <EmptyState
          art={[
            { icon: 'person', color: Colors.faint },
            { icon: 'settle', color: Colors.muted },
            { icon: 'person', color: Colors.faint },
          ]}
          title="Not connected"
          body="You’re not connected with this person anymore, so there’s nothing to settle."
          primary={{ label: 'Back to people', onPress: () => goBack('/people') }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1, backgroundColor: Colors.ink },
});
