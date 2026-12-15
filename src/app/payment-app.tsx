import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Platform, ScrollView, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { PressableScale } from '@/components/motion';
import { SheetHeader } from '@/components/sheet-header';
import { Text } from '@/components/text';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { UPI_APPS } from '@/domain/upi';
import {
  isUpiShareAvailable,
  listInstalledUpiApps,
  type InstalledUpiApp,
} from '@/features/upi/upi-share';
import {
  upiAppPackageSetting,
  upiAppSetting,
  useUpiApp,
  useUpiAppPackage,
} from '@/features/settings/upi-app';

/** A separate choice screen so payment-app setup doesn't crowd the expense form. */
export default function PaymentAppScreen() {
  const selectedApp = useUpiApp();
  const installedRef = useUpiAppPackage();
  // On Android the QR image goes straight into one installed app, so the picker
  // lists what this phone actually has. Null = still looking, or not applicable.
  const androidShare = Platform.OS === 'android' && isUpiShareAvailable;
  const [apps, setApps] = useState<InstalledUpiApp[] | null>(null);
  const [appsError, setAppsError] = useState<string | null>(null);

  useEffect(() => {
    if (!androidShare) return;
    let live = true;
    listInstalledUpiApps()
      .then((list) => {
        if (live) setApps(list ?? []);
      })
      .catch((e: unknown) => {
        if (!live) return;
        setAppsError(e instanceof Error ? e.message : 'Could not read installed apps.');
        setApps([]);
      });
    return () => {
      live = false;
    };
  }, [androidShare]);

  const description = androidShare
    ? 'The payment goes as a QR image straight into the app you pick — no payment link. The expense is saved before it opens.'
    : Platform.OS === 'ios'
      ? 'Choose the app to hand this payment to. The expense is saved before it opens.'
      : 'Choose where to pay. The expense is saved before the app opens.';

  /** The fixed deep-link choices: the iOS picker, and the Android fallback. */
  const legacyGrid = (clearInstalled: boolean) => (
    <View style={styles.grid} accessibilityRole="radiogroup" accessibilityLabel="Payment app">
      {UPI_APPS.map((app) => {
        const selected = clearInstalled
          ? !installedRef && selectedApp === app.id
          : selectedApp === app.id;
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
              if (clearInstalled) upiAppPackageSetting.set(null);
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
  );

  return (
    <View style={styles.screen}>
      <SheetHeader title="Payment app" />
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="body" color="muted" style={styles.intro}>
          {description}
        </Text>

        {androidShare ? (
          <>
            <Text variant="label">On this phone</Text>
            {apps === null ? (
              <View style={styles.finding}>
                <ActivityIndicator color={Colors.blush} />
                <Text variant="meta" color="faint">
                  Finding UPI apps…
                </Text>
              </View>
            ) : apps.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text variant="bodyStrong">No UPI apps found</Text>
                <Text variant="meta" color="muted">
                  {appsError ?? 'Install Google Pay, PhonePe, Paytm or BHIM to pay from here.'}
                </Text>
              </View>
            ) : (
              <View
                style={styles.grid}
                accessibilityRole="radiogroup"
                accessibilityLabel="Installed payment apps">
                {apps.map((app) => {
                  const selected = installedRef?.packageName === app.packageName;
                  return (
                    <PressableScale
                      key={app.packageName}
                      scaleTo={0.98}
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => {});
                        upiAppPackageSetting.set({
                          packageName: app.packageName,
                          label: app.label,
                        });
                        router.back();
                      }}
                      accessibilityRole="radio"
                      accessibilityState={{ selected }}
                      accessibilityLabel={`${app.label}${selected ? ', selected' : ''}`}
                      style={[styles.option, selected && styles.optionSelected]}>
                      <View style={styles.optionTop}>
                        <Image
                          source={{ uri: `data:image/png;base64,${app.icon}` }}
                          style={styles.appIcon}
                        />
                        {selected ? <Icon name="check" size={18} color={Colors.blush} /> : null}
                      </View>
                      <View style={styles.optionWords}>
                        <Text
                          variant="bodyStrong"
                          color={selected ? 'text' : 'muted'}
                          numberOfLines={1}>
                          {app.label}
                        </Text>
                        <Text variant="meta" color="faint">
                          Send QR here
                        </Text>
                      </View>
                    </PressableScale>
                  );
                })}
              </View>
            )}
            <Text variant="label">Or open a payment link</Text>
            {legacyGrid(true)}
            <Text variant="meta" color="faint" style={styles.footnote}>
              Some UPI apps refuse payment links from other apps. If a link doesn’t open, send the
              QR to an app above instead.
            </Text>
          </>
        ) : (
          <>
            {legacyGrid(false)}
            {Platform.OS === 'ios' ? (
              <Text variant="meta" color="faint" style={styles.footnote}>
                iPhone doesn’t show which apps are installed. If a named app isn’t on your phone,
                choose another one here.
              </Text>
            ) : (
              <Text variant="meta" color="faint" style={styles.footnote}>
                This build can’t list installed apps. Install the Android build to send the QR
                straight into a UPI app.
              </Text>
            )}
          </>
        )}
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
  appIcon: { width: 38, height: 38, borderRadius: 10 },
  optionWords: { gap: Spacing.one },
  finding: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  emptyCard: {
    gap: Spacing.one,
    padding: Spacing.three,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    backgroundColor: Colors.surface,
  },
  footnote: { maxWidth: 350 },
});
