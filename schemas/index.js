// JSON Schemas for the responses the tests read.
//
// Objects the tests depend on are closed (additionalProperties: false) where the API's own
// documentation fixes the shape: the error body and the list envelope. A product is left open,
// because a new optional field on a product should not fail a consumer's tests; a missing or
// retyped field should, and does.

const money = { type: 'number', minimum: 0 };
const count = { type: 'integer', minimum: 0 };

const error = {
  $id: 'error',
  type: 'object',
  required: ['message'],
  additionalProperties: false,
  properties: { message: { type: 'string', minLength: 1 } },
};

const product = {
  $id: 'product',
  type: 'object',
  required: ['id', 'title', 'description', 'category', 'price', 'stock', 'rating', 'tags', 'images', 'thumbnail', 'meta'],
  properties: {
    id: { type: 'integer', minimum: 1 },
    title: { type: 'string', minLength: 1 },
    description: { type: 'string' },
    category: { type: 'string', minLength: 1 },
    price: money,
    discountPercentage: { type: 'number', minimum: 0, maximum: 100 },
    rating: { type: 'number', minimum: 0, maximum: 5 },
    stock: count,
    tags: { type: 'array', items: { type: 'string' } },
    images: { type: 'array', items: { type: 'string', format: 'uri' } },
    thumbnail: { type: 'string', format: 'uri' },
    meta: {
      type: 'object',
      required: ['createdAt', 'updatedAt'],
      properties: {
        createdAt: { type: 'string', format: 'date-time' },
        updatedAt: { type: 'string', format: 'date-time' },
      },
    },
  },
};

const productList = {
  $id: 'productList',
  type: 'object',
  required: ['products', 'total', 'skip', 'limit'],
  additionalProperties: false,
  properties: {
    products: { type: 'array', items: { $ref: 'product' } },
    total: count,
    skip: count,
    limit: count,
  },
};

const categories = {
  $id: 'categories',
  type: 'array',
  minItems: 1,
  items: {
    type: 'object',
    required: ['slug', 'name', 'url'],
    additionalProperties: false,
    properties: {
      slug: { type: 'string', pattern: '^[a-z0-9-]+$' },
      name: { type: 'string', minLength: 1 },
      url: { type: 'string', format: 'uri' },
    },
  },
};

const login = {
  $id: 'login',
  type: 'object',
  required: ['accessToken', 'refreshToken', 'id', 'username', 'email', 'firstName', 'lastName'],
  properties: {
    accessToken: { type: 'string', pattern: '^[\\w-]+\\.[\\w-]+\\.[\\w-]+$' },
    refreshToken: { type: 'string', pattern: '^[\\w-]+\\.[\\w-]+\\.[\\w-]+$' },
    id: { type: 'integer', minimum: 1 },
    username: { type: 'string', minLength: 1 },
    email: { type: 'string', format: 'email' },
    firstName: { type: 'string' },
    lastName: { type: 'string' },
  },
};

const cart = {
  $id: 'cart',
  type: 'object',
  required: ['id', 'products', 'total', 'discountedTotal', 'userId', 'totalProducts', 'totalQuantity'],
  additionalProperties: false,
  properties: {
    id: { type: 'integer', minimum: 1 },
    products: {
      type: 'array',
      minItems: 1,
      items: {
        type: 'object',
        required: ['id', 'title', 'price', 'quantity', 'total'],
        properties: {
          id: { type: 'integer', minimum: 1 },
          title: { type: 'string', minLength: 1 },
          price: money,
          quantity: { type: 'integer', minimum: 1 },
          total: money,
        },
      },
    },
    total: money,
    discountedTotal: money,
    userId: { type: 'integer', minimum: 1 },
    totalProducts: count,
    totalQuantity: count,
  },
};

module.exports = { error, product, productList, categories, login, cart };
