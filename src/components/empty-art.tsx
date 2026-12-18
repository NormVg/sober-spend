import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Colors } from '@/constants/theme';

import { Icon } from './icon';
import { riseIn } from './motion';

/**
 * The picture over an empty or dead-end page, one per kind of place, so each page says what
 * belongs there at a glance. All are drawn from the same paper: surface cards, faint lines,
 * one lit thing in blush.
 */
export type Scene = 'people' | 'group' | 'notes' | 'wish' | 'calendar' | 'torn' | 'code';

export function EmptyArt({ scene }: { scene: Scene }) {
  return (
    <View style={styles.box} accessible={false}>
      {SCENES[scene]()}
    </View>
  );
}

const In = ({ i, style, children }: { i: number; style?: object; children?: React.ReactNode }) => (
  <Animated.View entering={riseIn(60 + i * 50)} style={style}>
    {children}
  </Animated.View>
);

const Face = ({ size = 44 }: { size?: number }) => (
  <View style={[styles.face, { width: size, height: size, borderRadius: size / 2 }]}>
    <Icon name="person" size={size * 0.45} color={Colors.muted} />
  </View>
);

const OpenSeat = ({ size = 44 }: { size?: number }) => (
  <View style={[styles.open, { width: size, height: size, borderRadius: size / 2 }]}>
    <Icon name="plus" size={size * 0.4} color={Colors.blush} />
  </View>
);

const Line = ({ w, lit = false }: { w: number; lit?: boolean }) => (
  <View style={[styles.line, { width: w }, lit && styles.lit]} />
);

const SCENES: Record<Scene, () => React.ReactNode> = {
  // You, a dotted line, and the seat a friend will take.
  people: () => (
    <View style={styles.row}>
      <In i={0}>
        <Face />
      </In>
      <In i={1} style={styles.dots}>
        {[0, 1, 2, 3].map((d) => (
          <View key={d} style={styles.dot} />
        ))}
      </In>
      <In i={2}>
        <OpenSeat />
      </In>
    </View>
  ),
  // A table with two people at it and two seats still free.
  group: () => (
    <View style={styles.center}>
      <In i={0} style={styles.table} />
      <In i={1} style={[styles.seat, { top: 6, left: 34 }]}>
        <Face size={34} />
      </In>
      <In i={2} style={[styles.seat, { top: 6, right: 34 }]}>
        <OpenSeat size={34} />
      </In>
      <In i={3} style={[styles.seat, { bottom: 6, left: 34 }]}>
        <OpenSeat size={34} />
      </In>
      <In i={4} style={[styles.seat, { bottom: 6, right: 34 }]}>
        <Face size={34} />
      </In>
    </View>
  ),
  // Slips stacked like a log, the newest on top and lit.
  notes: () => (
    <View style={styles.stack}>
      {[0, 1, 2].map((n) => (
        <In key={n} i={n} style={[styles.slip, { opacity: 1 - n * 0.3, width: 150 - n * 14 }]}>
          <View style={[styles.pin, n === 0 && styles.lit]} />
          <Line w={70 - n * 10} />
        </In>
      ))}
    </View>
  ),
  // A price tag on a string, the price still blank.
  wish: () => (
    <View style={styles.center}>
      <In i={0} style={styles.tag}>
        <View style={styles.hole} />
        <View style={styles.tagWords}>
          <Line w={56} />
          <View style={styles.price} />
        </View>
      </In>
    </View>
  ),
  // A month, one day ringed: when the next renewal lands.
  calendar: () => (
    <View style={styles.center}>
      <In i={0} style={styles.month}>
        <View style={styles.monthTop} />
        <View style={styles.grid}>
          {Array.from({ length: 12 }, (_, d) => (
            <View key={d} style={[styles.day, d === 6 && styles.ringed]} />
          ))}
        </View>
      </In>
    </View>
  ),
  // A slip torn in two: something that was here is gone.
  torn: () => (
    <View style={styles.row}>
      <In i={0} style={[styles.half, styles.leftHalf]}>
        <Line w={34} />
        <Line w={24} />
      </In>
      <In i={1} style={[styles.half, styles.rightHalf]}>
        <Line w={30} />
        <View style={[styles.line, styles.lit, { width: 20, alignSelf: 'flex-end' }]} />
      </In>
    </View>
  ),
  // A scanner frame with nothing in it.
  code: () => (
    <View style={styles.center}>
      <In i={0} style={styles.frame}>
        <View style={[styles.corner, { top: 0, left: 0, borderTopWidth: 3, borderLeftWidth: 3 }]} />
        <View
          style={[styles.corner, { top: 0, right: 0, borderTopWidth: 3, borderRightWidth: 3 }]}
        />
        <View
          style={[styles.corner, { bottom: 0, left: 0, borderBottomWidth: 3, borderLeftWidth: 3 }]}
        />
        <View
          style={[
            styles.corner,
            { bottom: 0, right: 0, borderBottomWidth: 3, borderRightWidth: 3 },
          ]}
        />
        <Icon name="qr" size={34} color={Colors.faint} />
      </In>
    </View>
  ),
};

const styles = StyleSheet.create({
  box: { width: 176, height: 112, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  center: { width: 176, height: 112, alignItems: 'center', justifyContent: 'center' },
  face: { backgroundColor: Colors.surfaceHigh, alignItems: 'center', justifyContent: 'center' },
  open: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Colors.blush,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dots: { flexDirection: 'row', gap: 5 },
  dot: { width: 4, height: 4, borderRadius: 2, backgroundColor: Colors.faint },
  table: {
    width: 64,
    height: 36,
    borderRadius: 12,
    borderCurve: 'continuous',
    backgroundColor: Colors.surface,
  },
  seat: { position: 'absolute' },
  stack: { gap: 8, alignItems: 'center' },
  slip: {
    height: 26,
    borderRadius: 8,
    borderCurve: 'continuous',
    backgroundColor: Colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
  },
  pin: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.faint },
  line: { height: 4, borderRadius: 2, backgroundColor: Colors.faint, opacity: 0.7 },
  lit: { backgroundColor: Colors.blush, opacity: 1 },
  tag: {
    width: 120,
    height: 64,
    borderRadius: 12,
    borderCurve: 'continuous',
    backgroundColor: Colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    gap: 14,
    transform: [{ rotate: '-8deg' }],
  },
  hole: { width: 10, height: 10, borderRadius: 5, backgroundColor: Colors.ink },
  tagWords: { gap: 10 },
  price: {
    width: 44,
    height: 10,
    borderRadius: 5,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Colors.blush,
  },
  month: {
    width: 104,
    borderRadius: 12,
    borderCurve: 'continuous',
    backgroundColor: Colors.surface,
    overflow: 'hidden',
  },
  monthTop: { height: 10, backgroundColor: Colors.rule },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, padding: 10 },
  day: { width: 15, height: 15, borderRadius: 4, backgroundColor: Colors.surfaceHigh },
  ringed: { backgroundColor: 'transparent', borderWidth: 2, borderColor: Colors.blush },
  half: {
    width: 56,
    height: 76,
    backgroundColor: Colors.surface,
    padding: 10,
    gap: 8,
    justifyContent: 'center',
  },
  leftHalf: {
    borderTopLeftRadius: 8,
    borderBottomLeftRadius: 8,
    transform: [{ rotate: '-7deg' }, { translateY: 4 }],
  },
  rightHalf: {
    borderTopRightRadius: 8,
    borderBottomRightRadius: 8,
    transform: [{ rotate: '6deg' }, { translateY: -4 }],
  },
  frame: { width: 84, height: 84, alignItems: 'center', justifyContent: 'center' },
  corner: { position: 'absolute', width: 20, height: 20, borderColor: Colors.blush },
});
