import { defineConfig } from 'vitest/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      '@hygiene/tools': path.join(rootDir, 'packages/tools/src/index.ts'),
      '@hygiene/core': path.join(rootDir, 'packages/core/src/index.ts'),
      '@hygiene/shared-analyzers': path.join(rootDir, 'packages/shared-analyzers/src/index.ts'),
      '@hygiene/adapter-ts': path.join(rootDir, 'packages/adapters/adapter-ts/src/index.ts'),
      '@hygiene/adapter-python': path.join(rootDir, 'packages/adapters/adapter-python/src/index.ts'),
      '@hygiene/adapter-go': path.join(rootDir, 'packages/adapters/adapter-go/src/index.ts'),
      '@hygiene/pack-control-flow': path.join(rootDir, 'packages/pack-control-flow/src/index.ts'),
      '@hygiene/pack-structure': path.join(rootDir, 'packages/pack-structure/src/index.ts'),
      '@hygiene/verifier': path.join(rootDir, 'packages/verifier/src/index.ts'),
      '@hygiene/skills': path.join(rootDir, 'packages/skills/src/index.ts'),
      '@hygiene/agent-runtime': path.join(rootDir, 'packages/agent-runtime/src/index.ts'),
    },
  },
  test: {
    include: ['packages/**/*.test.ts', 'apps/**/*.test.ts'],
    environment: 'node',
    testTimeout: 30000,
  },
});
