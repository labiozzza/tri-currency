import { defineConfig, devices } from '@playwright/test';

const chromiumPath = process.env.MONEYFLIP_CHROMIUM_PATH;

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30_000,
  use: {
    baseURL: 'http://127.0.0.1:42509',
    ...devices['iPhone 13'],
    launchOptions: chromiumPath ? { executablePath: chromiumPath, args: ['--no-sandbox', '--disable-dev-shm-usage'] } : undefined,
  },
  webServer: {
    command: 'npm run build && npm run preview -- --host 127.0.0.1 --port 42509',
    url: 'http://127.0.0.1:42509',
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
