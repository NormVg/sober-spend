import { RefreshControl, type RefreshControlProps } from 'react-native';

import { Colors } from '@/constants/theme';
import { useRefresh } from '@/lib/use-refresh';

/** Pull-to-reload for any list or scroll view: `refreshControl={<Refresh onRefresh={refetch} />}`. */
export function Refresh({
  onRefresh,
  ...rest
}: Omit<RefreshControlProps, 'refreshing' | 'onRefresh'> & { onRefresh: () => Promise<unknown> }) {
  const state = useRefresh(onRefresh);
  return (
    <RefreshControl
      {...rest}
      refreshing={state.refreshing}
      onRefresh={state.onRefresh}
      tintColor={Colors.blush}
      colors={[Colors.onBlush]}
      progressBackgroundColor={Colors.blush}
    />
  );
}
