import type { Balance, Cents, Transfer } from './types';

export function settle(balances: Balance[]): Transfer[] {
  const sum = balances.reduce((s, b) => s + b.netCents, 0);
  if (sum !== 0) throw new Error(`Balances must sum to zero (got ${sum})`);
  const debtors = balances
    .filter((b) => b.netCents < 0)
    .map((b) => ({ id: b.memberId, amt: -b.netCents }))
    .sort((a, b) => b.amt - a.amt || a.id.localeCompare(b.id));
  const creditors = balances
    .filter((b) => b.netCents > 0)
    .map((b) => ({ id: b.memberId, amt: b.netCents }))
    .sort((a, b) => b.amt - a.amt || a.id.localeCompare(b.id));

  const transfers: Transfer[] = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const pay = Math.min(debtors[i].amt, creditors[j].amt);
    if (pay > 0) transfers.push({ from: debtors[i].id, to: creditors[j].id, amountCents: pay });
    debtors[i].amt -= pay;
    creditors[j].amt -= pay;
    if (debtors[i].amt === 0) i++;
    if (creditors[j].amt === 0) j++;
  }
  return transfers;
}

export function applyTransfers(balances: Balance[], transfers: Transfer[]): Balance[] {
  const net = new Map<string, Cents>(balances.map((b) => [b.memberId, b.netCents]));
  for (const t of transfers) {
    net.set(t.from, (net.get(t.from) ?? 0) + t.amountCents);
    net.set(t.to, (net.get(t.to) ?? 0) - t.amountCents);
  }
  return balances.map((b) => ({ memberId: b.memberId, netCents: net.get(b.memberId) ?? 0 }));
}
