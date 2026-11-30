import { defineConfig } from 'vitest/config';
import { resolve } from 'node:path';

export default defineConfig({
  resolve: {
    alias: {
      '@splitledger/core': resolve(__dirname, 'packages/core/src/index.ts'),
    },
  },
  test: { include: ['packages/*/test/**/*.test.ts'] },
});
