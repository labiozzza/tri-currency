import { describe, expect, it } from 'vitest';
import { calculateAmounts, formatAmount, parseAmount } from '../src/conversion';
import { fallbackRates } from '../src/storage';

describe('conversion', () => {
  it('accepts decimal comma and ignores grouping spaces', () => {
    expect(parseAmount('1 234,50')).toBe(1234.5);
    expect(parseAmount('-5')).toBe(5);
  });
  it('converts from any source using USD as the canonical value', () => {
    const values = calculateAmounts('RUB', '920', fallbackRates);
    expect(values.USD).toBe(10);
    expect(values.VND).toBe(254000);
    expect(calculateAmounts('VND', '254000', fallbackRates).RUB).toBe(920);
  });
  it('formats without exponent notation and with locale grouping', () => {
    expect(formatAmount(1234567.891, 'RUB')).toBe('1 234 567,89');
    expect(formatAmount(1234567.891, 'VND')).toBe('1 234 568');
  });
});
