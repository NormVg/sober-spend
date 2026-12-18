import { randomId, shareCode } from '../id';
import { parseConnectPayload } from '../qr-payload';

describe('share codes made on the device', () => {
  it('are codes the QR scanner reads back unchanged', () => {
    for (let i = 0; i < 200; i++) {
      const code = shareCode(i % 2 ? 'U' : 'G');
      expect(parseConnectPayload(code)).toBe(code);
    }
  });

  it('never use characters that are easy to misread aloud (0, O, 1, I)', () => {
    const letters = Array.from({ length: 300 }, () => shareCode('U').slice(2)).join('');
    expect(letters).toMatch(/^[A-HJ-NP-Z2-9]+$/);
  });
});

describe('local ids', () => {
  it('carry their prefix and do not repeat', () => {
    const ids = Array.from({ length: 500 }, () => randomId('exp'));
    for (const id of ids) expect(id).toMatch(/^exp_[0-9a-z]+$/);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
