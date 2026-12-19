import { defineConfig } from 'vitest/config'

// Tests read the same server/.env as the server.
process.loadEnvFile('.env')

export default defineConfig({})
