// node --experimental-strip-types --test apps/web/tests/storefront-read.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readStorefront } from '../src/lib/storefront-read.ts';

test('one retry for a temporary network or upstream failure', async (t) => {
  for (const fault of ['network', 503]) {
    let calls = 0;
    const mock = t.mock.method(globalThis, 'fetch', async (_, init) => {
      assert.equal(init.method ?? 'GET', 'GET');
      assert.equal(init.cache, 'no-store');
      assert.equal(init.body, undefined);
      if (++calls === 1) {
        if (fault === 'network') throw new TypeError('connection reset');
        return new Response(null, { status: fault });
      }
      return Response.json({ items: [] });
    });
    const result = await readStorefront('products', '/products');
    assert.equal(calls, 2);
    assert.deepEqual(result.data, { items: [] });
    mock.mock.restore();
  }
});

test('do not retry a missing item, forbidden response, rate limit or explicit backoff', async (t) => {
  for (const status of [404, 403, 429, 503]) {
    const mock = t.mock.method(globalThis, 'fetch', async () => Response.json(
      { message: 'unavailable' }, { status, headers: status === 503 ? { 'Retry-After': '60' } : {} },
    ));
    const result = await readStorefront('category', '/categories/example');
    assert.equal(mock.mock.callCount(), 1);
    assert.equal(result.missing, status === 404);
    mock.mock.restore();
  }
});

test('product and article distinguish upstream outages from a confirmed missing slug', async t => {
  for (const resource of ['product', 'article']) {
    const read = () => readStorefront(resource, '/test');
    const mock = t.mock.method(globalThis, 'fetch', async () => Response.json({message:'Bad route'}, {status:404}));
    assert.equal((await read()).missing, false);
    mock.mock.mockImplementation(async () => Response.json({code:resource.toUpperCase() + '_NOT_FOUND'}, {status:404}));
    assert.equal((await read()).missing, true);
    mock.mock.mockImplementation(async () => new Response(null, {status:503}));
    assert.equal((await read()).missing, false);
    mock.mock.mockImplementation(async () => {throw new TypeError('offline')});
    assert.equal((await read()).missing, false);
    mock.mock.restore();
  }
});

test('an HTML gateway 404 is not a missing category', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response('gateway', { status: 404 }));
  assert.equal((await readStorefront('category', '/categories/example')).missing, false);
});

test('stop after two failures and respect cancellation', async (t) => {
  const mock = t.mock.method(globalThis, 'fetch', async () => { throw new TypeError('network'); });
  const result = await readStorefront('category', '/categories/example');
  assert.equal(result.ok, false);
  assert.equal(mock.mock.callCount(), 2);
  await readStorefront('category', '/categories/example', { signal: AbortSignal.abort() });
  assert.equal(mock.mock.callCount(), 2);
});

test('a slow request is aborted within the overall budget', async (t) => {
  const mock = t.mock.method(globalThis, 'fetch', (_, { signal }) =>
    new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason))));
  const result = await readStorefront('redirects', '/site-config/redirects', { budgetMs: 80 });
  assert.equal(result.ok, false);
  assert.equal(mock.mock.callCount(), 1);
  assert.equal(mock.mock.calls[0].arguments[1].signal.aborted, true);
});
