import * as WebBrowser from 'expo-web-browser';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { showError } from '@/components/dialog';
import { Icon, type IconName } from '@/components/icon';
import { PressableScale, rowEntering } from '@/components/motion';
import { Numeral } from '@/components/numeral';
import { Text } from '@/components/text';
import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { fitsBudget, wantedFor, type WishlistItem } from '@/domain/wishlist';
import type { CurrencyCode } from '@/features/settings/currency';
import { formatMoney } from '@/lib/money';

import { fitWords } from './words';

/**
 * One thing on the wishlist, in the ledger-row look: the name and how long you've wanted it on
 * the left, the price and whether it fits this month's budget on the right. Under it, the two
 * things you do with a wish: buy it, or look at it again.
 */
export function WishRow({
  item,
  leftMinor,
  code,
  now,
  index,
  onPress,
  onBought,
}: {
  item: WishlistItem;
  /** What's left of this month's budget; null without one. */
  leftMinor: number | null;
  code: CurrencyCode;
  now: Date;
  index: number;
  onPress: () => void;
  onBought: () => void;
}) {
  const note = fitWords(fitsBudget(item.priceMinor, leftMinor), code);
  const caption = wantedFor(item.createdAt, now);
  const price = item.priceMinor !== null ? formatMoney(item.priceMinor, code) : null;
  const label = [item.name, caption, price, note?.text].filter(Boolean).join(', ');

  const openLink = async () => {
    if (!item.link) return;
    try {
      await WebBrowser.openBrowserAsync(item.link, {
        toolbarColor: Colors.ink,
        controlsColor: Colors.blush,
        presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET,
      });
    } catch (e) {
      showError('Couldn’t open the link', e instanceof Error ? e.message : undefined);
    }
  };

  return (
    <Animated.View entering={rowEntering(index)}>
      <PressableScale
        scaleTo={0.97}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint="Edit">
        <View style={styles.row}>
          <View style={styles.words}>
            <Text variant="bodyStrong" numberOfLines={1}>
              {item.name}
            </Text>
            <Text variant="meta" numberOfLines={1}>
              {caption}
            </Text>
          </View>
          {item.priceMinor !== null ? (
            <View style={styles.amount}>
              <Numeral minor={item.priceMinor} size="row" />
              {note ? (
                <Text variant="meta" color={note.color} numberOfLines={1} style={styles.note}>
                  {note.text}
                </Text>
              ) : null}
            </View>
          ) : null}
        </View>
      </PressableScale>
      <View style={styles.actions}>
        <SmallAction
          icon="check"
          label="Bought it"
          a11y={`Bought ${item.name}`}
          onPress={onBought}
        />
        {item.link ? (
          <SmallAction
            icon="forward"
            label="Open link"
            a11y={`Open the link for ${item.name}`}
            onPress={() => void openLink()}
          />
        ) : null}
      </View>
      <View style={styles.hairline} />
    </Animated.View>
  );
}

/** A quiet pill under the row; its hit area reaches 44pt. */
function SmallAction({
  icon,
  label,
  a11y,
  onPress,
}: {
  icon: IconName;
  label: string;
  a11y: string;
  onPress: () => void;
}) {
  return (
    <PressableScale
      scaleTo={0.97}
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      style={styles.pill}>
      <Icon name={icon} size={14} color={Colors.text} />
      <Text style={styles.pillLabel}>{label}</Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingTop: 16,
    paddingBottom: Spacing.two,
  },
  words: { flex: 1, gap: 3 },
  amount: { alignItems: 'flex-end', maxWidth: '52%' },
  note: { fontSize: 12.5, lineHeight: 16 },
  actions: {
    flexDirection: 'row',
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingBottom: 14,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 32,
    paddingHorizontal: 12,
    borderRadius: Radius.pill,
    borderCurve: 'continuous',
    backgroundColor: Colors.surfaceHigh,
  },
  pillLabel: { fontFamily: Fonts.semibold, fontSize: 13.5, color: Colors.text },
  hairline: {
    height: StyleSheet.hairlineWidth * 2,
    marginHorizontal: Spacing.four,
    backgroundColor: Colors.hairline,
  },
});
