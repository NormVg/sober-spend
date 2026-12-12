import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Line, Path } from 'react-native-svg';

import { Colors, Radius, Spacing } from '@/constants/theme';

const TOOTH = 14;
const TOOTH_DEPTH = 7;

/**
 * Paper for an expense: a slip with a torn, zig-zag bottom edge. The app's paper family —
 * the Pass is the ticket for people and groups, the Receipt is the slip for money.
 */
export function Receipt({
  children,
  color = Colors.surface,
}: {
  children: ReactNode;
  color?: string;
}) {
  return (
    <View>
      <View style={[styles.paper, { backgroundColor: color }]}>{children}</View>
      <TornEdge color={color} />
    </View>
  );
}

function TornEdge({ color }: { color: string }) {
  const [width, setWidth] = useState(0);
  const teeth = Math.max(1, Math.round(width / TOOTH));
  const step = width / teeth;
  let d = `M0 0`;
  for (let i = 0; i < teeth; i++)
    d += ` L${i * step + step / 2} ${TOOTH_DEPTH} L${(i + 1) * step} 0`;
  d += ' Z';
  return (
    <View style={{ height: TOOTH_DEPTH }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 && (
        <Svg width={width} height={TOOTH_DEPTH}>
          <Path d={d} fill={color} />
        </Svg>
      )}
    </View>
  );
}

/** A dashed tear line across the paper, between the header and the lines. */
export function Perforation() {
  return (
    <View style={styles.perforation}>
      <Dots dash={6} gap={5} color={Colors.faint} />
    </View>
  );
}

/** "Riya ·········· 300": a name, dotted leaders, the amount — how receipts align money. */
export function LeaderLine({ left, right }: { left: ReactNode; right: ReactNode }) {
  return (
    <View style={styles.leader}>
      {left}
      <View style={styles.dots}>
        <Dots dash={1} gap={5} color={Colors.faint} />
      </View>
      {right}
    </View>
  );
}

function Dots({ dash, gap, color }: { dash: number; gap: number; color: string }) {
  return (
    <Svg width="100%" height={2}>
      <Line
        x1={1}
        y1={1}
        x2="100%"
        y2={1}
        stroke={color}
        strokeWidth={2}
        strokeDasharray={`${dash} ${gap}`}
        strokeLinecap="round"
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
  paper: {
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
    borderCurve: 'continuous',
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.four,
    paddingBottom: Spacing.three,
  },
  perforation: { marginVertical: Spacing.three, marginHorizontal: -Spacing.two },
  leader: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.two },
  dots: { flex: 1, alignSelf: 'center', marginTop: 8, opacity: 0.9 },
});
