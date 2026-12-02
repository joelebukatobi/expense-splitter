import { describe, expect, it } from 'vitest';
import { formatCents, parseAmount } from '../src';

describe('money edge cases', () => {
  it('rejects more than two decimals and non-numeric input', () => {
    expect(() => parseAmount('1.234')).toThrow(/Invalid amount/);
    expect(() => parseAmount('abc')).toThrow(/Invalid amount/);
  });

  it('round-trips negative and small values', () => {
    expect(parseAmount('-0.05')).toBe(-5);
    expect(formatCents(-5)).toBe('-0.05');
    expect(parseAmount('-5.00')).toBe(-500);
    expect(formatCents(-500)).toBe('-5.00');
  });
});
