import { fileURLToPath } from 'node:url';

import { configDefaults, defineConfig } from 'vitest/config';

/** The aliases mirror `paths` in tsconfig.json. */
export default defineConfig({
  test: {
    environment: 'node',
    include: ['{convex,src,tests}/**/*.test.{ts,tsx}'],
    exclude: [...configDefaults.exclude, 'e2e/**'],
    clearMocks: true,
    restoreMocks: true,
  },
  resolve: {
    alias: {
      '@convex': fileURLToPath(new URL('./convex', import.meta.url)),
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
});
