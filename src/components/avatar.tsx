import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Colors, Fonts } from '@/constants/theme';
import { tint } from '@/features/ledger/categories';
import { peopleCount } from '@/lib/plural';

import { Text } from './text';

/** Each person gets a steady color from their name, so they're recognisable across screens. */
const PERSON_COLORS = ['#FFB36B', '#7FB2FF', '#B9A0FF', '#FF8FC8', '#6FD8E6', '#F2D46B', '#8BE3B4'];

export function personColor(name: string) {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return PERSON_COLORS[hash % PERSON_COLORS.length];
}

/** Their photo when they have one; otherwise initials on their color. */
export function Avatar({
  name,
  image,
  size = 42,
}: {
  name: string;
  image?: string | null;
  size?: number;
}) {
  const [failed, setFailed] = useState(false);
  const color = personColor(name);
  if (image && !failed)
    return (
      <Image
        source={{ uri: image }}
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: tint(color, 0.18),
        }}
        contentFit="cover"
        transition={120}
        cachePolicy="memory-disk"
        onError={() => setFailed(true)}
        accessibilityIgnoresInvertColors
      />
    );
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');
  return (
    <View
      style={[
        styles.circle,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: tint(color, 0.18) },
      ]}>
      <Text
        style={{ fontFamily: Fonts.bold, fontSize: size * 0.38, lineHeight: size * 0.5, color }}>
        {initials || '?'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { alignItems: 'center', justifyContent: 'center' },
});

/** Up to three members overlapping, with "+n" for the rest: who's in a group, at a glance. */
export function AvatarStack({
  names,
  images = [],
  size = 30,
}: {
  names: string[];
  /** Photos in the same order as names, where people have one. */
  images?: (string | null | undefined)[];
  size?: number;
}) {
  const shown = names.slice(0, 3);
  const more = names.length - shown.length;
  return (
    <View style={stack.row} accessibilityLabel={peopleCount(names.length)}>
      {shown.map((n, i) => (
        <View key={`${n}-${i}`} style={[stack.ring, { marginLeft: i === 0 ? 0 : -size * 0.32 }]}>
          <Avatar name={n} image={images[i]} size={size} />
        </View>
      ))}
      {more > 0 && (
        <View style={[stack.ring, { marginLeft: -size * 0.32 }]}>
          <View style={[stack.more, { width: size, height: size, borderRadius: size / 2 }]}>
            <Text style={{ fontFamily: Fonts.bold, fontSize: size * 0.36, color: Colors.muted }}>
              +{more}
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}

const stack = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  // A ring in the page color separates overlapping faces without a shadow.
  ring: { borderWidth: 2, borderColor: Colors.ink, borderRadius: 999 },
  more: { backgroundColor: Colors.surfaceHigh, alignItems: 'center', justifyContent: 'center' },
});
