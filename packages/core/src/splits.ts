import type { Cents, Expense } from './types';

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
