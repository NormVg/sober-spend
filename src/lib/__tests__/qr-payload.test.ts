import { encodeConnectPayload, parseConnectPayload } from '../qr-payload';

describe('connect payloads', () => {
  it('round-trips a code through a deep link', () => {
    expect(parseConnectPayload(encodeConnectPayload('U-7KQ2MX'))).toBe('U-7KQ2MX');
  });

  it('accepts typed codes in any case, with or without the dash', () => {
    expect(parseConnectPayload(' g-flat4b ')).toBe('G-FLAT4B');
    expect(parseConnectPayload('uaman01')).toBe('U-AMAN01');
  });

  it('rejects anything else', () => {
    expect(parseConnectPayload('https://example.com')).toBeNull();
    expect(parseConnectPayload('https://example.com/app/settings')).toBeNull();
    expect(parseConnectPayload('X-123456')).toBeNull();
  });

  it('reads web links and the older app deep link', () => {
    expect(encodeConnectPayload('G-FLAT4B')).toBe(
      'https://soberspend.taohq.org/app/connect/G-FLAT4B',
    );
    expect(parseConnectPayload('https://soberspend.taohq.org/app/connect/G-FLAT4B?utm=x')).toBe(
      'G-FLAT4B',
    );
    expect(parseConnectPayload('soberspend://connect/u-7kq2mx')).toBe('U-7KQ2MX');
  });
});
