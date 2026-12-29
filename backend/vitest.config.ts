import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: { include: ['tests/**/*.test.ts'], maxWorkers: 2 },
  esbuild: { tsconfigRaw: { compilerOptions: { experimentalDecorators: true } } },
})
