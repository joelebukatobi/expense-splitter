import { describe, expect, it } from 'vitest';
import { computeOwed, type Expense } from '../src';

function expense(amountCents: number, split: Expense['split']): Expense {
  return { id: 'e', description: 'x', amountCents, paidBy: 'a', split };
}

describe('split strategies', () => {
  it('distributes equal-split remainder deterministically', () => {
    const owed = computeOwed(expense(100, { kind: 'equal', members: ['a', 'b', 'c'] }));
    expect(owed).toEqual({ a: 34, b: 33, c: 33 });
  });

  it('percent split allocates the full amount and rejects bad sums', () => {
    const owed = computeOwed(
      expense(1000, { kind: 'percent', percents: { a: 33.3, b: 33.3, c: 33.4 } }),
    );
    expect(Object.values(owed).reduce((s, v) => s + v, 0)).toBe(1000);
    expect(() => computeOwed(expense(1000, { kind: 'percent', percents: { a: 50, b: 40 } }))).toThrow(
      /sum to 100/,
    );
  });

  it('shares split weights the amount and supports a zero share', () => {
    const owed = computeOwed(expense(1000, { kind: 'shares', shares: { a: 3, b: 0, c: 1 } }));
    expect(owed).toEqual({ a: 750, b: 0, c: 250 });
  });

  it('exact split must sum to the expense amount', () => {
    expect(computeOwed(expense(900, { kind: 'exact', amounts: { a: 500, b: 400 } }))).toEqual({
      a: 500,
      b: 400,
    });
    expect(() => computeOwed(expense(900, { kind: 'exact', amounts: { a: 500, b: 300 } }))).toThrow(
      /Exact split sums/,
    );
  });

  it('handles refunds (negative amounts)', () => {
    const owed = computeOwed(expense(-100, { kind: 'equal', members: ['a', 'b', 'c'] }));
    expect(owed).toEqual({ a: -34, b: -33, c: -33 });
  });
});
