import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, Platform, ScrollView, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { PressableScale } from '@/components/motion';
import { SheetHeader } from '@/components/sheet-header';
import { Text } from '@/components/text';
import { Colors, Spacing } from '@/constants/theme';
import { NAMED_UPI_APPS, upiAppMark, type UpiAppId } from '@/domain/upi';
import {
  upiAppPackageSetting,
  upiAppSetting,
  useUpiApp,
  useUpiAppPackage,
} from '@/features/settings/upi-app';
import {
  isUpiShareAvailable,
  listInstalledUpiApps,
  type InstalledUpiApp,
} from '@/features/upi/upi-share';

const SUPPORTED_PACKAGES = new Set<string>(NAMED_UPI_APPS.map((app) => app.packageName));

/** Where Pay sends a scanned payment: one short list, picked once and remembered. */
export default function PaymentAppScreen() {
  const selectedId = useUpiApp();
  const selectedPackage = useUpiAppPackage();
  // On Android the payment QR goes straight into one installed app, so the list
  // reflects what this phone has. Elsewhere it opens the app by its link.
  const androidShare = Platform.OS === 'android' && isUpiShareAvailable;
  const [installed, setInstalled] = useState<InstalledUpiApp[] | null>(null);
  const [otherOpen, setOtherOpen] = useState(false);
  const [missingOpen, setMissingOpen] = useState(false);

  useEffect(() => {
    if (!androidShare) return;
    let live = true;
    listInstalledUpiApps()
      .then((list) => {
        if (live) setInstalled(list ?? []);
      })
      .catch(() => {
        if (live) setInstalled([]);
      });
    return () => {
      live = false;
    };
  }, [androidShare]);

  const choose = (id: UpiAppId, app: InstalledUpiApp | null) => {
    Haptics.selectionAsync().catch(() => {});
    upiAppSetting.set(id);
    upiAppPackageSetting.set(app ? { packageName: app.packageName, label: app.label } : null);
    router.back();
  };

  // Named apps found on this phone come first; the rest wait behind one quiet row.
  const namedApps = NAMED_UPI_APPS.map((app) => ({
    app,
    found: installed?.find((a) => a.packageName === app.packageName) ?? null,
  }));
  const missing = installed === null ? [] : namedApps.filter((entry) => !entry.found);
  // Only apps with a known payment link can be aimed at on iOS.
  const iosApps = NAMED_UPI_APPS.filter((app) => app.scheme !== null);

  const others = (installed ?? []).filter((app) => !SUPPORTED_PACKAGES.has(app.packageName));
  const otherSelected = androidShare
    ? others.find((app) => app.packageName === selectedPackage?.packageName)
    : undefined;

  return (
    <View style={styles.screen}>
      <SheetHeader title="Payment app" />
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="meta" color="muted" style={styles.intro}>
          Where Pay sends a scanned payment. The expense saves first.
        </Text>

        <View accessibilityRole="radiogroup" accessibilityLabel="Payment app">
          {androidShare
            ? namedApps.map(({ app, found }) =>
                found ? (
                  <Choice
                    key={app.id}
                    mark={<AppIcon app={found} />}
                    label={app.label}
                    selected={selectedPackage?.packageName === app.packageName}
                    onPress={() => choose(app.id, found)}
                  />
                ) : null,
              )
            : iosApps.map((app) => (
                <Choice
                  key={app.id}
                  mark={<BrandMark id={app.id} />}
                  label={app.label}
                  meta="Opens the app"
                  selected={selectedId === app.id}
                  onPress={() => choose(app.id, null)}
                />
              ))}

          {androidShare && missing.length ? (
            <>
              <Choice
                mark={
                  <View style={styles.mark}>
                    <Icon name={missingOpen ? 'down' : 'forward'} size={16} color={Colors.faint} />
                  </View>
                }
                label={missingOpen ? 'Hide apps not on this phone' : `Show ${missing.length} more`}
                meta={missingOpen ? undefined : 'Not on this phone'}
                selected={false}
                role="button"
                onPress={() => setMissingOpen((open) => !open)}
              />
              {missingOpen
                ? missing.map(({ app }) => (
                    <Choice
                      key={app.id}
                      nested
                      mark={<BrandMark id={app.id} />}
                      label={app.label}
                      meta="Not on this phone"
                      selected={false}
                      disabled
                      onPress={() => {}}
                    />
                  ))
                : null}
            </>
          ) : null}

          {androidShare ? (
            <>
              <Choice
                mark={<OtherMark />}
                label="Other UPI app"
                meta={
                  installed === null
                    ? 'Checking…'
                    : otherSelected
                      ? otherSelected.label
                      : others.length
                        ? `${others.length} more on this phone`
                        : 'No other UPI apps on this phone'
                }
                selected={!!otherSelected}
                disabled={!others.length}
                trailing={
                  others.length ? (
                    <Icon name={otherOpen ? 'down' : 'forward'} size={16} color={Colors.faint} />
                  ) : null
                }
                onPress={() => setOtherOpen((open) => !open)}
                role="button"
              />
              {otherOpen
                ? others.map((app) => (
                    <Choice
                      key={app.packageName}
                      nested
                      mark={<AppIcon app={app} />}
                      label={app.label}
                      selected={selectedPackage?.packageName === app.packageName}
                      onPress={() => choose('any', app)}
                    />
                  ))
                : null}
            </>
          ) : (
            <Choice
              mark={<OtherMark />}
              label="Other UPI app"
              meta="Any app that opens UPI links"
              selected={selectedId === 'any'}
              onPress={() => choose('any', null)}
            />
          )}
        </View>
      </ScrollView>
    </View>
  );
}

/** One app: mark, name, a short note, and a check when it's the one. */
function Choice({
  mark,
  label,
  meta,
  selected,
  disabled,
  nested,
  trailing,
  role = 'radio',
  onPress,
}: {
  mark: React.ReactNode;
  label: string;
  meta?: string;
  selected: boolean;
  disabled?: boolean;
  nested?: boolean;
  trailing?: React.ReactNode;
  role?: 'radio' | 'button';
  onPress: () => void;
}) {
  return (
    <PressableScale
      scaleTo={0.98}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole={role}
      accessibilityState={role === 'radio' ? { selected, disabled } : { disabled }}
      accessibilityLabel={[label, meta, selected ? 'selected' : null].filter(Boolean).join(', ')}
      style={[styles.row, nested && styles.nested, disabled && styles.disabled]}>
      {mark}
      <View style={styles.words}>
        <Text variant="bodyStrong" color={disabled ? 'faint' : 'text'} numberOfLines={1}>
          {label}
        </Text>
        {meta ? (
          <Text variant="meta" color="faint" numberOfLines={1}>
            {meta}
          </Text>
        ) : null}
      </View>
      {selected ? <Icon name="check" size={18} color={Colors.blush} /> : trailing}
    </PressableScale>
  );
}

function AppIcon({ app }: { app: InstalledUpiApp }) {
  return <Image source={{ uri: `data:image/png;base64,${app.icon}` }} style={styles.icon} />;
}

/** Stands in for an app's icon where the phone can't show it (iPhone, or not installed). */
function BrandMark({ id }: { id: Exclude<UpiAppId, 'any'> }) {
  return (
    <View style={styles.mark}>
      {id === 'gpay' ? (
        <Icon name="google" size={20} color={Colors.muted} />
      ) : (
        <Text variant="bodyStrong" color="muted">
          {upiAppMark(id)}
        </Text>
      )}
    </View>
  );
}

function OtherMark() {
  return (
    <View style={styles.mark}>
      <Icon name="wallet" size={20} color={Colors.muted} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.ink },
  content: { paddingBottom: Spacing.five, gap: Spacing.three },
  intro: { paddingHorizontal: Spacing.four },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    minHeight: 64,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.hairline,
  },
  nested: { paddingLeft: Spacing.four + 38 + Spacing.three, minHeight: 56 },
  disabled: { opacity: 0.6 },
  words: { flex: 1, gap: 2 },
  icon: { width: 38, height: 38, borderRadius: 10 },
  mark: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderCurve: 'continuous',
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
