import { formatDigits, formatMoney, parseMinor } from '../money';

jest.mock('expo-sqlite/kv-store', () => ({
  __esModule: true,
  default: { getItemSync: () => null, setItemSync: jest.fn(), removeItemSync: jest.fn() },
}));

describe('showing rupees', () => {
  it('groups digits the Indian way: lakhs and crores', () => {
    expect(formatMoney(1234567800, 'INR')).toBe('₹1,23,45,678');
    expect(formatMoney(10000000, 'INR')).toBe('₹1,00,000');
  });

  it('shows paise only when there are some', () => {
    expect(formatMoney(150000, 'INR')).toBe('₹1,500');
    expect(formatMoney(150005, 'INR')).toBe('₹1,500.05');
    expect(formatMoney(1, 'INR')).toBe('₹0.01');
  });

  it('shows zero plainly, with no sign', () => {
    expect(formatMoney(0, 'INR')).toBe('₹0');
  });

  it('puts a true minus before the symbol for money going out', () => {
    expect(formatMoney(-45001, 'INR')).toBe('−₹450.01');
  });

  it('leaves the sign to the caller when showing digits alone', () => {
    expect(formatDigits(-45001, 'INR')).toBe('450.01');
  });
});

describe('reading a typed amount', () => {
  it('ignores the currency symbol and spaces', () => {
    expect(parseMinor('₹ 1,250')).toBe(125000);
  });

  it('turns rupees with paise into whole paise without float drift', () => {
    expect(parseMinor('0.29')).toBe(29);
    expect(parseMinor('19.99')).toBe(1999);
    expect(parseMinor('1000000.01')).toBe(100000001);
  });

  it('refuses text with no digits', () => {
    expect(parseMinor('abc')).toBeNull();
    expect(parseMinor('.')).toBeNull();
  });
});
