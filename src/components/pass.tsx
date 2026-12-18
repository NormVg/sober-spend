import { Pressable, StyleSheet, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { encodeConnectPayload } from '@/lib/qr-payload';

import { QRCode } from './qr-code';
import { Text } from './text';

const NOTCH = 22;

/**
 * A ticket: name and QR on top, a perforated tear line with punched notches, and the
 * code on the stub. Used for a person's own code and for group invites.
 */
export function Pass({
  eyebrow,
  name,
  code,
  upiId,
  payQr,
  onPressCode,
}: {
  eyebrow: string;
  name: string;
  code: string;
  /** Shown under the name, so the person holding the pass can be paid. */
  upiId?: string | null;
  /**
   * When set, the pass is for paying: the QR is this UPI payment code (any UPI app reads it)
   * and the stub shows the UPI ID instead of the friend code.
   */
  payQr?: string;
  onPressCode?: () => void;
}) {
  const stub = payQr && upiId ? upiId : code;
  return (
    <View style={styles.ticket}>
      <View style={styles.top}>
        <Text style={styles.eyebrow}>{eyebrow}</Text>
        <Text style={styles.name} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
          {name}
        </Text>
        {upiId && !payQr ? (
          <Text style={styles.upi} numberOfLines={1} accessibilityLabel={`UPI ID ${upiId}`}>
            UPI · {upiId}
          </Text>
        ) : null}
        <View style={styles.qr}>
          <QRCode
            value={payQr ?? encodeConnectPayload(code)}
            size={208}
            fg={Colors.ink}
            bg={Colors.blush}
          />
        </View>
      </View>

      <View style={styles.tear}>
        <View style={[styles.notch, styles.notchLeft]} />
        <View style={styles.perforation} />
        <View style={[styles.notch, styles.notchRight]} />
      </View>

      <Pressable
        onPress={onPressCode}
        disabled={!onPressCode}
        accessibilityRole="button"
        accessibilityLabel={`${payQr ? 'UPI ID' : 'Code'} ${stub}${onPressCode ? ', double tap to copy' : ''}`}
        style={({ pressed }) => [styles.stub, pressed && { opacity: 0.6 }]}>
        <Text
          style={[styles.code, payQr ? styles.codeUpi : null]}
          numberOfLines={1}
          adjustsFontSizeToFit>
          {stub}
        </Text>
        {onPressCode && <Text style={styles.hint}>tap to copy</Text>}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  ticket: { backgroundColor: Colors.blush, borderRadius: Radius.lg, borderCurve: 'continuous' },
  top: { padding: Spacing.four, paddingBottom: Spacing.three, gap: Spacing.one },
  eyebrow: {
    fontFamily: Fonts.semibold,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 1.6,
    textTransform: 'uppercase',
    color: Colors.rule,
  },
  name: {
    fontFamily: Fonts.heavy,
    fontSize: 40,
    lineHeight: 44,
    letterSpacing: -1.4,
    color: Colors.ink,
  },
  upi: {
    fontFamily: Fonts.semibold,
    fontSize: 14,
    lineHeight: 18,
    color: Colors.ink,
    opacity: 0.7,
  },
  qr: { alignSelf: 'center', marginTop: Spacing.three },
  codeUpi: { fontSize: 22, lineHeight: 28, letterSpacing: 0 },
  tear: { height: NOTCH, flexDirection: 'row', alignItems: 'center' },
  notch: { width: NOTCH, height: NOTCH, borderRadius: NOTCH / 2, backgroundColor: Colors.ink },
  notchLeft: { marginLeft: -NOTCH / 2 },
  notchRight: { marginRight: -NOTCH / 2 },
  perforation: {
    flex: 1,
    height: 0,
    borderTopWidth: 2,
    borderStyle: 'dashed',
    borderColor: Colors.rule,
    marginHorizontal: Spacing.two,
  },
  stub: { alignItems: 'center', paddingTop: Spacing.three, paddingBottom: Spacing.four, gap: 2 },
  code: {
    fontFamily: Fonts.heavy,
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: 3,
    color: Colors.ink,
  },
  hint: { fontFamily: Fonts.medium, fontSize: 12, color: Colors.rule },
});
