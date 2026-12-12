import { Alert, type AlertButton } from 'react-native';

import { Colors } from '@/constants/theme';

/** The page around the phone-width app column is the same ink as the app. */
if (typeof document !== 'undefined') {
  document.documentElement.style.backgroundColor = Colors.ink;
  document.body.style.backgroundColor = Colors.ink;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', Colors.ink);
}

/**
 * React Native Web leaves `Alert.alert` as a no-op, which would make "Sign out?" or
 * "Delete this expense?" silently do nothing. Map it onto the browser's own dialogs:
 * one button → alert(), a cancel + action pair → confirm().
 */
Alert.alert = (title: string, message?: string, buttons?: AlertButton[]) => {
  const text = [title, message].filter(Boolean).join('\n\n');
  if (!buttons || buttons.length <= 1) {
    window.alert(text);
    buttons?.[0]?.onPress?.();
    return;
  }
  const cancel = buttons.find((b) => b.style === 'cancel');
  const action = buttons.find((b) => b !== cancel);
  if (window.confirm(text)) action?.onPress?.();
  else cancel?.onPress?.();
};
