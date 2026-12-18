import { TabList, TabSlot, TabTrigger, Tabs } from 'expo-router/ui';
import { StyleSheet } from 'react-native';

import { ScanButton, TabBar, TabButton } from '@/components/tab-bar';
import { Colors } from '@/constants/theme';
import { useDesktop } from '@/lib/use-desktop';

export default function TabsLayout() {
  // Desktop web: the sidebar (DesktopShell) navigates; the tab bar stays mounted but hidden,
  // since its triggers are what declare the tabs.
  const desktop = useDesktop();
  return (
    <Tabs style={styles.root}>
      <TabSlot style={styles.slot} />
      <TabList asChild style={desktop ? styles.hidden : undefined}>
        <TabBar>
          <TabTrigger name="index" href="/" asChild>
            <TabButton label="Home" icon="home" />
          </TabTrigger>
          <TabTrigger name="people" href="/people" asChild>
            <TabButton label="People" icon="person" />
          </TabTrigger>
          <TabTrigger name="groups" href="/groups" asChild>
            <TabButton label="Groups" icon="group" />
          </TabTrigger>
          <TabTrigger name="you" href="/you" asChild>
            <TabButton label="You" icon="qr" />
          </TabTrigger>
        </TabBar>
      </TabList>
      {!desktop && <ScanButton />}
    </Tabs>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.ink },
  slot: { flex: 1 },
  hidden: { display: 'none' },
});
