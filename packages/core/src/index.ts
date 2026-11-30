export type Cents = number;

export interface Member { id: string; name: string }

export type SplitSpec =
  | { kind: 'equal'; members: string[] }
  | { kind: 'exact'; amounts: Record<string, number> }
  | { kind: 'percent'; percents: Record<string, number> }
  | { kind: 'shares'; shares: Record<string, number> };

export interface Expense {
  id: string;
  description: string;
  amountCents: Cents;
  paidBy: string;
  split: SplitSpec;
  category?: string;
  date?: string;
}

export interface Balance { memberId: string; netCents: Cents }
export interface Transfer { from: string; to: string; amountCents: Cents }
export interface Ledger { group: string; currency: string; members: Member[]; expenses: Expense[] }

export function parseAmount(input: string): Cents {
  const trimmed = input.trim();
  if (!/^-?\d+(\.\d{1,2})?$/.test(trimmed)) throw new Error(`Invalid amount: ${input}`);
  const negative = trimmed.startsWith('-');
  const [whole, frac = ''] = trimmed.replace('-', '').split('.');
  const cents = Number(whole) * 100 + Number(frac.padEnd(2, '0'));
  return negative ? -cents : cents;
}

export function formatCents(cents: Cents): string {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}

function allocate(amountCents: Cents, weights: Record<string, number>): Record<string, Cents> {
  const ids = Object.keys(weights);
  if (ids.length === 0) throw new Error('Split has no members');
  for (const id of ids) {
    if (!Number.isFinite(weights[id]) || weights[id] < 0) throw new Error(`Invalid weight for ${id}`);
  }
  const total = ids.reduce((s, id) => s + weights[id], 0);
  if (total <= 0) throw new Error('Split weights must sum to a positive value');

  const sign = amountCents < 0 ? -1 : 1;
  const abs = Math.abs(amountCents);
  const raw = ids.map((id) => ({ id, exact: (abs * weights[id]) / total }));
  const floors = raw.map((r) => ({ id: r.id, cents: Math.floor(r.exact), rem: r.exact - Math.floor(r.exact) }));
  const left = abs - floors.reduce((s, f) => s + f.cents, 0);
  const order = [...floors].sort((a, b) => b.rem - a.rem || a.id.localeCompare(b.id));
  const bonus = new Set<string>();
  for (let i = 0; i < left; i++) bonus.add(order[i].id);

  const result: Record<string, Cents> = {};
  for (const f of floors) result[f.id] = sign * (f.cents + (bonus.has(f.id) ? 1 : 0));
  return result;
}

export function computeOwed(expense: Expense): Record<string, Cents> {
  const split = expense.split;
  switch (split.kind) {
    case 'equal': {
      const weights: Record<string, number> = {};
      for (const id of split.members) weights[id] = 1;
      return allocate(expense.amountCents, weights);
    }
    case 'percent': {
      const sum = Object.values(split.percents).reduce((s, v) => s + v, 0);
      if (Math.abs(sum - 100) > 1e-6) throw new Error(`Percents must sum to 100 (got ${sum})`);
      return allocate(expense.amountCents, split.percents);
    }
    case 'shares':
      return allocate(expense.amountCents, split.shares);
    case 'exact': {
      for (const v of Object.values(split.amounts)) {
        if (!Number.isInteger(v)) throw new Error('Exact split amounts must be integers');
      }
      const total = Object.values(split.amounts).reduce((s, v) => s + v, 0);
      if (total !== expense.amountCents) {
        throw new Error(`Exact split sums to ${total}, expected ${expense.amountCents}`);
      }
      return { ...split.amounts };
    }
    default: {
      const never: never = split;
      throw new Error(`Unknown split kind: ${JSON.stringify(never)}`);
    }
  }
}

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
