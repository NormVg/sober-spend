/**
 * Joining: who may change a group's "ask before people join" switch, and the words for the
 * confirm step and its outcomes. Shared by the phone app, the web app and the server, so the
 * same code reads the same way everywhere.
 */
import type { ConnectPreview, Group, UserId } from './types';

/**
 * The person who made the group decides whether it asks first. Once they're gone from it
 * (they left, or deleted their account), anyone still in it may.
 */
export function canChangeJoinSetting(
  group: Pick<Group, 'createdBy' | 'memberIds'>,
  userId: UserId,
): boolean {
  if (!group.memberIds.includes(userId)) return false;
  return group.createdBy === userId || !group.memberIds.includes(group.createdBy);
}

const first = (name: string) => name.trim().split(/\s+/)[0] || name;

/**
 * Who's in a group, in one line: "Just Vishul", "Vishul and Asha", "Vishul, Asha and Ravi",
 * and past three, "Vishul, Asha and 3 others". `names` are the first few, in order;
 * `total` counts everyone.
 */
export function peopleLine(names: string[], total: number): string {
  const shown = names.map(first);
  if (total <= 0 || shown.length === 0) return 'No one’s in it yet';
  if (total === 1) return `Just ${shown[0]}`;
  if (total <= 3 && shown.length >= total) {
    const all = shown.slice(0, total);
    return `${all.slice(0, -1).join(', ')} and ${all[all.length - 1]}`;
  }
  const named = shown.slice(0, 2);
  const others = total - named.length;
  return `${named.join(', ')} and ${others} ${others === 1 ? 'other' : 'others'}`;
}

/** What the confirm step's main button does. */
export type PreviewAction = 'add' | 'join' | 'ask' | 'open' | 'done';

/** The confirm step's words: what this code leads to, and the one thing to do about it. */
export function previewWords(p: ConnectPreview): {
  title: string;
  line: string;
  action: PreviewAction;
  label: string;
} {
  if (p.kind === 'friend') {
    const name = first(p.user.name);
    return p.already
      ? {
          title: `You and ${name} are already friends`,
          line: 'Open their page to split a bill or settle up.',
          action: 'open',
          label: 'Open',
        }
      : {
          title: `Add ${name} as a friend?`,
          line: 'You’ll be able to split bills and settle up with each other.',
          action: 'add',
          label: 'Add friend',
        };
  }
  const { name, memberCount, people } = p.group;
  if (p.already)
    return {
      title: `You’re already in ${name}`,
      line: 'Open it to add an expense or see where you stand.',
      action: 'open',
      label: 'Open',
    };
  if (p.requested)
    return {
      title: 'Request sent',
      line: 'You’ll get a notification when someone lets you in.',
      action: 'done',
      label: 'Done',
    };
  if (p.askFirst)
    return {
      title: `Join ${name}?`,
      line: 'Someone in the group lets you in.',
      action: 'ask',
      label: 'Ask to join',
    };
  return {
    title: `Join ${name}?`,
    line: peopleLine(
      people.map((x) => x.name),
      memberCount,
    ),
    action: 'join',
    label: 'Join group',
  };
}

/** The words on the screen after it worked. */
export const successWords = {
  friendAdded: (name: string) => ({
    title: `You and ${first(name)} are connected`,
    line: 'Split anything with them now. Your balance shows on People.',
    primary: `Split a bill with ${first(name)}`,
    secondary: 'Done',
  }),
  joined: (group: string) => ({
    title: `You’re in ${group}`,
    primary: 'Add an expense',
    secondary: 'Done',
  }),
  requestSent: (group: string) => ({
    title: 'Request sent',
    line: `You’ll get a notification when someone in ${group} lets you in.`,
    primary: 'Done',
  }),
  groupReady: (group: string) => ({
    title: `${group} is ready`,
    line: 'Share its code and friends join by scanning it.',
    primary: 'Share the group code',
    secondary: 'Add an expense',
  }),
};
