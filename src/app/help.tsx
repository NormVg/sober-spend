import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { PressableScale } from '@/components/motion';
import { Screen } from '@/components/screen';
import { Text } from '@/components/text';
import { TopBar } from '@/components/top-bar';
import { Watermark } from '@/components/watermark';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { openPage } from '@/features/settings/links';

const FAQ: { q: string; a: string }[] = [
  {
    q: 'How do I add a friend?',
    a: 'Tap the scan button at the top of People and scan their code, or show them yours from the You tab. You can also type a code by hand.',
  },
  {
    q: 'How do groups work?',
    a: 'Create one in Groups and share its code: anyone who scans it joins. Each expense in a group is split between the members you pick.',
  },
  {
    q: 'How is “who owes whom” worked out?',
    a: 'Sober Spend keeps one balance per person. It adds up every group you share and every expense between the two of you, so you settle one amount with each person.',
  },
  {
    q: 'Does Settle up send money?',
    a: 'It records a payment so both balances update. If your friend has added a UPI ID, it can also open your UPI app to pay them. Otherwise, pay by cash, UPI or bank transfer, then record it.',
  },
  {
    q: 'Can I split unequally?',
    a: 'Yes. When you add an expense, switch “Between” from Equally to Exact and type the shares you know. Anyone left blank splits what’s left. Shares must add up to the total.',
  },
  {
    q: 'How do I edit or delete an expense?',
    a: 'Open the expense and tap Edit expense or Delete expense. Only the person who added it can change it, and the change shows for everyone in it.',
  },
  {
    q: 'How do I remove a friend or leave a group?',
    a: 'Open the person or group and tap Remove or Leave group at the bottom. Settle up first, so every balance still adds up.',
  },
  {
    q: 'What does the currency setting change?',
    a: 'Only how amounts are shown on this phone (₹ or $). It doesn’t convert anything, and your friends see their own choice.',
  },
  {
    q: 'What is the AI apps connector?',
    a: 'It lets Claude or ChatGPT read your tab and add expenses for you, after you sign in from that app and approve it. You can disconnect it in the AI app at any time.',
  },
  {
    q: 'Who can see my expenses?',
    a: 'Only the people in each expense, or in its group. Your personal expenses and your email stay private.',
  },
];

/** Help: the questions people actually ask, one tap to open each answer. */
export default function HelpScreen() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <Screen>
      <TopBar back />
      <ScrollView contentContainerStyle={styles.content}>
        <View>
          <Text variant="title" accessibilityRole="header" style={styles.title}>
            Help
          </Text>
          {FAQ.map((item, i) => {
            const isOpen = open === i;
            return (
              <PressableScale
                key={item.q}
                scaleTo={0.99}
                onPress={() => setOpen(isOpen ? null : i)}
                accessibilityRole="button"
                accessibilityState={{ expanded: isOpen }}
                accessibilityLabel={item.q}
                style={styles.item}>
                <View style={styles.question}>
                  <Text style={styles.q}>{item.q}</Text>
                  <Icon name="down" size={16} color={isOpen ? Colors.blush : Colors.faint} />
                </View>
                {isOpen ? <Text style={styles.a}>{item.a}</Text> : null}
              </PressableScale>
            );
          })}
          <Text variant="meta" style={styles.more}>
            More on your data in the{' '}
            <Text variant="meta" style={styles.link} onPress={() => void openPage('privacy')}>
              privacy policy
            </Text>
            .
          </Text>
        </View>
        <Watermark />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: Spacing.four,
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  title: { marginTop: Spacing.two, marginBottom: Spacing.three },
  item: {
    paddingVertical: Spacing.three,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.hairline,
    gap: Spacing.two,
  },
  question: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  q: { flex: 1, fontFamily: Fonts.semibold, fontSize: 16, lineHeight: 22, color: Colors.text },
  a: { fontSize: 15, lineHeight: 22, color: Colors.muted },
  more: { marginTop: Spacing.four },
  link: { color: Colors.blush, textDecorationLine: 'underline' },
});
