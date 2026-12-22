import { describe, expect, it } from 'vitest';
import { calculateAmounts, formatAmount, parseAmount } from '../src/conversion';
import { defaultState, fallbackRates } from '../src/storage';

describe('conversion', () => {
  it('accepts decimal comma and ignores grouping spaces', () => {
    expect(parseAmount('1 234,50')).toBe(1234.5);
    expect(parseAmount('-5')).toBe(5);
  });
  it('converts any selected currencies through USD', () => {
    const values = calculateAmounts(['RUB', 'VND', 'USD'], 0, '920', fallbackRates);
    expect(values[2]).toBe(10);
    expect(values[1]).toBe(254000);
    expect(calculateAmounts(['EUR', 'JPY', 'USD'], 0, '9.2', fallbackRates)[2]).toBeCloseTo(10);
  });
  it('starts with amounts consistent with its fallback rates', () => {
    const initial = defaultState();
    const values = calculateAmounts(initial.currencies, initial.sourceIndex, initial.amounts[0], initial.rates);
    expect(formatAmount(values[1], 'VND', 'ru')).toBe(initial.amounts[1]);
    expect(formatAmount(values[2], 'USD', 'ru')).toBe(initial.amounts[2]);
  });
  it('formats with the selected locale and currency precision', () => {
    expect(formatAmount(1234567.891, 'RUB', 'ru')).toBe('1 234 567,89');
    expect(formatAmount(1234567.891, 'JPY', 'en')).toBe('1,234,568');
  });
});
