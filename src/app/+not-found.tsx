import { router } from 'expo-router';

import { EmptyState, Screen } from '@/components/screen';
import { TopBar } from '@/components/top-bar';

/** A link that leads nowhere — usually an old or mistyped code. Send people somewhere useful. */
export default function NotFoundScreen() {
  return (
    <Screen>
      <TopBar back />
      <EmptyState
        art={[
          { icon: 'scan', color: '#9A8990' },
          { icon: 'tab', color: '#FFD3DE' },
          { icon: 'scan', color: '#9A8990' },
        ]}
        title="Nothing at this link"
        body="It may be an old or mistyped link. Scan the person’s or group’s code again, or head home."
        primary={{ label: 'Go home', icon: 'home', onPress: () => router.replace('/') }}
        secondary={{ label: 'Scan a code', icon: 'scan', onPress: () => router.push('/scan') }}
      />
    </Screen>
  );
}
