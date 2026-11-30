import { resolve } from 'node:path';
import {
  applyTransfers,
  computeBalances,
  computeOwed,
  settle,
  type Ledger,
} from '@splitledger/core';
import { loadLedger } from './main';

function check(label: string, ok: boolean): boolean {
  console.log(`${ok ? 'PASS' : 'FAIL'}: ${label}`);
  return ok;
}

function verifyLedger(ledger: Ledger): boolean {
  let ok = true;

  const balances = computeBalances(ledger.members, ledger.expenses);
  const sum = balances.reduce((s, b) => s + b.netCents, 0);
  ok = check(`balances sum to zero (got ${sum})`, sum === 0) && ok;

  for (const expense of ledger.expenses) {
    const owed = computeOwed(expense);
    const splitSum = Object.values(owed).reduce((s, v) => s + v, 0);
    ok = check(
      `expense ${expense.id} split sums to amount (${splitSum} == ${expense.amountCents})`,
      splitSum === expense.amountCents,
    ) && ok;
  }

  const transfers = settle(balances);
  const after = applyTransfers(balances, transfers);
  ok = check('settlement plan zeroes every balance', after.every((b) => b.netCents === 0)) && ok;

  return ok;
}

function main(): void {
  const fixture = process.argv[2] ?? 'fixtures/roommates-2026.json';
  const ledger = loadLedger(resolve(fixture));
  console.log(`Verifying ${ledger.group}`);
  const ok = verifyLedger(ledger);
  if (!ok) {
    process.exitCode = 1;
    return;
  }
  console.log('RECONCILED');
}

if (require.main === module) main();
