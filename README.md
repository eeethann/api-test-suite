# api-test-suite

[![Tests](https://github.com/eeethann/api-test-suite/actions/workflows/tests.yml/badge.svg)](https://github.com/eeethann/api-test-suite/actions/workflows/tests.yml)

35 API tests in JavaScript, written with Playwright's request client and run against the
public demo API at [dummyjson.com](https://dummyjson.com). No browser is involved.

The suite checks what a team that consumes an API needs to know: that responses keep their
shape, that login tokens behave, that paging has no gaps, that errors are honest, and that the
server does its own arithmetic. It found two defects along the way, listed below.

## What it found

| Finding | What happens | What a client should get |
|---|---|---|
| A malformed token is a server error | `GET /auth/me` with a bad token answers `500 {"message":"invalid token"}` | `401`. A bad credential is the caller's mistake. A 500 pages whoever is on call and is retried by well-behaved clients. |
| The profile returns the password | `GET /auth/me` includes `"password"` in plain text | No password field, ever. |

Both are kept in [tests/findings.spec.js](tests/findings.spec.js) as tests that state the
correct behaviour and are marked as expected to fail. The run stays green while they are open
and turns red on the day either is fixed. This is a demo API, so neither matters to anyone; the
point is how an open defect is recorded so it cannot be forgotten.

## What is tested

| File | Tests | Covers |
|---|---|---|
| [auth.spec.js](tests/auth.spec.js) | 10 | Login, the token's lifetime read from its claims, four refused logins from one loop, refresh tokens |
| [products.read.spec.js](tests/products.read.spec.js) | 13 | Schemas, paging with no gaps or repeats, the short last page, field selection, sorting, search, categories |
| [products.write.spec.js](tests/products.write.spec.js) | 7 | Create, full and partial update, delete, 404s, and proof that writes are simulated |
| [carts.spec.js](tests/carts.spec.js) | 3 | Cart arithmetic in whole cents; a price sent by the client is ignored |
| [findings.spec.js](tests/findings.spec.js) | 2 | The two open defects |

## How it is put together

```
schemas/index.js        JSON Schemas for each response the tests read
support/schema.js       expect(body).toMatchSchema('product')
support/polite.js       waits and retries when the API answers 429
support/fixtures.js     one login per worker; a signed-in header for tests that need it
tests/                  the tests
```

- **Schemas, checked strictly.** Responses are validated with [Ajv](https://ajv.js.org). The
  error body and the list envelope are closed, so an unexpected field fails. A product is left
  open, so a new optional field does not. When a response fails, the message lists each wrong
  field:

  ```
  The response does not match the "product" schema:
    /price must be number
    /meta must have required property 'updatedAt'
  ```

- **A rate limit is not a failure.** The API allows 100 requests in 10 seconds and answers
  `429` with a `Retry-After` header. `support/polite.js` wraps the request client, waits for
  as long as the server asked, and sends the request again, twice at most. Five runs back to
  back and a run of every test four times (140 tests) pass because of it.

- **Compare with something independent.** The sort test sorts a copy of the prices and
  compares. The paging test expects ids 1 to 20 in order across two pages. The cart test reads
  prices from the product endpoint, then sends a cart with a wrong price on purpose and checks
  the server ignored it.

- **Log in once.** A worker-scoped fixture logs in and shares the session. Only the login tests
  call the login endpoint themselves.

- **Tiers.** Each test is tagged `@C0`, `@C1` or `@C2` by how much the behaviour matters.
  `npm run test:c0` runs the five that say whether the API is usable at all.

## Run it

Needs Node 20 or newer. No browser download is needed.

```bash
npm ci --ignore-scripts
npm test              # all 35
npm run test:c0       # the five C0 tests
npm run lint          # parse every file and compile the schemas
```

`API_URL` points the suite at another environment. The account is the sample one from the API's
own documentation, so the repo holds no secrets; `API_USERNAME` and `API_PASSWORD` override it.

The pipeline runs on every push and once a week. The weekly run is there because an API can
change while this repository does not.

## Limits

- The API is a demo and is not mine. It stores nothing, so there is no create-then-read-back
  test; the last test in `products.write.spec.js` pins that behaviour down instead.
- These are black-box tests against a running service. They are not consumer-driven contract
  tests (Pact and the like), which need the provider's side as well.
- No load or timing checks. Timing a free public service measures the internet.

## Licence

MIT. See [LICENSE](LICENSE).
