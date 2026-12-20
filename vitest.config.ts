import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['packages/**/__tests__/**/*.test.ts', 'apps/web/__tests__/**/*.test.ts'],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'apps/web/src'),
      '@studycraft/shared': path.resolve(__dirname, 'packages/shared/src/index.ts'),
      '@studycraft/validation': path.resolve(__dirname, 'packages/validation/src/index.ts'),
      '@studycraft/storage': path.resolve(__dirname, 'packages/storage/src/index.ts'),
      '@studycraft/study-engine': path.resolve(__dirname, 'packages/study-engine/src/index.ts'),
      '@studycraft/pdf-engine': path.resolve(__dirname, 'packages/pdf-engine/src/index.ts'),
      '@studycraft/ui': path.resolve(__dirname, 'packages/ui/src/index.ts'),
    },
  },
});
