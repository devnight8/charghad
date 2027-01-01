import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkoutAmounts,
  defaultShippingMethodId,
  shippingFee,
  shippingSettings,
} from '../../../packages/shared/src/shipping.ts';
import {
  effectiveProductPrice,
  productOfferSummary,
} from '../src/lib/product-pricing.ts';

const baseConfig = () =>
  shippingSettings({
    post_pishtaz: {
      enabled: true,
      title: 'پست پیشتاز',
      collect: false,
      fee: 70_000,
      sameProvinceFee: 40_000,
      originProvince: 'خوزستان',
      packagingFee: 0,
      freeFrom: null,
      sortOrder: 1,
      isDefault: false,
    },
    tipax: {
      enabled: true,
      title: 'تیپاکس',
      collect: true,
      fee: 0,
      freeFrom: null,
      sortOrder: 2,
      isDefault: true,
    },
  });

test('T03: intra-province (40k) vs inter-province (70k) rates on 1,000,000 Toman order', () => {
  const cfg = baseConfig();
  const intra = checkoutAmounts(1_000_000, 0, cfg.post_pishtaz, 0, { province: 'استان خوزستان', city: 'اهواز' });
  const inter = checkoutAmounts(1_000_000, 0, cfg.post_pishtaz, 0, { province: 'تهران', city: 'تهران' });

  assert.equal(intra.shippingCost, 40_000);
  assert.equal(intra.payableAmount, 1_040_000);
  assert.equal(inter.shippingCost, 70_000);
  assert.equal(inter.payableAmount, 1_070_000);
});

test('T04: defaultShippingMethodId honors admin isDefault instead of forcing post_pishtaz', () => {
  const cfg = baseConfig();
  assert.equal(defaultShippingMethodId(cfg), 'tipax');
  assert.equal(defaultShippingMethodId(cfg, ['post_pishtaz', 'tipax']), 'tipax');
});

test('T06: 100% wallet payment yields zero gateway payable and zero commercial discount', () => {
  const cfg = baseConfig();
  const res = checkoutAmounts(1_000_000, 0, cfg.tipax, 1_500_000, { province: 'تهران', city: 'تهران' });
  assert.equal(res.discountAmount, 0);
  assert.equal(res.walletUsed, 1_000_000);
  assert.equal(res.payableAmount, 0);
});

test('T07: partial wallet payment (300k of 1,040k) charges 740k to gateway with zero discount', () => {
  const cfg = baseConfig();
  const res = checkoutAmounts(1_000_000, 0, cfg.post_pishtaz, 300_000, { province: 'خوزستان', city: 'اهواز' });
  assert.equal(res.shippingCost, 40_000);
  assert.equal(res.walletUsed, 300_000);
  assert.equal(res.payableAmount, 740_000);
  assert.equal(res.discountAmount, 0);
});

test('freeFrom === 0 makes non-collect shipping free and net never goes negative', () => {
  const cfg = shippingSettings({
    post_pishtaz: {
      enabled: true,
      collect: false,
      fee: 70_000,
      freeFrom: 0,
      packagingFee: 10_000,
    },
  });
  assert.equal(shippingFee(cfg.post_pishtaz, 0), 0);
  const res = checkoutAmounts(500_000, 700_000, cfg.post_pishtaz, 0);
  assert.equal(res.payableAmount, 0);
});

test('T22: effectiveProductPrice uses cheapest in-stock variant over cheaper out-of-stock variant', () => {
  const product = {
    basePrice: 500_000,
    totalStock: 3,
    variants: [
      { id: 'v1', price: 500_000, stock: 0 },
      { id: 'v2', price: 850_000, stock: 2 },
      { id: 'v3', price: 950_000, stock: 1 },
    ],
  };
  assert.equal(effectiveProductPrice(product), 850_000);

  const summary = productOfferSummary(product);
  assert.equal(summary.isAggregate, true);
  assert.equal(summary.lowPrice, 850_000);
  assert.equal(summary.highPrice, 950_000);
  assert.equal(summary.offerCount, 2);
  assert.equal(summary.inStock, true);
});

test('productOfferSummary falls back to single Offer when prices match or no variants exist', () => {
  const simple = { basePrice: 1_200_000, totalStock: 5, variants: [] };
  assert.equal(effectiveProductPrice(simple), 1_200_000);
  const summary = productOfferSummary(simple);
  assert.equal(summary.isAggregate, false);
  assert.equal(summary.lowPrice, 1_200_000);
  assert.equal(summary.inStock, true);

  const allOos = {
    basePrice: 600_000,
    totalStock: 0,
    variants: [
      { id: 'v1', price: 600_000, stock: 0 },
      { id: 'v2', price: 700_000, stock: 0 },
    ],
  };
  assert.equal(effectiveProductPrice(allOos), 600_000);
  const oosSummary = productOfferSummary(allOos);
  assert.equal(oosSummary.inStock, false);
  assert.equal(oosSummary.isAggregate, true);
  assert.equal(oosSummary.lowPrice, 600_000);
  assert.equal(oosSummary.highPrice, 700_000);
});
