import test from 'node:test';
import assert from 'node:assert/strict';
import { adminPages } from '../src/lib/admin-pages.ts';
import { requestIntent } from '../src/lib/request-intent.ts';

test('501 unique orders, rejected partial and inconsistent pages', async t => {
  const rows = Array.from({length:501}, (_, i) => ({orderId: String(i)}));
  const api = t.mock.method(globalThis, 'fetch', async url => {
    const page = Number(new URL(url).searchParams.get('page'));
    return Response.json({ total: 501, page, totalPages: 3, items: rows.slice((page-1)*200,page*200) });
  });
  const read = () => adminPages('https://example.test/report?filter=paid', 'test');
  assert.deepEqual(await read(), rows);
  assert.equal(api.mock.callCount(), 3);
  rows[500] = rows[0];
  await assert.rejects(read, /duplicate/);
  rows.length = 400;
  await assert.rejects(read, /Incomplete/);
  api.mock.mockImplementation(async () => new Response('', {status:503}));
  await assert.rejects(read, /unavailable/);
});

test('lost reply reuses an intent across reloads and isolates edited addresses and users', async () => {
  const store = new Map();
  const old = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:k=>store.get(k), setItem:(k,v)=>store.set(k,v), removeItem:k=>store.delete(k)
  }});
  try {
    const issue = (user=1, address='first') => requestIntent('checkout', [user, {id:7, address}]);
    const first = await issue();
    assert.equal(first.key, (await issue()).key);
    assert.notEqual(first.key, (await issue(2)).key);
    assert.notEqual(first.key, (await issue(1, 'changed')).key);
    first.finish();
    assert.notEqual(first.key, (await issue()).key);
    assert.ok(!JSON.stringify([...store]).includes('first'));
  } finally {
    if (old) Object.defineProperty(globalThis, 'localStorage', old);
    else delete globalThis.localStorage;
  }
});
