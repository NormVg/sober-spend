import Constants from 'expo-constants';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Logo } from '@/components/logo';
import { Screen } from '@/components/screen';
import { Text } from '@/components/text';
import { TopBar, Wordmark } from '@/components/top-bar';
import { Watermark } from '@/components/watermark';
import { Colors, Fonts, Spacing } from '@/constants/theme';

/** About: what Sober Spend is, in a few honest lines, and which version this is. */
export default function AboutScreen() {
  return (
    <Screen>
      <TopBar back />
      <ScrollView contentContainerStyle={styles.content}>
        <View>
          <View style={styles.mark}>
            <Logo size={88} />
            <Wordmark size={36} tracking={-1.2} />
          </View>
          <Text style={styles.lead}>
            Track your spending, and split bills with friends without the awkward maths.
          </Text>
          <Text style={styles.body}>
            Add what you spend, alone or with friends. Your own month stays in view, day by day, and
            when you share a bill Sober Spend keeps one running balance with each person across
            every group.
          </Text>
          <Text style={styles.body}>
            When money changes hands, record it and you’re square. No ads, no tracking, and your
            data is never sold. Friends see only what you share with them.
          </Text>
          <View style={styles.facts}>
            <Fact label="Version" value={Constants.expoConfig?.version ?? '—'} />
            <Fact label="Made by" value="TaoHQ" />
          </View>
        </View>
        <Watermark />
      </ScrollView>
    </Screen>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.fact}>
      <Text variant="label">{label}</Text>
      <Text variant="bodyStrong">{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: Spacing.four,
    gap: Spacing.three,
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  mark: { marginTop: Spacing.three, marginBottom: Spacing.two, gap: Spacing.three },
  lead: { fontFamily: Fonts.bold, fontSize: 22, lineHeight: 29, color: Colors.text },
  body: { fontSize: 16, lineHeight: 24, color: Colors.muted },
  facts: {
    marginTop: Spacing.three,
    paddingTop: Spacing.three,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.hairline,
    flexDirection: 'row',
    gap: Spacing.five,
  },
  fact: { gap: 2 },
});
