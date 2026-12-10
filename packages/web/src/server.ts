import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { computeBalances, settle, type Ledger } from '@splitledger/core';

const PORT = Number(process.env.PORT ?? 3000);
const ROOT = resolve(__dirname, '../../..');
const PUBLIC = join(__dirname, '../public');

const FIXTURES: Record<string, string> = {
  roommates: 'fixtures/roommates-2026.json',
  trip: 'fixtures/trip-marrakech.json',
};

function summary(ledger: Ledger): unknown {
  const balances = computeBalances(ledger.members, ledger.expenses);
  return {
    group: ledger.group,
    currency: ledger.currency,
    members: ledger.members,
    balances,
    transfers: settle(balances),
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
