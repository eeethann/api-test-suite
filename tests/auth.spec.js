const { test, expect, account, claims } = require('../support/fixtures');

test.describe('Login', () => {
  test('a correct login returns the user and two tokens', { tag: '@C0' }, async ({ request }) => {
    const response = await request.post('/auth/login', { data: account });

    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body).toMatchSchema('login');
    expect(body.username).toBe(account.username);
  });

  test('the access token expires when the caller asked it to', { tag: '@C1' }, async ({ request }) => {
    const response = await request.post('/auth/login', { data: { ...account, expiresInMins: 5 } });
    const { accessToken, id } = await response.json();

    const { iat, exp, id: tokenUser } = claims(accessToken);
    expect(exp - iat).toBe(5 * 60);
    expect(tokenUser).toBe(id);
  });

  const refused = [
    { name: 'a wrong password', data: { username: account.username, password: 'not-the-password' }, message: 'Invalid credentials' },
    { name: 'an unknown user', data: { username: 'nobody-by-this-name', password: 'x' }, message: 'Invalid credentials' },
    { name: 'a missing password', data: { username: account.username }, message: 'Username and password required' },
    { name: 'an empty body', data: {}, message: 'Username and password required' },
  ];
  for (const { name, data, message } of refused) {
    test(`${name} is refused`, { tag: '@C1' }, async ({ request }) => {
      const response = await request.post('/auth/login', { data });

      expect(response.status()).toBe(400);
      const body = await response.json();
      expect(body).toMatchSchema('error');
      expect(body.message).toBe(message);
    });
  }
});

test.describe('Signed-in requests', () => {
  test('the token identifies the user who logged in', { tag: '@C0' }, async ({ request, session, asUser }) => {
    const response = await request.get('/auth/me', { headers: asUser });

    expect(response.status()).toBe(200);
    const me = await response.json();
    expect(me).toMatchObject({ id: session.id, username: session.username, email: session.email });
  });

  test('a request with no token is refused', { tag: '@C1' }, async ({ request }) => {
    const response = await request.get('/auth/me');

    expect(response.status()).toBe(401);
    expect(await response.json()).toEqual({ message: 'Access Token is required' });
  });

  test('a refresh token buys a new pair of tokens', { tag: '@C1' }, async ({ request, session }) => {
    const response = await request.post('/auth/refresh', { data: { refreshToken: session.refreshToken } });

    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(claims(body.accessToken).id).toBe(session.id);
    expect(claims(body.refreshToken).id).toBe(session.id);
  });

  test('a made-up refresh token is refused', { tag: '@C1' }, async ({ request }) => {
    const response = await request.post('/auth/refresh', { data: { refreshToken: 'not-a-token' } });

    expect(response.status()).toBe(403);
    expect(await response.json()).toMatchSchema('error');
  });
});
