import { describe, expect, it } from 'vitest';
import { computeBalances, type Expense, type Member } from '../src';

const members: Member[] = [
  { id: 'a', name: 'A' },
  { id: 'b', name: 'B' },
];

describe('balances', () => {
  it('balances always sum to zero', () => {
    const expenses: Expense[] = [
      { id: '1', description: 'x', amountCents: 333, paidBy: 'a', split: { kind: 'equal', members: ['a', 'b'] } },
      { id: '2', description: 'y', amountCents: 777, paidBy: 'b', split: { kind: 'shares', shares: { a: 1, b: 2 } } },
    ];
    const sum = computeBalances(members, expenses).reduce((s, b) => s + b.netCents, 0);
    expect(sum).toBe(0);
  });

  it('rejects an unknown payer', () => {
    const expenses: Expense[] = [
      { id: '1', description: 'x', amountCents: 100, paidBy: 'zzz', split: { kind: 'equal', members: ['a'] } },
    ];
    expect(() => computeBalances(members, expenses)).toThrow(/Unknown payer/);
  });
});
