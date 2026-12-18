import { router, useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  ApiError,
  useCodePreview,
  useConnect,
  useLedger,
  type ConnectPreview,
  type ConnectResult,
} from '@/api';
import { Avatar, AvatarStack } from '@/components/avatar';
import { Button } from '@/components/button';
import { showError } from '@/components/dialog';
import { riseIn } from '@/components/motion';
import { EmptyState, ErrorState, Loading } from '@/components/screen';
import { SheetHeader } from '@/components/sheet-header';
import { FooterPair, StickyFooter, footerSecondary } from '@/components/sticky-footer';
import { Success } from '@/components/success';
import { Text } from '@/components/text';
import { Colors, Spacing } from '@/constants/theme';
import { previewWords, successWords } from '@/domain/joining';
import type { Ledger } from '@/domain/types';
import { goBack } from '@/lib/navigation';
import { parseConnectPayload } from '@/lib/qr-payload';

/**
 * The confirm step for a friend's or a group's code, wherever it came from: a scan, a typed
 * code, or a link opened from the camera (soberspend://connect/<code>, /app/connect/<code>).
 * It shows who or what the code leads to, and nothing connects until the person says so.
 * What happened then takes the screen: the success mark, or "Request sent".
 */
export default function ConnectScreen() {
  const params = useLocalSearchParams<{ code: string }>();
  const code = params.code ? parseConnectPayload(params.code) : null;
  const preview = useCodePreview(code);
  const { data: ledger } = useLedger();
  const connect = useConnect();
  const [outcome, setOutcome] = useState<ConnectResult | null>(null);

  if (outcome && preview.data && ledger)
    return <Outcome outcome={outcome} preview={preview.data} ledger={ledger} />;

  if (!code)
    return (
      <Shell title="Connect">
        <EmptyState
          art={[
            { icon: 'scan', color: Colors.faint },
            { icon: 'qr', color: Colors.muted },
            { icon: 'scan', color: Colors.faint },
          ]}
          title="That isn’t a Sober Spend code"
          body="Codes look like U-7KQ2MX or G-FLAT4B."
          primary={{ label: 'Scan a code', icon: 'scan', onPress: () => router.replace('/scan') }}
        />
      </Shell>
    );

  if (preview.isPending || !ledger)
    return (
      <Shell title={code.startsWith('U-') ? 'Add a friend' : 'Join a group'}>
        <Loading rows={2} />
      </Shell>
    );

  if (preview.error) {
    const error = preview.error;
    // A code that leads nowhere won't on a second try; a lost connection might.
    const retryable =
      !(error instanceof ApiError) || ['network', 'server', 'rate_limited'].includes(error.code);
    return (
      <Shell title={code.startsWith('U-') ? 'Add a friend' : 'Join a group'}>
        {retryable ? (
          <ErrorState error={error} onRetry={() => void preview.refetch()} />
        ) : (
          <EmptyState
            art={[
              { icon: 'scan', color: Colors.faint },
              { icon: 'qr', color: Colors.muted },
              { icon: 'scan', color: Colors.faint },
            ]}
            title="Couldn’t open this code"
            body={error.message}
            primary={{
              label: 'Scan another code',
              icon: 'scan',
              onPress: () => router.replace('/scan'),
            }}
          />
        )}
      </Shell>
    );
  }

  const p = preview.data;
  const words = previewWords(p);

  const act = () => {
    if (words.action === 'done') return goBack();
    if (words.action === 'open') {
      if (p.kind === 'friend') return router.replace(`/person/${p.user.id}`);
      const mine = ledger.groups.find((g) => g.inviteCode === code);
      return mine ? router.replace(`/group/${mine.id}`) : router.replace('/groups');
    }
    connect.mutate(
      { code, request: words.action === 'ask' },
      {
        onSuccess: setOutcome,
        onError: (e) =>
          showError(
            p.kind === 'friend'
              ? `Couldn’t add ${p.user.name}`
              : words.action === 'ask'
                ? 'Couldn’t send the request'
                : `Couldn’t join ${p.group.name}`,
            e.message,
          ),
      },
    );
  };

  return (
    <Shell title={p.kind === 'friend' ? 'Add a friend' : 'Join a group'}>
      <View style={styles.middle}>
        <Animated.View entering={riseIn(0)}>
          {p.kind === 'friend' ? (
            <Avatar name={p.user.name} image={p.user.image} size={96} />
          ) : (
            <AvatarStack
              names={p.group.people.map((x) => x.name)}
              images={p.group.people.map((x) => x.image)}
              size={64}
            />
          )}
        </Animated.View>
        <Animated.View entering={riseIn(60)} style={styles.words}>
          <Text variant="title" style={styles.center} accessibilityRole="header">
            {words.title}
          </Text>
          <Text variant="body" color="muted" style={styles.center}>
            {words.line}
          </Text>
        </Animated.View>
      </View>
      <StickyFooter>
        {words.action === 'done' ? (
          <Button label={words.label} onPress={act} />
        ) : (
          <FooterPair
            secondary={
              <Button
                label="Not now"
                variant="ghost"
                style={footerSecondary}
                onPress={() => goBack()}
              />
            }>
            <Button
              label={words.label}
              onPress={act}
              loading={connect.isPending}
              loadingLabel={words.action === 'ask' ? 'Sending…' : 'Connecting…'}
            />
          </FooterPair>
        )}
      </StickyFooter>
    </Shell>
  );
}

function Shell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.sheet}>
      <SheetHeader title={title} />
      {children}
    </View>
  );
}

/** What connecting did, on the success screen. It plays its own sound and haptic. */
function Outcome({
  outcome,
  preview,
  ledger,
}: {
  outcome: ConnectResult;
  preview: ConnectPreview;
  ledger: Ledger;
}) {
  const insets = useSafeAreaInsets();
  const me = { name: ledger.me.name, image: ledger.me.image };
  const faces = preview.kind === 'group' ? preview.group.people : [];

  let body: ReactNode;
  if (outcome.kind === 'friend') {
    const w = successWords.friendAdded(outcome.user.name);
    body = (
      <Success
        mark={{ kind: 'people', a: me, b: { name: outcome.user.name, image: outcome.user.image } }}
        title={w.title}
        line={w.line}
        primary={{
          label: w.primary,
          onPress: () =>
            router.replace({ pathname: '/expense/new', params: { friendId: outcome.user.id } }),
        }}
        secondary={{ label: w.secondary, onPress: () => goBack() }}
      />
    );
  } else if (outcome.kind === 'group') {
    const w = successWords.joined(outcome.group.name);
    body = (
      <Success
        mark={{ kind: 'group', members: [...faces, me] }}
        title={w.title}
        primary={{
          label: w.primary,
          onPress: () =>
            router.replace({ pathname: '/expense/new', params: { groupId: outcome.group.id } }),
        }}
        secondary={{ label: w.secondary, onPress: () => goBack() }}
      />
    );
  } else {
    const w = successWords.requestSent(outcome.group.name);
    body = (
      <Success
        mark={{ kind: 'group', members: faces }}
        title={w.title}
        line={w.line}
        primary={{ label: w.primary, onPress: () => goBack() }}
      />
    );
  }

  return (
    <View style={[styles.sheet, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      {body}
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1, backgroundColor: Colors.ink },
  middle: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.four,
    paddingHorizontal: Spacing.four,
  },
  words: { alignItems: 'center', gap: Spacing.two, maxWidth: 340 },
  center: { textAlign: 'center' },
});
