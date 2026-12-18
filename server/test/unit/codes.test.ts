import { describe, expect, it } from 'vitest';

import { newId, shareCode } from '../../server/lib/codes';
import { orderedPair } from '../../server/lib/graph';

// The pattern POST /api/connect accepts, and the app's QR parser after it.
const CONNECT_CODE = /^[UG]-[A-Z0-9]{4,12}$/;

describe('share codes', () => {
  it('makes friend and group codes that /api/connect accepts', () => {
    for (let i = 0; i < 200; i++) {
      expect(shareCode('U')).toMatch(CONNECT_CODE);
      expect(shareCode('G')).toMatch(/^G-/);
    }
  });

  it('never uses characters that are easy to misread aloud (0, O, 1, I)', () => {
    const letters = Array.from({ length: 500 }, () => shareCode('U').slice(2)).join('');
    expect(letters).not.toMatch(/[0O1I]/);
    expect(letters).toMatch(/^[A-Z2-9]+$/);
  });
});

describe('row ids', () => {
  it('carries its kind as a prefix and never repeats', () => {
    const ids = Array.from({ length: 1000 }, () => newId('exp'));
    for (const id of ids) expect(id).toMatch(/^exp_[0-9a-f]{32}$/);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('friendship pairs', () => {
  it('stores a pair the same way whoever added whom, smallest id first', () => {
    expect(orderedPair('u_b', 'u_a')).toEqual({ userA: 'u_a', userB: 'u_b' });
    expect(orderedPair('u_a', 'u_b')).toEqual({ userA: 'u_a', userB: 'u_b' });
  });
});
