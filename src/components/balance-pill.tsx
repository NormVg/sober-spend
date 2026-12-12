import { router, type Href } from 'expo-router';
import { StyleSheet } from 'react-native';

import { Colors, Fonts, Radius } from '@/constants/theme';
import { tint } from '@/features/ledger/categories';
import { useCurrency } from '@/features/settings/currency';
import { formatMoney } from '@/lib/money';

import { Icon } from './icon';
import { PressableScale } from './motion';
import { Text } from './text';

/** "You owe ₹3,891 →" as a tappable pill in the money color, linking to where it's explained. */
export function BalancePill({ net, href }: { net: number; href: Href }) {
  const currency = useCurrency();
  if (net === 0) return null;
  const color = net > 0 ? Colors.owed : Colors.owe;
  const words = net > 0 ? 'You’re owed' : 'You owe';
  return (
    <PressableScale
      scaleTo={0.97}
      onPress={() => router.push(href)}
      accessibilityRole="link"
      accessibilityLabel={`${words} ${formatMoney(Math.abs(net), currency.code)}. See people.`}
      style={[styles.pill, { backgroundColor: tint(color, 0.14) }]}>
      <Text style={[styles.text, { color }]}>
        {words} {formatMoney(Math.abs(net), currency.code)}
      </Text>
      <Icon name="forward" size={14} color={color} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingLeft: 12,
    paddingRight: 8,
    paddingVertical: 6,
    borderRadius: Radius.pill,
  },
  text: { fontFamily: Fonts.semibold, fontSize: 13 },
});
