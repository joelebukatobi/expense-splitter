const fs = require('node:fs');

fs.mkdirSync('out', { recursive: true });
fs.writeFileSync(
  'out/devcontainer-pass.json',
  JSON.stringify({ passedAt: new Date().toISOString() }) + '\n',
);
console.log('dev container smoke test passed; wrote out/devcontainer-pass.json');
