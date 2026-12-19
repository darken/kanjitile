import { defineConfig } from 'vitest/config'

// Unit tests for plain TypeScript (src/srs). Kept apart from vite.config.ts so tests skip the
// router, React Compiler and Tailwind plugins.
export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
  },
})
