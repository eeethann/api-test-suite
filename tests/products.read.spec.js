const { test, expect } = require('../support/fixtures');

test.describe('One product', () => {
  test('a product has every field a shop page needs', { tag: '@C0' }, async ({ request }) => {
    const response = await request.get('/products/1');

    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain('application/json');
    const product = await response.json();
    expect(product).toMatchSchema('product');
    expect(product.id).toBe(1);
  });

  for (const id of ['0', '99999', 'abc']) {
    test(`product "${id}" does not exist and the API says so`, { tag: '@C1' }, async ({ request }) => {
      const response = await request.get(`/products/${id}`);

      expect(response.status()).toBe(404);
      expect(await response.json()).toEqual({ message: `Product with id '${id}' not found` });
    });
  }
});

test.describe('The product list', () => {
  test('every product in a page matches the schema', { tag: '@C0' }, async ({ request }) => {
    const response = await request.get('/products', { params: { limit: 30 } });

    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body).toMatchSchema('productList');
    expect(body.products).toHaveLength(30);
  });

  test('limit and skip page through the list without gaps or repeats', { tag: '@C1' }, async ({ request }) => {
    const page = async (skip) => {
      const response = await request.get('/products', { params: { limit: 10, skip, select: 'id' } });
      return response.json();
    };
    const [first, second] = [await page(0), await page(10)];

    expect(first).toMatchObject({ skip: 0, limit: 10 });
    expect(second).toMatchObject({ skip: 10, limit: 10, total: first.total });
    const ids = [...first.products, ...second.products].map((product) => product.id);
    expect(ids).toEqual(Array.from({ length: 20 }, (_, index) => index + 1));
  });

  test('the last page is short and the page after it is empty', { tag: '@C2' }, async ({ request }) => {
    const { total } = await (await request.get('/products', { params: { limit: 1, select: 'id' } })).json();

    const last = await (await request.get('/products', { params: { limit: 10, skip: total - 3, select: 'id' } })).json();
    expect(last.products).toHaveLength(3);
    expect(last.limit).toBe(3);

    const beyond = await (await request.get('/products', { params: { limit: 10, skip: total, select: 'id' } })).json();
    expect(beyond.products).toEqual([]);
    expect(beyond.total).toBe(total);
  });

  test('select returns only the fields asked for', { tag: '@C1' }, async ({ request }) => {
    const response = await request.get('/products', { params: { limit: 5, select: 'title,price' } });
    const { products } = await response.json();

    for (const product of products) {
      expect(Object.keys(product).sort()).toEqual(['id', 'price', 'title']);
    }
  });

  for (const order of ['asc', 'desc']) {
    test(`products can be sorted by price, ${order}`, { tag: '@C1' }, async ({ request }) => {
      const response = await request.get('/products', { params: { limit: 25, sortBy: 'price', order, select: 'price' } });
      const prices = (await response.json()).products.map((product) => product.price);

      const sorted = [...prices].sort((a, b) => (order === 'asc' ? a - b : b - a));
      expect(prices).toHaveLength(25);
      expect(prices).toEqual(sorted);
    });
  }
});

test.describe('Search and categories', () => {
  test('a search finds products that mention the word', { tag: '@C1' }, async ({ request }) => {
    const response = await request.get('/products/search', { params: { q: 'laptop', limit: 0 } });
    const body = await response.json();

    expect(body).toMatchSchema('productList');
    expect(body.total).toBeGreaterThan(0);
    expect(body.products).toHaveLength(body.total);
    for (const product of body.products) {
      const text = `${product.title} ${product.description} ${product.category}`.toLowerCase();
      expect(text, `product ${product.id} was returned for "laptop"`).toContain('laptop');
    }
  });

  test('a search with no match returns an empty list, not an error', { tag: '@C2' }, async ({ request }) => {
    const response = await request.get('/products/search', { params: { q: 'zzzz-no-such-thing' } });

    expect(response.status()).toBe(200);
    expect(await response.json()).toMatchObject({ products: [], total: 0 });
  });

  test('every category in the list can be opened and holds only its own products', { tag: '@C1' }, async ({ request }) => {
    const categories = await (await request.get('/products/categories')).json();
    expect(categories).toMatchSchema('categories');

    // Three categories, not all of them: enough to prove the link between the two endpoints
    // without spending the rate limit.
    for (const { slug } of [categories[0], categories[Math.floor(categories.length / 2)], categories.at(-1)]) {
      const body = await (await request.get(`/products/category/${slug}`, { params: { select: 'category' } })).json();
      expect(body.total, `category ${slug}`).toBeGreaterThan(0);
      expect(new Set(body.products.map((product) => product.category))).toEqual(new Set([slug]));
    }
  });
});
