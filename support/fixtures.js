const base = require('@playwright/test');
const { BASE_URL } = require('./base-url');
const { polite } = require('./polite');
const { matchers } = require('./schema');

/**
 * The demo API's own sample account, taken from its public documentation. It is not a secret.
 * In a real project these come from the environment and never from the repository.
 */
const account = {
  username: process.env.API_USERNAME ?? 'emilys',
  password: process.env.API_PASSWORD ?? 'emilyspass',
};

const test = base.test.extend({
  // Every test gets a request context that waits and retries when the API says "slow down".
  request: async ({ request }, use) => {
    await use(polite(request));
  },

  // Logs in once per worker. Tests that need a signed-in user share the session; only the
  // login tests call the login endpoint themselves.
  session: [
    async ({ playwright }, use) => {
      const context = polite(await playwright.request.newContext({ baseURL: BASE_URL }));
      const response = await context.post('/auth/login', { data: { ...account, expiresInMins: 10 } });
      if (!response.ok()) throw new Error(`Could not log in: ${response.status()} ${await response.text()}`);
      await use(await response.json());
      await context.dispose();
    },
    { scope: 'worker' },
  ],

  /** Headers for a request made as the signed-in user. */
  asUser: async ({ session }, use) => {
    await use({ Authorization: `Bearer ${session.accessToken}` });
  },
});

const expect = base.expect.extend(matchers);

/** The part of a JWT that carries its claims, decoded. The signature is not checked. */
function claims(token) {
  return JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8'));
}

module.exports = { test, expect, account, claims };
