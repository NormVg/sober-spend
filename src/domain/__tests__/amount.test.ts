import { evaluateAmount, isSum } from '../amount';

describe('evaluateAmount', () => {
  it('reads a plain number', () => expect(evaluateAmount('1250.5')).toBe(125050));
  it('drops grouping commas', () => expect(evaluateAmount('1,250.50')).toBe(125050));
  it('adds', () => expect(evaluateAmount('25*2+10+43')).toBe(10300));
  it('multiplies before adding', () => expect(evaluateAmount('2+3*4')).toBe(1400));
  it('divides', () => expect(evaluateAmount('100/4')).toBe(2500));
  it('rounds to paise', () => expect(evaluateAmount('100/3')).toBe(3333));
  it('reads parentheses', () => expect(evaluateAmount('(10+5)*2')).toBe(3000));
  it('reads a leading minus', () => expect(evaluateAmount('-5+10')).toBe(500));
  it('reads the pretty symbols', () => expect(evaluateAmount('25×2÷5')).toBe(1000));
  it('refuses division by zero', () => expect(evaluateAmount('10/0')).toBeNull());
  it('refuses a dangling operator', () => expect(evaluateAmount('2*')).toBeNull());
  it('refuses two decimal points', () => expect(evaluateAmount('1.2.3')).toBeNull());
  it('refuses an empty sum', () => expect(evaluateAmount('  ')).toBeNull());
  it('refuses zero and below', () => {
    expect(evaluateAmount('0')).toBeNull();
    expect(evaluateAmount('5-10')).toBeNull();
  });
});

describe('isSum', () => {
  it('is false for a plain number', () => expect(isSum('1250.5')).toBe(false));
  it('is true with an operator', () => expect(isSum('25*2')).toBe(true));
});
