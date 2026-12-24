// Runs the app in Safari's engine (WebKit) and Chrome's, at iPhone size.
const { defineConfig, devices } = require('@playwright/test');

const iphone = { ...devices['iPhone 15 Pro'], viewport: { width: 402, height: 700 } };

module.exports = defineConfig({
  testDir: '.',
  timeout: 20000,
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  use: { baseURL: 'http://localhost:8137/', timezoneId: 'Africa/Johannesburg', locale: 'en-ZA' },
  projects: [
    { name: 'chrome', use: { ...iphone, defaultBrowserType: 'chromium' } },
    { name: 'safari', use: { ...iphone, defaultBrowserType: 'webkit' } }
  ],
  webServer: {
    command: 'python3 -m http.server 8137 --directory ..',
    url: 'http://localhost:8137/index.html',
    reuseExistingServer: !process.env.CI
  }
});
