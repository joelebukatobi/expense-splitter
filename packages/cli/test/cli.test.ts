import { describe, expect, it } from 'vitest';
import { balancesCsv, settlementMarkdown } from '../src/main';
import type { Ledger } from '@splitledger/core';

const ledger: Ledger = {
  group: 'Test Group',
  currency: 'USD',
  members: [
    { id: 'a', name: 'Alex' },
    { id: 'b', name: 'Priya' },
  ],
  expenses: [
    {
      id: 'e1',
      description: 'Pizza',
      amountCents: 1000,
      paidBy: 'a',
      split: { kind: 'equal', members: ['a', 'b'] },
    },
  ],
};

describe('cli rendering', () => {
  it('writes balances as CSV with a header', () => {
    const csv = balancesCsv(ledger);
    const lines = csv.trim().split('\n');
    expect(lines[0]).toBe('memberId,name,netCents,netFormatted');
    expect(lines).toContain('a,Alex,500,5.00');
    expect(lines).toContain('b,Priya,-500,-5.00');
  });

  it('writes a settlement table with one transfer', () => {
    const md = settlementMarkdown(ledger);
    expect(md).toContain('# Test Group — Settlement');
    expect(md).toContain('| Priya | Alex | 5.00 |');
  });
});
