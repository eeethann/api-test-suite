// The API allows 100 requests in 10 seconds and answers 429 with a Retry-After header beyond
// that. A rate limit is not a test failure, so the request is sent again after the wait the
// server asked for. Anything else, including a second kind of error, goes back to the test.

const METHODS = new Set(['get', 'post', 'put', 'patch', 'delete', 'head', 'fetch']);
const MAX_WAITS = 2;

/** Calls send() and, while the answer is 429, waits as long as the server says and tries again. */
async function sendPolitely(send) {
  for (let waits = 0; ; waits += 1) {
    const response = await send();
    if (response.status() !== 429 || waits === MAX_WAITS) return response;
    const seconds = Number(response.headers()['retry-after']) || 10;
    await new Promise((resolve) => setTimeout(resolve, (seconds + 1) * 1000));
  }
}

/** Wraps a Playwright request context so every call made through it is sent politely. */
function polite(context) {
  return new Proxy(context, {
    get(target, name) {
      const member = target[name];
      if (typeof member !== 'function') return member;
      if (!METHODS.has(name)) return member.bind(target);
      return (...args) => sendPolitely(() => member.apply(target, args));
    },
  });
}

module.exports = { polite, sendPolitely };
