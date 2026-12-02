import type { Balance, Cents, Expense, Member } from './types';
import { computeOwed } from './splits';

export function computeBalances(members: Member[], expenses: Expense[]): Balance[] {
  const net = new Map<string, Cents>();
  for (const m of members) net.set(m.id, 0);
  for (const expense of expenses) {
    if (!net.has(expense.paidBy)) throw new Error(`Unknown payer: ${expense.paidBy}`);
    net.set(expense.paidBy, (net.get(expense.paidBy) ?? 0) + expense.amountCents);
    for (const [id, amount] of Object.entries(computeOwed(expense))) {
      if (!net.has(id)) throw new Error(`Unknown member in split: ${id}`);
      net.set(id, (net.get(id) ?? 0) - amount);
    }
  }
  return members.map((m) => ({ memberId: m.id, netCents: net.get(m.id) ?? 0 }));
}
