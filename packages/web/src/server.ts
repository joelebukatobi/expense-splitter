import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import {
  applyTransfers,
  computeBalances,
  computeOwed,
  settle,
  type Balance,
  type Ledger,
  type Transfer,
} from '@splitledger/core';

const PORT = Number(process.env.PORT ?? 3000);
const ROOT = resolve(__dirname, '../../..');
const PUBLIC = join(__dirname, '../public');

const FIXTURES: Record<string, string> = {
  roommates: 'fixtures/roommates-2026.json',
  trip: 'fixtures/trip-marrakech.json',
};

interface Check {
  label: string;
  ok: boolean;
}

function appChecks(ledger: Ledger, balances: Balance[], transfers: Transfer[]): Check[] {
  const net = balances.reduce((s, b) => s + b.netCents, 0);
  const splitsTieOut = ledger.expenses.every((expense) => {
    const owed = computeOwed(expense);
    return Object.values(owed).reduce((s, v) => s + v, 0) === expense.amountCents;
  });
  const settled = applyTransfers(balances, transfers).every((b) => b.netCents === 0);
  return [
    { label: 'Balances sum to zero', ok: net === 0 },
    { label: 'Every expense split ties out', ok: splitsTieOut },
    { label: 'Settlement zeroes every balance', ok: settled },
  ];
}

function readiness(): Check[] {
  const has = (path: string): boolean => existsSync(join(ROOT, path));
  return [
    { label: 'Act A — dev container', ok: has('.devcontainer/devcontainer.json') },
    { label: 'Act A — multi-root workspace', ok: has('splitledger.code-workspace') },
    { label: 'Act A — core refactored', ok: has('packages/core/src/splits.ts') },
    { label: 'Act B — CI pipeline', ok: has('.github/workflows/ci.yml') },
    {
      label: 'Act B — security scans',
      ok: has('.github/workflows/codeql.yml') && has('.github/dependabot.yml'),
    },
    {
      label: 'Act B — release workflow',
      ok: has('.github/workflows/release-please.yml') && has('.github/workflows/build-artifacts.yml'),
    },
  ];
}

function summary(ledger: Ledger): unknown {
  const balances = computeBalances(ledger.members, ledger.expenses);
  const transfers = settle(balances);
  const checks = appChecks(ledger, balances, transfers);
  return {
    group: ledger.group,
    currency: ledger.currency,
    members: ledger.members,
    balances,
    transfers,
    checks,
    ok: checks.every((c) => c.ok),
    readiness: readiness(),
  };
}

const server = createServer((req, res) => {
  const url = new URL(req.url ?? '/', `http://localhost:${PORT}`);

  if (url.pathname === '/api/summary') {
    const key = url.searchParams.get('fixture') ?? 'roommates';
    const relative = FIXTURES[key];
    if (!relative) {
      res.writeHead(400, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ error: 'unknown fixture' }));
      return;
    }
    try {
      const ledger = JSON.parse(readFileSync(join(ROOT, relative), 'utf8')) as Ledger;
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify(summary(ledger)));
    } catch (error) {
      res.writeHead(500, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ error: (error as Error).message }));
    }
    return;
  }

  if (url.pathname === '/' || url.pathname === '/index.html') {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(readFileSync(join(PUBLIC, 'index.html')));
    return;
  }

  res.writeHead(404, { 'content-type': 'text/plain' });
  res.end('not found');
});

server.listen(PORT, () => {
  console.log(`SplitLedger web on http://localhost:${PORT}`);
});
