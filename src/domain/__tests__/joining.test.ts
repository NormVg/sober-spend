import { canChangeJoinSetting, peopleLine, previewWords, successWords } from '../joining';
import type { ConnectPreview } from '../types';

const group = (over: Partial<Extract<ConnectPreview, { kind: 'group' }>> = {}): ConnectPreview => ({
  kind: 'group',
  group: {
    name: 'Goa trip',
    memberCount: 5,
    people: [
      { name: 'Vishul Rao', image: null },
      { name: 'Asha Iyer', image: null },
      { name: 'Ravi K', image: null },
    ],
  },
  already: false,
  askFirst: false,
  requested: false,
  ...over,
});

describe('who’s in a group, in one line', () => {
  it('names one, two or three people', () => {
    expect(peopleLine(['Vishul Rao'], 1)).toBe('Just Vishul');
    expect(peopleLine(['Vishul Rao', 'Asha Iyer'], 2)).toBe('Vishul and Asha');
    expect(peopleLine(['Vishul Rao', 'Asha Iyer', 'Ravi K'], 3)).toBe('Vishul, Asha and Ravi');
  });

  it('counts the rest past three', () => {
    expect(peopleLine(['Vishul', 'Asha', 'Ravi'], 5)).toBe('Vishul, Asha and 3 others');
    expect(peopleLine(['Vishul', 'Asha', 'Ravi'], 4)).toBe('Vishul, Asha and 2 others');
  });

  it('says so when no one is named', () => {
    expect(peopleLine([], 0)).toBe('No one’s in it yet');
  });
});

describe('the confirm step', () => {
  it('asks before adding a friend, or opens one you have', () => {
    const user = { id: 'u1', name: 'Piyush Shah', code: 'U-PIYU22' };
    expect(previewWords({ kind: 'friend', user, already: false })).toEqual({
      title: 'Add Piyush as a friend?',
      line: 'You’ll be able to split bills and settle up with each other.',
      action: 'add',
      label: 'Add friend',
    });
    expect(previewWords({ kind: 'friend', user, already: true })).toMatchObject({
      title: 'You and Piyush are already friends',
      action: 'open',
      label: 'Open',
    });
  });

  it('asks before joining a group, naming who is in it', () => {
    expect(previewWords(group())).toEqual({
      title: 'Join Goa trip?',
      line: 'Vishul, Asha and 3 others',
      action: 'join',
      label: 'Join group',
    });
  });

  it('asks to join a group that asks first', () => {
    expect(previewWords(group({ askFirst: true }))).toEqual({
      title: 'Join Goa trip?',
      line: 'Someone in the group lets you in.',
      action: 'ask',
      label: 'Ask to join',
    });
  });

  it('says a request is waiting, and that you are already in', () => {
    expect(previewWords(group({ askFirst: true, requested: true }))).toEqual({
      title: 'Request sent',
      line: 'You’ll get a notification when someone lets you in.',
      action: 'done',
      label: 'Done',
    });
    expect(previewWords(group({ already: true }))).toMatchObject({
      title: 'You’re already in Goa trip',
      action: 'open',
    });
  });

  it('words the outcomes', () => {
    expect(successWords.friendAdded('Piyush Shah')).toMatchObject({
      title: 'You and Piyush are connected',
      primary: 'Split a bill with Piyush',
    });
    expect(successWords.joined('Goa trip').title).toBe('You’re in Goa trip');
    expect(successWords.requestSent('Goa trip').line).toBe(
      'You’ll get a notification when someone in Goa trip lets you in.',
    );
    expect(successWords.groupReady('Goa trip').title).toBe('Goa trip is ready');
  });
});

describe('who may change the ask-first switch', () => {
  it('is the person who made the group while they are in it', () => {
    const g = { createdBy: 'asha', memberIds: ['asha', 'chirag'] };
    expect(canChangeJoinSetting(g, 'asha')).toBe(true);
    expect(canChangeJoinSetting(g, 'chirag')).toBe(false);
    expect(canChangeJoinSetting(g, 'dev')).toBe(false);
  });

  it('is anyone in the group once its maker has gone', () => {
    const g = { createdBy: 'asha', memberIds: ['chirag', 'bina'] };
    expect(canChangeJoinSetting(g, 'chirag')).toBe(true);
    expect(canChangeJoinSetting(g, 'dev')).toBe(false);
  });
});
