const { test, expect } = require('../support/fixtures');

// This API accepts writes and answers as if they happened, but stores nothing. So these tests
// check the contract of each write (status, echoed fields, what was left alone), and the last
// one pins down the fact that nothing is stored, so nobody is surprised by it later.
test.describe('Changing products', () => {
  test('adding a product returns it with a new id', { tag: '@C1' }, async ({ request }) => {
    const kettle = { title: `Test Kettle ${Date.now()}`, price: 19.5, category: 'kitchen-accessories' };

    const response = await request.post('/products/add', { data: kettle });

    expect(response.status()).toBe(201);
    const created = await response.json();
    expect(created).toMatchObject(kettle);
    expect(Number.isInteger(created.id)).toBe(true);
  });

  test('a full update changes the fields sent and keeps the rest', { tag: '@C1' }, async ({ request }) => {
    const before = await (await request.get('/products/2')).json();

    const response = await request.put('/products/2', { data: { title: 'Renamed by a test' } });

    expect(response.status()).toBe(200);
    const after = await response.json();
    expect(after).toMatchObject({ id: 2, title: 'Renamed by a test', price: before.price, stock: before.stock });
  });

  test('a partial update changes one field', { tag: '@C2' }, async ({ request }) => {
    const before = await (await request.get('/products/3')).json();

    const response = await request.patch('/products/3', { data: { price: 1.25 } });

    expect(response.status()).toBe(200);
    expect(await response.json()).toMatchObject({ id: 3, price: 1.25, title: before.title });
  });

  test('deleting a product returns it marked as deleted, with the time', { tag: '@C1' }, async ({ request }) => {
    const started = Date.now();

    const response = await request.delete('/products/4');

    expect(response.status()).toBe(200);
    const deleted = await response.json();
    expect(deleted).toMatchObject({ id: 4, isDeleted: true });
    // Within a minute of now, allowing for a clock that is a little off on either side.
    expect(Math.abs(Date.parse(deleted.deletedOn) - started)).toBeLessThan(60_000);
  });

  for (const method of ['put', 'delete']) {
    test(`${method} on a product that does not exist is a 404`, { tag: '@C2' }, async ({ request }) => {
      const response = await request[method]('/products/99999', { data: { title: 'x' } });

      expect(response.status()).toBe(404);
      expect(await response.json()).toMatchSchema('error');
    });
  }

  test('writes are simulated: the product is unchanged afterwards', { tag: '@C2' }, async ({ request }) => {
    const before = await (await request.get('/products/5')).json();

    await request.put('/products/5', { data: { title: 'This should not stick' } });
    await request.delete('/products/5');

    const after = await request.get('/products/5');
    expect(after.status()).toBe(200);
    expect((await after.json()).title).toBe(before.title);
  });
});
