import { describe, expect, it } from 'vitest';
import {
  applyTransfers,
  computeBalances,
  formatCents,
  parseAmount,
  settle,
} from '../src';

const members = [
  { id: 'a', name: 'Alex' },
  { id: 'b', name: 'Priya' },
  { id: 'c', name: 'Sam' },
];

describe('money', () => {
  it('parses a decimal string to integer cents', () => {
    expect(parseAmount('12.34')).toBe(1234);
    expect(parseAmount('12')).toBe(1200);
    expect(parseAmount('-5.5')).toBe(-550);
  });

  it('formats cents back to a decimal string', () => {
    expect(formatCents(1234)).toBe('12.34');
    expect(formatCents(-550)).toBe('-5.50');
    expect(formatCents(5)).toBe('0.05');
  });
});

describe('splits and balances', () => {
  it('splits equally and assigns the remainder cents', () => {
    const expenses = [
      {
        id: 'e1',
        description: 'Pizza',
        amountCents: 1000,
        paidBy: 'a',
        split: { kind: 'equal' as const, members: ['a', 'b', 'c'] },
      },
    ];
    const balances = computeBalances(members, expenses);
    const net = balances.reduce((s, b) => s + b.netCents, 0);
    expect(net).toBe(0);
    expect(balances.find((b) => b.memberId === 'a')!.netCents).toBe(666);
  });

  it('settles balances into transfers that zero out', () => {
    const balances = [
      { memberId: 'a', netCents: 500 },
      { memberId: 'b', netCents: -200 },
      { memberId: 'c', netCents: -300 },
    ];
    const transfers = settle(balances);
    expect(transfers).toEqual([
      { from: 'c', to: 'a', amountCents: 300 },
      { from: 'b', to: 'a', amountCents: 200 },
    ]);
  });
});

describe('settle guards', () => {
  it('rejects balances that do not sum to zero', () => {
    expect(() =>
      settle([
        { memberId: 'a', netCents: 100 },
        { memberId: 'b', netCents: -50 },
      ]),
    ).toThrow(/sum to zero/);
  });

  it('applied transfers conserve the total and zero every balance', () => {
    const balances = [
      { memberId: 'a', netCents: 700 },
      { memberId: 'b', netCents: -250 },
      { memberId: 'c', netCents: -450 },
    ];
    const after = applyTransfers(balances, settle(balances));
    expect(after.reduce((s, b) => s + b.netCents, 0)).toBe(0);
    expect(after.every((b) => b.netCents === 0)).toBe(true);
  });
});
