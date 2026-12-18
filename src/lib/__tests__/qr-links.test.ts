import { parseConnectPayload } from '../qr-payload';

describe('reading a scanned or typed connect code', () => {
  it('accepts codes from 4 to 12 characters after the prefix', () => {
    expect(parseConnectPayload('U-ABCD')).toBe('U-ABCD');
    expect(parseConnectPayload('G-ABCDEFGH2345')).toBe('G-ABCDEFGH2345');
    expect(parseConnectPayload('U-ABC')).toBeNull();
    expect(parseConnectPayload('U-ABCDEFGH23456')).toBeNull();
  });

  it('accepts a code typed with spaces in it', () => {
    expect(parseConnectPayload('u 7kq 2mx')).toBe('U-7KQ2MX');
  });

  it('reads a web link from any host that serves the web app, with a trailing slash', () => {
    expect(parseConnectPayload('http://localhost:3100/app/connect/G-FLAT4B/')).toBe('G-FLAT4B');
    expect(parseConnectPayload('HTTPS://SOBERSPEND.TAOHQ.ORG/APP/CONNECT/u-7kq2mx#x')).toBe(
      'U-7KQ2MX',
    );
  });

  it('refuses codes with punctuation or a different prefix', () => {
    expect(parseConnectPayload('U-7KQ_2MX')).toBeNull();
    expect(parseConnectPayload('A-7KQ2MX')).toBeNull();
    expect(parseConnectPayload('')).toBeNull();
  });

  it('does not treat an ordinary UPI payment code as a friend code', () => {
    expect(parseConnectPayload('upi://pay?pa=shop@okaxis&pn=Chai%20Point&am=20')).toBeNull();
  });
});
