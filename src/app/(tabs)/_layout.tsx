import { TabList, TabSlot, TabTrigger, Tabs } from 'expo-router/ui';
import { StyleSheet } from 'react-native';

import { AddButton, TabBar, TabButton } from '@/components/tab-bar';
import { Colors } from '@/constants/theme';

export default function TabsLayout() {
  return (
    <Tabs style={styles.root}>
      <TabSlot style={styles.slot} />
      <TabList asChild>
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
      <AddButton />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.ink },
  slot: { flex: 1 },
});
