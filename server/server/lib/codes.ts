import { randomBytes, randomUUID } from 'node:crypto';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I — easy to read aloud

/** Short human-friendly share code, e.g. "U-7KQ2MX". Same format the app parses from QR codes. */
export function shareCode(prefix: 'U' | 'G'): string {
  const bytes = randomBytes(6);
  let out = '';
  for (const b of bytes) out += ALPHABET[b % ALPHABET.length];
  return `${prefix}-${out}`;
}

export function newId(prefix: 'grp' | 'exp' | 'stl' | 'ntf' | 'wish' | 'sub'): string {
  return `${prefix}_${randomUUID().replaceAll('-', '')}`;
}
