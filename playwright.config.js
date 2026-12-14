const { defineConfig } = require('@playwright/test');
const { BASE_URL } = require('./support/base-url');

module.exports = defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // The API is public, free and limited to 100 requests in 10 seconds. One full run sends
  // about 60, so two workers stay under it; support/polite.js handles the times it does not.
  workers: 2,
  // Long enough for a test to sit out two rate-limit waits and still finish.
  timeout: 60_000,
  // One retry in CI only: the API is reached over the public internet. A test that needed its
  // retry is reported as flaky, not as passed.
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: BASE_URL,
    extraHTTPHeaders: { Accept: 'application/json' },
  },
});
