import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import {
  computeBalances,
  formatCents,
  settle,
  type Balance,
  type Ledger,
  type Member,
  type Transfer,
} from '@splitledger/core';

export function loadLedger(path: string): Ledger {
  const ledger = JSON.parse(readFileSync(path, 'utf8')) as Ledger;
  if (!Array.isArray(ledger.members) || !Array.isArray(ledger.expenses)) {
    throw new Error(`Invalid ledger: ${path}`);
  }
  for (const e of ledger.expenses) {
    if (!Number.isInteger(e.amountCents)) {
      throw new Error(`Expense ${e.id} amountCents must be an integer`);
    }
  }
  return ledger;
}

function nameMap(members: Member[]): Map<string, string> {
  return new Map(members.map((m) => [m.id, m.name]));
}

function compute(ledger: Ledger): { balances: Balance[]; transfers: Transfer[] } {
  const balances = computeBalances(ledger.members, ledger.expenses);
  return { balances, transfers: settle(balances) };
}

export function balancesCsv(ledger: Ledger): string {
  const { balances } = compute(ledger);
  const names = nameMap(ledger.members);
  const rows = balances.map(
    (b) => `${b.memberId},${names.get(b.memberId) ?? b.memberId},${b.netCents},${formatCents(b.netCents)}`,
  );
  return ['memberId,name,netCents,netFormatted', ...rows].join('\n') + '\n';
}

export function settlementMarkdown(ledger: Ledger): string {
  const { transfers } = compute(ledger);
  const names = nameMap(ledger.members);
  const lines = [
    `# ${ledger.group} — Settlement`,
    '',
    '| From | To | Amount |',
    '| --- | --- | --- |',
  ];
  if (transfers.length === 0) {
    lines.push('_Everyone is settled up._');
  } else {
    for (const t of transfers) {
      lines.push(`| ${names.get(t.from) ?? t.from} | ${names.get(t.to) ?? t.to} | ${formatCents(t.amountCents)} |`);
    }
  }
  return lines.join('\n') + '\n';
}

export function writeReports(ledger: Ledger, outDir: string): string[] {
  mkdirSync(outDir, { recursive: true });
  const balancesPath = join(outDir, 'balances.csv');
  const settlementPath = join(outDir, 'settlement.md');
  writeFileSync(balancesPath, balancesCsv(ledger));
  writeFileSync(settlementPath, settlementMarkdown(ledger));
  return [balancesPath, settlementPath];
}

function main(): void {
  const fixture = process.argv[2] ?? 'fixtures/roommates-2026.json';
  const outDir = process.argv[3] ?? 'out';
  const ledger = loadLedger(resolve(fixture));
  const written = writeReports(ledger, outDir);
  const { transfers } = compute(ledger);
  console.log(`${ledger.group}: ${ledger.expenses.length} expenses, ${transfers.length} transfers`);
  for (const path of written) console.log(`wrote ${path}`);
}

if (require.main === module) main();
