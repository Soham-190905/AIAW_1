import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    globalSetup: 'tests/setup/globalSetup.ts',
    setupFiles: 'tests/setup/setupTests.ts',
    // All test files share one database.
    fileParallelism: false,
  },
});
