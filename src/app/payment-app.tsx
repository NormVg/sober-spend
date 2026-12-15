import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { PressableScale } from '@/components/motion';
import { SheetHeader } from '@/components/sheet-header';
import { Text } from '@/components/text';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { UPI_APPS } from '@/domain/upi';
import { upiAppSetting, useUpiApp } from '@/features/settings/upi-app';

/** A separate choice screen so payment-app setup doesn't crowd the expense form. */
export default function PaymentAppScreen() {
  const selectedApp = useUpiApp();

  const description =
    Platform.OS === 'ios'
      ? 'Choose the app to hand this payment to. The expense is saved before it opens.'
      : 'Choose where to pay. The expense is saved before the app opens.';

  return (
    <View style={styles.screen}>
      <SheetHeader title="Payment app" />
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="body" color="muted" style={styles.intro}>
          {description}
        </Text>

        <View style={styles.grid} accessibilityRole="radiogroup" accessibilityLabel="Payment app">
          {UPI_APPS.map((app) => {
            const selected = selectedApp === app.id;
            const detail =
              app.id === 'any'
                ? Platform.OS === 'ios'
                  ? 'May open another app'
                  : 'Show app chooser'
                : 'Open directly';

            return (
              <PressableScale
                key={app.id}
                scaleTo={0.98}
                onPress={() => {
                  if (selected) {
                    router.back();
                    return;
                  }
                  Haptics.selectionAsync().catch(() => {});
                  upiAppSetting.set(app.id);
                  router.back();
                }}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                accessibilityLabel={`${app.label}, ${detail}${selected ? ', selected' : ''}`}
                style={[styles.option, selected && styles.optionSelected]}>
                <View style={styles.optionTop}>
                  <View style={styles.mark}>
                    {app.id === 'gpay' ? (
                      <Icon name="google" size={24} color={selected ? Colors.text : Colors.muted} />
                    ) : app.id === 'any' ? (
                      <Icon name="wallet" size={22} color={selected ? Colors.text : Colors.muted} />
                    ) : (
                      <Text variant="heading" color={selected ? 'text' : 'muted'}>
                        {app.id === 'phonepe' ? 'Pe' : 'P'}
                      </Text>
                    )}
                  </View>
                  {selected ? <Icon name="check" size={18} color={Colors.blush} /> : null}
                </View>
                <View style={styles.optionWords}>
                  <Text variant="bodyStrong" color={selected ? 'text' : 'muted'}>
                    {app.label}
                  </Text>
                  <Text variant="meta" color="faint">
                    {detail}
                  </Text>
                </View>
              </PressableScale>
            );
          })}
        </View>

        {Platform.OS === 'ios' ? (
          <Text variant="meta" color="faint" style={styles.footnote}>
            iPhone doesn’t show which apps are installed. If a named app isn’t on your phone, choose
            another one here.
          </Text>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.ink },
  content: { paddingHorizontal: Spacing.four, paddingBottom: Spacing.five, gap: Spacing.four },
  intro: { maxWidth: 340 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  option: {
    flexGrow: 1,
    flexBasis: '46%',
    minHeight: 128,
    justifyContent: 'space-between',
    padding: Spacing.three,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.hairline,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    backgroundColor: Colors.surface,
  },
  optionSelected: {
    borderWidth: 1.5,
    borderColor: Colors.rule,
    backgroundColor: Colors.surfaceHigh,
  },
  optionTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  mark: { minWidth: 28, height: 30, justifyContent: 'center' },
  optionWords: { gap: Spacing.one },
  footnote: { maxWidth: 350 },
});
