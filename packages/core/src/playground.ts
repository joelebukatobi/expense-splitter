import { computeBalances, formatCents, settle, type Expense, type Member } from './index';

const members: Member[] = [
  { id: 'a', name: 'Alex' },
  { id: 'b', name: 'Priya' },
];

const expenses: Expense[] = [
  {
    id: 'e1',
    description: 'Pizza',
    amountCents: 1000,
    paidBy: 'a',
    split: { kind: 'equal', members: ['a', 'b'] },
  },
];

const balances = computeBalances(members, expenses);
console.log(balances);
for (const t of settle(balances)) {
  console.log(`${t.from} pays ${t.to} ${formatCents(t.amountCents)}`);
}
