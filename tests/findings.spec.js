const { test, expect } = require('../support/fixtures');

// Two things this suite found that look like defects. Each test states the behaviour a client
// should be able to rely on and is marked as expected to fail, so the run stays green while
// the defect is open and turns red on the day it is fixed. The README describes both.
test.describe('Findings', () => {
  test('a malformed token is refused as unauthorised, not as a server error', { tag: '@C2' }, async ({ request }) => {
    test.fail(true, 'Open: the API answers 500 "invalid token". A bad credential is the caller\'s error (401), not the server\'s.');

    const response = await request.get('/auth/me', { headers: { Authorization: 'Bearer abc.def.ghi' } });

    expect(response.status()).toBe(401);
  });

  test('the profile of the signed-in user does not include the password', { tag: '@C2' }, async ({ request, asUser }) => {
    test.fail(true, 'Open: /auth/me returns the password in plain text.');

    const me = await (await request.get('/auth/me', { headers: asUser })).json();

    expect(me).not.toHaveProperty('password');
  });
});
