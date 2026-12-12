import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Colors, Fonts, Radius } from '@/constants/theme';

import { Curves } from './motion';
import { Text } from './text';

/** Two or more exclusive options; the blush thumb glides to the chosen one. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  compact = false,
}: {
  options: { value: T; label: string; accessibilityLabel?: string }[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  /** A small inline toggle, e.g. beside a section label. */
  compact?: boolean;
}) {
  const [width, setWidth] = useState(0);
  const index = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );
  const segment = width / options.length;
  const x = useSharedValue(0);
  useEffect(() => {
    x.set(withTiming(index * segment, Curves.move));
  }, [index, segment, x]);
  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return (
    <View
      style={[styles.track, compact && styles.compactTrack]}
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width - PAD * 2)}>
      {width > 0 && <Animated.View style={[styles.thumb, { width: segment }, thumb]} />}
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => {
              if (!active) Haptics.selectionAsync().catch(() => {});
              onChange(o.value);
            }}
            accessibilityRole="radio"
            accessibilityState={{ selected: active }}
            accessibilityLabel={o.accessibilityLabel ?? o.label}
            style={[styles.option, compact && styles.compactOption]}>
            <Text
              style={[
                styles.text,
                compact && styles.compactText,
                { color: active ? Colors.onBlush : Colors.muted },
              ]}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const PAD = 4;

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: Radius.pill,
    padding: PAD,
  },
  thumb: {
    position: 'absolute',
    top: PAD,
    bottom: PAD,
    left: PAD,
    borderRadius: Radius.pill,
    backgroundColor: Colors.blush,
  },
  option: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  text: { fontFamily: Fonts.bold, fontSize: 16 },
  compactTrack: { padding: 3 },
  compactOption: { flex: 0, minHeight: 32, paddingHorizontal: 14 },
  compactText: { fontSize: 13 },
});
