import { formatDigits, formatMoney, parseMinor } from '../money';

jest.mock('expo-sqlite/kv-store', () => ({
  __esModule: true,
  default: { getItemSync: () => null, setItemSync: jest.fn(), removeItemSync: jest.fn() },
}));

describe('money', () => {
  it('parses typed amounts into minor units', () => {
    expect(parseMinor('1,250.5')).toBe(125050);
    expect(parseMinor('0.1')).toBe(10);
    expect(parseMinor('')).toBeNull();
    expect(parseMinor('0')).toBeNull();
    expect(parseMinor('1.2.3')).toBeNull();
  });

  it('drops .00 and keeps real fractions', () => {
    expect(formatDigits(114400, 'USD')).toBe('1,144');
    expect(formatDigits(114450, 'USD')).toBe('1,144.50');
  });

  it('formats signed amounts with the symbol', () => {
    expect(formatMoney(-25000, 'USD')).toBe('−$250');
  });
});
