import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

// Tests read the same server/.env as the server...
process.loadEnvFile('.env')

// ...but always use the separate test database, which they empty. Never the dev one.
const testDb = process.env.TEST_DATABASE_URL
if (!testDb) throw new Error('TEST_DATABASE_URL is missing in server/.env')
process.env.DATABASE_URL = testDb

export default defineConfig({
  // Same alias as in tsconfig.json: the game engine lives in web/lib.
  resolve: { alias: { '@web/lib': fileURLToPath(new URL('../web/lib', import.meta.url)) } },
  test: {
    env: { DATABASE_URL: testDb },
    globalSetup: ['src/__tests__/setup.ts'],
    setupFiles: ['src/__tests__/mockMailer.ts'],
    // Test files share one database, so run them one at a time.
    fileParallelism: false,
  },
})
