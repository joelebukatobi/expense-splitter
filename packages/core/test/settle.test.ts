import { describe, expect, it } from 'vitest';
import { applyTransfers, settle } from '../src';

describe('settle', () => {
  it('returns no transfers when everyone is settled', () => {
    expect(settle([{ memberId: 'a', netCents: 0 }])).toEqual([]);
  });

  it('settles a single debtor against multiple creditors', () => {
    const transfers = settle([
      { memberId: 'a', netCents: -500 },
      { memberId: 'b', netCents: 300 },
      { memberId: 'c', netCents: 200 },
    ]);
    expect(transfers).toEqual([
      { from: 'a', to: 'b', amountCents: 300 },
      { from: 'a', to: 'c', amountCents: 200 },
    ]);
  });

  it('applied transfers leave a zero net position', () => {
    const balances = [
      { memberId: 'a', netCents: -120 },
      { memberId: 'b', netCents: 80 },
      { memberId: 'c', netCents: 40 },
    ];
    expect(applyTransfers(balances, settle(balances)).every((b) => b.netCents === 0)).toBe(true);
  });
});
