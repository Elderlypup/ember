import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  reporter: 'list',
  use: { baseURL: 'http://127.0.0.1:8765', trace: 'off' },
  webServer: { command: 'python3 -m http.server 8765 --bind 127.0.0.1', url: 'http://127.0.0.1:8765', reuseExistingServer: true },
  projects: [
    { name: 'iphone', use: { ...devices['iPhone 15'], browserName: 'chromium', colorScheme: 'dark' } },
    { name: 'iphone-light', use: { ...devices['iPhone 15'], browserName: 'chromium', colorScheme: 'light' }, grep: /@a11y/ },
  ],
});
