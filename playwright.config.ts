import { defineConfig, devices } from '@playwright/test'

// Para usar tu Chrome en vez del de Playwright: CHROME_PATH="ruta/a/chrome" npm run test:e2e
const executablePath = process.env.CHROME_PATH

export default defineConfig({
  testDir: 'tests/e2e',
  use: {
    baseURL: 'http://localhost:4173',
    launchOptions: executablePath ? { executablePath } : {},
  },
  projects: [
    { name: 'movil', use: { ...devices['Pixel 7'], viewport: { width: 375, height: 812 }, launchOptions: executablePath ? { executablePath } : {} } },
    { name: 'escritorio', use: { ...devices['Desktop Chrome'], launchOptions: executablePath ? { executablePath } : {} } },
  ],
  webServer: {
    command: 'npm run build && npx vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: true,
    timeout: 120000,
  },
})
