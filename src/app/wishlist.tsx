import { router } from 'expo-router';
import { FlatList, StyleSheet, View } from 'react-native';

import { useLedger, useWishlist } from '@/api';
import { IconButton } from '@/components/button';
import { Hero } from '@/components/hero';
import { Refresh } from '@/components/refresh';
import { EmptyState, ErrorState, Loading, Screen } from '@/components/screen';
import { Text } from '@/components/text';
import { TopBar } from '@/components/top-bar';
import { Watermark } from '@/components/watermark';
import { Colors, Spacing } from '@/constants/theme';
import { wishlistTotals } from '@/domain/wishlist';
import { wholeMoney } from '@/features/budget/words';
import { CATEGORY_META } from '@/features/ledger/categories';
import { useCurrency } from '@/features/settings/currency';
import { WishRow } from '@/features/wishlist/wish-row';
import { budgetLeft, thingsCount } from '@/features/wishlist/words';

/**
 * The wishlist: things you want to buy later, private to you. Each one says how long you've
 * wanted it and whether it fits what's left of this month's budget, so waiting is easy and
 * buying happens within the budget.
 */
export default function WishlistScreen() {
  const currency = useCurrency();
  const {
    data: ledger,
    error: ledgerError,
    isPending: ledgerPending,
    refetch: refetchLedger,
  } = useLedger();
  const { data: items, error, isPending, refetch } = useWishlist();
  const add = () => router.push({ pathname: '/wishlist/[id]', params: { id: 'new' } });
  const bar = (
    <TopBar back right={<IconButton icon="plus" label="Add to wishlist" onPress={add} />} />
  );

  if (isPending || ledgerPending)
    return (
      <Screen>
        {bar}
        <Loading />
      </Screen>
    );
  const failure = error ?? ledgerError;
  if (failure || !items || !ledger)
    return (
      <Screen>
        {bar}
        <ErrorState
          title="Couldn’t load your wishlist"
          error={failure ?? new Error('Something went wrong. Try again.')}
          onRetry={() => {
            void refetch();
            void refetchLedger();
          }}
        />
      </Screen>
    );

  const { count, priced, totalMinor } = wishlistTotals(items);
  const left = budgetLeft(ledger);
  const now = new Date();

  return (
    <Screen>
      {bar}
      <FlatList
        style={{ flex: 1 }}
        data={items}
        keyExtractor={(item) => item.id}
        refreshControl={<Refresh onRefresh={() => Promise.all([refetch(), refetchLedger()])} />}
        contentContainerStyle={{ flexGrow: 1 }}
        ListHeaderComponent={
          count > 0 ? (
            <Hero
              label="Wishlist"
              minor={totalMinor}
              caption={
                <>
                  <Text variant="meta">
                    {priced < count
                      ? `${thingsCount(count)} · ${priced} priced`
                      : thingsCount(count)}
                  </Text>
                  {left !== null ? (
                    <Text variant="meta">
                      {left > 0
                        ? `${wholeMoney(left, currency.code)} left this month`
                        : 'Budget used up this month'}
                    </Text>
                  ) : null}
                </>
              }
            />
          ) : (
            <View style={styles.heading}>
              <Text variant="title">Wishlist</Text>
            </View>
          )
        }
        renderItem={({ item, index }) => (
          <WishRow
            item={item}
            leftMinor={left}
            code={currency.code}
            now={now}
            index={index}
            onPress={() => router.push({ pathname: '/wishlist/[id]', params: { id: item.id } })}
            onBought={() => router.push({ pathname: '/wishlist/bought', params: { id: item.id } })}
          />
        )}
        ListEmptyComponent={
          <EmptyState
            art={[
              { icon: 'tab', color: Colors.muted },
              { icon: 'shopping', color: CATEGORY_META.shopping.color },
              { icon: 'wallet', color: Colors.muted },
            ]}
            title="Things to buy later"
            body="Things you want, and whether they fit this month."
            primary={{ label: 'Add something', icon: 'plus', onPress: add }}
          />
        }
        ListFooterComponent={<Watermark />}
        ListFooterComponentStyle={{ flex: 1, justifyContent: 'flex-end' }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.two,
  },
});
