import * as Clipboard from 'expo-clipboard';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { useLedger } from '@/api';
import { Button } from '@/components/button';
import { Icon, type IconName } from '@/components/icon';
import { LogoLoader } from '@/components/logo-loader';
import { SwapIcon, hintIn, useBriefly } from '@/components/micro';
import { PressableScale, riseIn } from '@/components/motion';
import { Screen } from '@/components/screen';
import { SectionLabel } from '@/components/section-label';
import { Text } from '@/components/text';
import { showToast } from '@/components/toast';
import { TopBar } from '@/components/top-bar';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { peopleBalances } from '@/domain/views';
import { MCP_URL, addToChatGpt, addToClaude, copyConnectorAddress } from '@/features/ai/connect';
import { demoReply } from '@/features/ai/demo-reply';
import { useCurrency } from '@/features/settings/currency';

type Prompt = { icon: IconName; say: string; does: string };

/** Things to ask, grouped by what you want from it. Each one works with the connector's tools. */
const PROMPTS: { label: string; items: Prompt[] }[] = [
  {
    label: 'Know where you stand',
    items: [
      { icon: 'person', say: 'Who owes me, and how much?', does: 'Reads your balances' },
      { icon: 'food', say: 'What did I spend on food this month?', does: 'Adds up one kind' },
      { icon: 'group', say: 'How much has the Goa trip cost me so far?', does: 'Reads one group' },
    ],
  },
  {
    label: 'Add things without typing',
    items: [
      {
        icon: 'photos',
        say: 'Split this bill with Piyush and Ankit. I paid.',
        does: 'Attach a photo of the bill: it reads it and splits it three ways',
      },
      {
        icon: 'tab',
        say: 'Dinner was ₹2,400. Ankit had the ₹900 steak; split the rest.',
        does: 'Sets one share exactly, splits the rest equally',
      },
      {
        icon: 'copy',
        say: 'Here are my bank messages from today. Add the spends.',
        does: 'Paste the messages: each becomes an expense',
      },
      {
        icon: 'settle',
        say: 'I lent Piyush ₹3,000 for his bike.',
        does: 'Records money you gave, not spending',
      },
    ],
  },
  {
    label: 'Let it do the awkward part',
    items: [
      {
        icon: 'bell',
        say: 'Write Piyush a friendly reminder for what he owes.',
        does: 'Writes it with the real amount',
      },
      {
        icon: 'settle',
        say: 'How do we settle the Goa trip in the fewest payments?',
        does: 'Works out who pays whom',
      },
      { icon: 'invite', say: 'Send me my friend link.', does: 'Gets your link to share' },
    ],
  },
];

/**
 * Your tab inside Claude or ChatGPT. Opens with a demo answered from your own balances, then
 * how to add it, then things worth asking, and plainly what it can and can't see.
 */
export default function AiScreen() {
  const currency = useCurrency();
  const { data: ledger } = useLedger();
  const reply = ledger
    ? demoReply(peopleBalances(ledger), currency.code)
    : 'Piyush owes you ₹1,200. Want me to write him a reminder?';

  return (
    <Screen>
      <TopBar back />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.head}>
          <Text variant="title" accessibilityRole="header">
            Ask Claude or ChatGPT
          </Text>
          <Text variant="meta">
            Your tab, inside the chat you already use. Ask in your own words: it answers from your
            real numbers, and adds and splits for you.
          </Text>
        </View>

        <DemoChat reply={reply} />

        <View style={styles.actions}>
          <Button label="Add to Claude" onPress={addToClaude} />
          <Button label="Add to ChatGPT" variant="secondary" onPress={() => void addToChatGpt()} />
          <PressableScale
            onPress={() => void copyConnectorAddress()}
            accessibilityRole="button"
            accessibilityLabel="Copy the connector address for other AI apps"
            style={styles.other}>
            <Icon name="copy" size={16} color={Colors.muted} />
            <Text variant="meta" numberOfLines={1} style={styles.flex}>
              Other AI apps: copy {MCP_URL.replace(/^https:\/\//, '')}
            </Text>
          </PressableScale>
        </View>

        <SectionLabel>How it works</SectionLabel>
        <View style={styles.steps}>
          {[
            'Add it to Claude or ChatGPT.',
            'Sign in with Google, and choose whether it can add things or only read.',
            'Ask in your own words.',
          ].map((step, i) => (
            <View key={step} style={styles.step}>
              <View style={styles.stepNumber}>
                <Text variant="label" color="text">
                  {i + 1}
                </Text>
              </View>
              <Text style={styles.flex}>{step}</Text>
            </View>
          ))}
        </View>

        {PROMPTS.map((section) => (
          <View key={section.label}>
            <SectionLabel>{section.label}</SectionLabel>
            <View style={styles.prompts}>
              {section.items.map((p) => (
                <PromptCard key={p.say} prompt={p} />
              ))}
            </View>
          </View>
        ))}

        <SectionLabel>What it can see</SectionLabel>
        <Text variant="meta" style={styles.fine}>
          Your expenses, balances, groups and friends. Never your budget or wishlist. It adds,
          records payments or deletes only if you allowed that when signing in. To disconnect,
          remove Sober Spend in Claude’s or ChatGPT’s settings.
        </Text>
      </ScrollView>
    </Screen>
  );
}

/** "Who owes me?" asked, the logo thinking for a beat, then the answer from your balances. */
function DemoChat({ reply }: { reply: string }) {
  const reduced = useReducedMotion();
  const [answered, setAnswered] = useState(reduced);
  useEffect(() => {
    if (answered) return;
    const id = setTimeout(() => setAnswered(true), 1300);
    return () => clearTimeout(id);
  }, [answered]);

  return (
    <View style={styles.chat}>
      <Animated.View entering={riseIn(120)} style={styles.asked}>
        <Text style={styles.askedText}>Who owes me?</Text>
      </Animated.View>
      <View style={styles.answerRow}>
        {answered ? (
          <Animated.View entering={hintIn()} style={styles.answer}>
            <Text>{reply}</Text>
          </Animated.View>
        ) : (
          <Animated.View entering={hintIn(380)}>
            <LogoLoader size={36} label="Thinking" />
          </Animated.View>
        )}
      </View>
      <Text variant="meta" color="faint" style={styles.chatNote}>
        Answered from your real balances. Only you see this.
      </Text>
    </View>
  );
}

/** A thing to ask: tap to copy it, then paste it in the chat. */
function PromptCard({ prompt }: { prompt: Prompt }) {
  const [copied, flash] = useBriefly();
  return (
    <PressableScale
      scaleTo={0.98}
      onPress={async () => {
        await Clipboard.setStringAsync(prompt.say);
        flash();
        showToast('Copied: paste it in the chat');
      }}
      accessibilityRole="button"
      accessibilityLabel={`Copy: ${prompt.say}`}
      style={styles.prompt}>
      <Icon name={prompt.icon} size={20} color={Colors.muted} />
      <View style={styles.flex}>
        <Text variant="bodyStrong">“{prompt.say}”</Text>
        <Text variant="meta">{prompt.does}</Text>
      </View>
      <SwapIcon from="copy" to="check" swapped={copied} size={18} color={Colors.faint} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: Spacing.six },
  head: { paddingHorizontal: Spacing.four, gap: Spacing.two, paddingTop: Spacing.two },
  flex: { flex: 1 },
  chat: {
    marginHorizontal: Spacing.four,
    marginTop: Spacing.four,
    padding: Spacing.three,
    gap: Spacing.three,
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
    backgroundColor: Colors.surface,
  },
  asked: {
    alignSelf: 'flex-end',
    backgroundColor: Colors.blush,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
  },
  askedText: { color: Colors.onBlush },
  answerRow: { minHeight: 44, justifyContent: 'center' },
  answer: {
    alignSelf: 'flex-start',
    maxWidth: '88%',
    backgroundColor: Colors.surfaceHigh,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
  },
  chatNote: { textAlign: 'center' },
  actions: { paddingHorizontal: Spacing.four, paddingTop: Spacing.four, gap: Spacing.two },
  other: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 44,
    justifyContent: 'center',
  },
  steps: { paddingHorizontal: Spacing.four, paddingTop: Spacing.two, gap: Spacing.three },
  step: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  stepNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.rule,
  },
  prompts: { paddingHorizontal: Spacing.four, paddingTop: Spacing.two, gap: Spacing.two },
  prompt: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    minHeight: 44,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    backgroundColor: Colors.surface,
  },
  fine: { paddingHorizontal: Spacing.four, paddingTop: Spacing.two },
});
