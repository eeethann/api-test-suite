const { test, expect } = require('../support/fixtures');

const cents = (amount) => Math.round(amount * 100);

/** Checks a cart's arithmetic from its own lines. Works in whole cents. */
function expectCartToAddUp(cart) {
  for (const line of cart.products) {
    expect(cents(line.total), `line total of "${line.title}"`).toBe(cents(line.price) * line.quantity);
  }
  expect(cents(cart.total), 'cart total').toBe(cart.products.reduce((sum, line) => sum + cents(line.total), 0));
  expect(cart.totalProducts).toBe(cart.products.length);
  expect(cart.totalQuantity).toBe(cart.products.reduce((sum, line) => sum + line.quantity, 0));
  expect(cart.discountedTotal).toBeLessThanOrEqual(cart.total);
}

test.describe('Carts', () => {
  test('a stored cart adds up', { tag: '@C1' }, async ({ request }) => {
    const response = await request.get('/carts/1');

    expect(response.status()).toBe(200);
    const cart = await response.json();
    expect(cart).toMatchSchema('cart');
    expectCartToAddUp(cart);
  });

  test('a new cart is priced from the catalogue, not from the request', { tag: '@C0' }, async ({ request }) => {
    const [one, two] = await Promise.all(
      [1, 2].map(async (id) => (await request.get(`/products/${id}`, { params: { select: 'price' } })).json()),
    );

    const response = await request.post('/carts/add', {
      data: {
        userId: 1,
        // The price sent here is wrong on purpose. A server must never take a price from a client.
        products: [
          { id: 1, quantity: 2, price: 0.01 },
          { id: 2, quantity: 1 },
        ],
      },
    });

    expect(response.status()).toBe(201);
    const cart = await response.json();
    expect(cart).toMatchSchema('cart');
    expectCartToAddUp(cart);
    expect(cart.products.map((line) => line.price)).toEqual([one.price, two.price]);
    expect(cents(cart.total)).toBe(cents(one.price) * 2 + cents(two.price));
  });

  test('a cart that does not exist is a 404', { tag: '@C2' }, async ({ request }) => {
    const response = await request.get('/carts/99999');

    expect(response.status()).toBe(404);
    expect(await response.json()).toMatchSchema('error');
  });
});
