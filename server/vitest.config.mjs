import { configDefaults, defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // These suites use the Node test runner (node --test ops).
    exclude: [...configDefaults.exclude, 'ops/**/tests/*.test.cjs'],
    globals: true,
    testTimeout: 10000,
  },
});
