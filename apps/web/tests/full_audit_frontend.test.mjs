// node --experimental-strip-types --test apps/web/tests/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  readAdminCacheSection,
  writeAdminCacheSection,
} from '../src/lib/admin-cache.ts';
import {
  signPreviewToken,
  verifyPreviewToken,
} from '../src/lib/maintenance.ts';
import { checkoutAmounts, shippingSettings } from '../../../packages/shared/src/shipping.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WEB_ROOT = path.resolve(__dirname, '..');

test('T18: signed maintenance preview HMAC token accepts valid and rejects tampered/expired tokens', async () => {
  const secret = 'test-signing-secret-123';
  const validToken = await signPreviewToken(secret, Date.now() + 60_000);
  assert.equal(await verifyPreviewToken(secret, validToken), true);

  // Wrong secret
  assert.equal(await verifyPreviewToken('other-secret', validToken), false);

  // Expired timestamp (signed with same secret)
  const expiredToken = await signPreviewToken(secret, Date.now() - 10_000);
  assert.equal(await verifyPreviewToken(secret, expiredToken), false);

  // Tampered payload
  const [ts, sig] = validToken.split('.');
  const tampered = `${Number(ts) + 1000}.${sig}`;
  assert.equal(await verifyPreviewToken(secret, tampered), false);

  // Malformed values
  assert.equal(await verifyPreviewToken(secret, ''), false);
  assert.equal(await verifyPreviewToken(secret, 'not-a-token'), false);
});

test('T15: admin cache fails closed when logged out (never leaks stale user data under anon key)', async () => {
  const prevWindow = globalThis.window;
  const store = new Map();
  globalThis.window = {
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
    },
  };
  try {
    // No charghad_user_v1 session -> read/write return immediately without reading anon cache
    assert.equal(await readAdminCacheSection('products'), null);
    await writeAdminCacheSection('products', [{ id: 'p1' }]);

    // Stale/wrong-key session (charghad_user without id) -> still fails closed
    store.set('charghad_user_v1', JSON.stringify({ role: 'ADMIN' }));
    assert.equal(await readAdminCacheSection('products'), null);
  } finally {
    globalThis.window = prevWindow;
  }
});

test('T02: api.ts maps accountingCode, productType and updatedAt cleanly', () => {
  const apiSrc = fs.readFileSync(path.join(WEB_ROOT, 'src/lib/api.ts'), 'utf8');
  assert.equal(apiSrc.includes('accountingCode?: string | null;'), true);
  assert.equal(apiSrc.includes("productType?: 'SIMPLE' | 'VARIABLE';"), true);
  assert.equal(apiSrc.includes('fetchProductContext'), true);
  assert.equal(apiSrc.includes('/context'), true);
});

test('T21/T18: SSR integrity checks — no root loading.tsx soft-404 wrapper and proxy verifies preview server-side', () => {
  assert.equal(fs.existsSync(path.join(WEB_ROOT, 'src/app/loading.tsx')), false);
  const proxySrc = fs.readFileSync(path.join(WEB_ROOT, 'src/proxy.ts'), 'utf8');
  assert.equal(proxySrc.includes('/maintenance/verify-preview'), true);
  assert.equal(proxySrc.includes('signPreviewToken'), true);
  assert.equal(proxySrc.includes('verifyPreviewToken'), true);
  assert.equal(proxySrc.includes('previewKeyHash'), false);
});

test('T24: unified frontend shipping/wallet money contract preserves gross, discount, wallet and gateway remainder', () => {
  const methods = shippingSettings({
    post_pishtaz: {
      enabled: true,
      fee: 70_000,
      sameProvinceFee: 40_000,
      originProvince: 'تهران',
      packagingFee: 0,
      freeFrom: null,
      isDefault: true,
    },
  });
  const quote = checkoutAmounts(900_000, 100_000, methods.post_pishtaz, 250_000, {
    province: 'اصفهان',
    city: 'اصفهان',
  });
  assert.equal(quote.subtotal, 900_000);
  assert.equal(quote.discountAmount, 100_000);
  assert.equal(quote.shippingCost, 70_000);
  assert.equal(quote.walletUsed, 250_000);
  assert.equal(quote.payableAmount, 620_000);
  assert.equal(quote.walletUsed + quote.payableAmount, quote.subtotal - quote.discountAmount + quote.shippingCost);
});
