import { useSyncExternalStore } from 'react';
import { Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeInDown } from 'react-native-reanimated';
import { FullWindowOverlay } from 'react-native-screens';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors, Radius, Spacing } from '@/constants/theme';

import { Button } from './button';
import { nativeOnly } from './motion';
import { Text } from './text';

/**
 * Our own confirm and alert, in place of the system dialog: a card that rises from the bottom
 * over a dimmed screen. One shown at a time; showing another replaces it.
 *
 * - `primary`: the action the dialog is about (blush).
 * - `destructive`: deletes, removes or signs out (red). Always paired with a cancel.
 * - `cancel`: backs out. The back button and a tap outside do the same.
 */
export type DialogAction = {
  label: string;
  kind?: 'primary' | 'destructive' | 'cancel';
  onPress?: () => void;
};

export type DialogOptions = {
  title: string;
  message?: string;
  actions: DialogAction[];
};

type State = { open: boolean; dialog: (DialogOptions & { id: number }) | null };

// The last dialog stays in `dialog` after closing, so it can fade out with its words intact.
let state: State = { open: false, dialog: null };
const listeners = new Set<() => void>();
const set = (next: State) => {
  state = next;
  listeners.forEach((l) => l());
};

export function showDialog(options: DialogOptions) {
  set({ open: true, dialog: { ...options, id: Date.now() } });
}

/** Asks before doing something. `destructive` makes the action red. */
export function confirmAction({
  title,
  message,
  confirmLabel,
  destructive = false,
  cancelLabel = 'Cancel',
  onConfirm,
}: {
  title: string;
  message?: string;
  confirmLabel: string;
  destructive?: boolean;
  cancelLabel?: string;
  onConfirm: () => void;
}) {
  showDialog({
    title,
    message,
    actions: [
      { label: confirmLabel, kind: destructive ? 'destructive' : 'primary', onPress: onConfirm },
      { label: cancelLabel, kind: 'cancel' },
    ],
  });
}

/** Says something didn't work, and why. The message is shown as written (server messages are). */
export function showError(title: string, message?: string) {
  showDialog({ title, message, actions: [{ label: 'OK', kind: 'cancel' }] });
}

function useDialogState() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
    () => state,
  );
}

/** Render once, at the root. */
export function DialogHost() {
  const { open, dialog } = useDialogState();
  const insets = useSafeAreaInsets();
  if (!dialog) return null;

  const actions = dialog.actions.length
    ? dialog.actions
    : [{ label: 'OK', kind: 'cancel' as const }];
  const onlyCancel = actions.every((a) => a.kind === 'cancel');

  // Closes first, then runs the action, so the action can open another dialog.
  const run = (action: DialogAction | undefined) => {
    set({ ...state, open: false });
    action?.onPress?.();
  };
  // The back button and a tap outside: whatever backs out, or the only way out there is.
  const dismiss = () =>
    run(
      actions.find((a) => a.kind === 'cancel') ?? (actions.length === 1 ? actions[0] : undefined),
    );

  const layer = (
    <View style={styles.backdrop}>
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={dismiss}
        accessibilityRole="button"
        accessibilityLabel="Close"
      />
      <Animated.View
        key={dialog.id}
        entering={nativeOnly(
          FadeInDown.duration(260)
            .easing(Easing.bezier(0.22, 1, 0.36, 1))
            .withInitialValues({ transform: [{ translateY: 16 }] }),
        )}
        accessibilityViewIsModal
        style={[styles.card, { marginBottom: insets.bottom + Spacing.three }]}>
        <View style={styles.words}>
          <Text variant="heading" accessibilityRole="header">
            {dialog.title}
          </Text>
          {dialog.message ? (
            <Text variant="body" color="muted">
              {dialog.message}
            </Text>
          ) : null}
        </View>
        <View style={styles.actions}>
          {actions.map((action) => (
            <Button
              key={action.label}
              label={action.label}
              onPress={() => run(action)}
              variant={
                action.kind === 'destructive'
                  ? 'danger'
                  : action.kind === 'cancel'
                    ? onlyCancel
                      ? 'secondary'
                      : 'ghost'
                    : 'primary'
              }
            />
          ))}
        </View>
      </Animated.View>
    </View>
  );

  // iOS shows each sheet as its own layer above the app, and a Modal from the root would open
  // underneath it; a full-window overlay sits above every sheet. The backdrop fades in with it.
  if (Platform.OS === 'ios') {
    return open ? (
      <FullWindowOverlay>
        <Animated.View entering={FadeIn.duration(200)} style={StyleSheet.absoluteFill}>
          {layer}
        </Animated.View>
      </FullWindowOverlay>
    ) : null;
  }

  return (
    <Modal
      transparent
      visible={open}
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={dismiss}>
      {layer}
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    backgroundColor: 'rgba(5, 3, 4, 0.72)',
  },
  card: {
    width: '100%',
    maxWidth: 440,
    gap: Spacing.four,
    padding: Spacing.four,
    paddingTop: Spacing.four + 4,
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.hairline,
    backgroundColor: Colors.surface,
  },
  words: { gap: Spacing.two },
  actions: { gap: Spacing.two },
});
