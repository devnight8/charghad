import { test, expect, type APIRequestContext, type Page } from '@playwright/test';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';

const WEB_URL = (process.env.E2E_BASE_URL || 'http://127.0.0.1:3000').replace(/\/+$/, '');
const API_URL = (process.env.E2E_API_URL || 'http://127.0.0.1:4000/api/v1').replace(/\/+$/, '');
const ADMIN_PHONE = '09169925621';
const ADMIN_CACHE_FILE = path.join(os.tmpdir(), 'charghad-e2e-admin-session.json');

type ApiSession = {
  token: string;
  user: { id: string; phone: string; role: string };
};

let cachedAdminSession: ApiSession | null = null;

async function otpLoginApi(request: APIRequestContext, phone: string): Promise<ApiSession> {
  const sendRes = await request.post(`${API_URL}/auth/otp/send`, {
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    data: { phone },
  });
  const sendBody = await sendRes.text();
  expect(sendRes.ok(), `otp/send (${phone}) HTTP ${sendRes.status()}: ${sendBody}`).toBeTruthy();
  const sendData = JSON.parse(sendBody) as { devCode?: string };
  expect(sendData.devCode).toMatch(/^\d{6}$/);

  const verifyRes = await request.post(`${API_URL}/auth/otp/verify`, {
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    data: { phone, code: String(sendData.devCode) },
  });
  const verifyBody = await verifyRes.text();
  expect(verifyRes.ok(), `otp/verify (${phone}) HTTP ${verifyRes.status()}: ${verifyBody}`).toBeTruthy();
  const parsed = JSON.parse(verifyBody) as {
    accessToken?: string;
    token?: string;
    user: { id: string; phone: string; role: string };
  };
  const accessToken = parsed.accessToken || parsed.token || '';
  expect(accessToken).toBeTruthy();
  return { token: accessToken, user: parsed.user };
}

async function getAdminSession(request: APIRequestContext): Promise<ApiSession> {
  if (cachedAdminSession) return cachedAdminSession;
  try {
    if (fs.existsSync(ADMIN_CACHE_FILE)) {
      const saved = JSON.parse(fs.readFileSync(ADMIN_CACHE_FILE, 'utf8')) as ApiSession;
      if (saved?.token) {
        const probe = await request.get(`${API_URL}/auth/me`, {
          headers: { Authorization: `Bearer ${saved.token}`, Accept: 'application/json' },
        });
        if (probe.ok()) {
          cachedAdminSession = saved;
          return saved;
        }
      }
    }
  } catch {
    // ignore stale temp session
  }
  cachedAdminSession = await otpLoginApi(request, ADMIN_PHONE);
  try {
    fs.writeFileSync(ADMIN_CACHE_FILE, JSON.stringify(cachedAdminSession));
  } catch {
    // ignore tmp write error
  }
  return cachedAdminSession;
}

async function otpLoginUi(page: Page, pathToOpen: string, phone: string) {
  await page.goto(`${WEB_URL}${pathToOpen}`, { waitUntil: 'networkidle' });
  const phoneInput = page.locator('#login-phone');
  await expect(phoneInput).toBeVisible();
  await phoneInput.fill(phone);

  const otpPromise = page.waitForResponse(
    (resp) => resp.url().includes('/auth/otp/send') && resp.request().method() === 'POST',
  );
  await page.getByRole('button', { name: /دریافت کد/ }).click();
  const otpResp = await otpPromise;
  expect(otpResp.ok(), `UI otp/send HTTP ${otpResp.status()}`).toBeTruthy();
  const otpPayload = (await otpResp.json()) as { devCode?: string };
  const code = String(otpPayload.devCode || '');
  expect(code).toMatch(/^\d{6}$/);

  // CustomerLogin automatically submits verifyOtp as soon as the 6th digit is filled.
  const verifyPromise = page.waitForResponse(
    (resp) => resp.url().includes('/auth/otp/verify') && resp.request().method() === 'POST',
  );
  const codeInput = page.getByLabel('کد تأیید ۶ رقمی');
  await expect(codeInput).toBeVisible();
  await codeInput.fill(code);
  const verifyResp = await verifyPromise;
  expect(verifyResp.ok(), `UI otp/verify HTTP ${verifyResp.status()}`).toBeTruthy();
}

test.describe('Full-stack Storefront & Admin E2E Remediation Suite (T25)', () => {
  test('T14 & T21: Desktop + Mobile SSR category descendants & true HTTP 404 without horizontal overflow', async ({
    browser,
    request,
  }) => {
    const missingProductResp = await request.get(`${WEB_URL}/product/missing-product-e2e-404`);
    expect(missingProductResp.status()).toBe(404);

    const missingCatResp = await request.get(`${WEB_URL}/missing-category-e2e-404`);
    expect(missingCatResp.status()).toBe(404);

    // Desktop viewport (1280x800): parent category /chador shows child category product
    const desktopCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const desktopPage = await desktopCtx.newPage();
    const pageErrors: string[] = [];
    desktopPage.on('pageerror', (err) => pageErrors.push(err.message));

    const catResp = await desktopPage.goto(`${WEB_URL}/chador`, { waitUntil: 'networkidle' });
    expect(catResp?.status()).toBe(200);
    await expect(desktopPage.getByText('چادر عربی اصیل کن‌کن ژاپنی').first()).toBeVisible();

    const overflowDesktop = await desktopPage.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflowDesktop).toBeLessThanOrEqual(2);
    expect(pageErrors).toEqual([]);
    await desktopCtx.close();

    // Mobile viewport (390x844): category & product page fit without horizontal overflow
    const mobileCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const mobilePage = await mobileCtx.newPage();
    const mobileErrors: string[] = [];
    mobilePage.on('pageerror', (err) => mobileErrors.push(err.message));

    await mobilePage.goto(`${WEB_URL}/product/chador-arabi-kenken-japanese`, {
      waitUntil: 'networkidle',
    });
    await expect(mobilePage.getByRole('heading', { name: /چادر عربی اصیل کن‌کن ژاپنی/ })).toBeVisible();
    const overflowMobile = await mobilePage.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflowMobile).toBeLessThanOrEqual(2);
    expect(mobileErrors).toEqual([]);
    await mobileCtx.close();
  });

  test('T05/T06/T08/T12: Guest cart + wishlist merge -> coupon CHARGHAD10 -> sandbox checkout -> result & tracking', async ({
    browser,
    request,
  }) => {
    const suffix = String(Math.floor(1000 + Math.random() * 8999));
    const customerPhone = `0912345${suffix}`;

    const productsRes = await request.get(`${API_URL}/products?limit=20`);
    expect(productsRes.ok()).toBeTruthy();
    const productsPayload = await productsRes.json();
    const catalog = Array.isArray(productsPayload) ? productsPayload : productsPayload.items || [];
    const scarf = catalog.find((p: { slug: string }) => p.slug === 'scarf-cotton-summer');
    const abaya = catalog.find((p: { slug: string }) => p.slug === 'abaya-majlesi-neda');
    expect(scarf).toBeTruthy();
    expect(abaya).toBeTruthy();

    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await ctx.addInitScript((abayaProduct) => {
      try {
        if (!localStorage.getItem('charghad_user_v1') && !localStorage.getItem('charghad_wishlist_v1:guest')) {
          localStorage.setItem('charghad_wishlist_v1:guest', JSON.stringify([String(abayaProduct.id)]));
          localStorage.setItem(
            'charghad_wishlist_v1:guest_products',
            JSON.stringify([
              {
                id: String(abayaProduct.id),
                title: abayaProduct.title,
                slug: abayaProduct.slug,
                imageUrl: abayaProduct.imageUrl || '/images/products/abaya-1.jpg',
                basePrice: abayaProduct.basePrice || 2950000,
              },
            ]),
          );
        }
      } catch {
        // ignore storage errors
      }
    }, abaya);

    const page = await ctx.newPage();
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    // 1. Add item to cart while unauthenticated
    await page.goto(`${WEB_URL}/product/scarf-cotton-summer`, { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'افزودن به سبد خرید' }).first().click();

    // 2. Authenticate via OTP UI on /my-account -> triggers CartContext sync & wishlist merge
    await otpLoginUi(page, '/my-account', customerPhone);
    await expect(page.getByText('خروج از حساب').first()).toBeVisible({ timeout: 15_000 });

    const storedAuth = await page.evaluate(() => localStorage.getItem('charghad_user_v1'));
    expect(storedAuth).toBeTruthy();
    const parsedAuth = JSON.parse(storedAuth || '{}') as { token?: string };
    expect(parsedAuth.token).toBeTruthy();

    // Verify server wishlist received guest item via POST /wishlist/merge
    await expect
      .poll(async () => {
        const wRes = await request.get(`${API_URL}/wishlist`, {
          headers: { Authorization: `Bearer ${parsedAuth.token}`, Accept: 'application/json' },
        });
        if (!wRes.ok()) return false;
        const wItems = (await wRes.json()) as Array<{
          productId?: string;
          product?: { slug?: string } | null;
        }>;
        return (
          Array.isArray(wItems) &&
          wItems.some(
            (item) =>
              item.product?.slug === 'abaya-majlesi-neda' ||
              String(item.productId || '') === String(abaya.id),
          )
        );
      })
      .toBeTruthy();

    // Verify merged cart survives reload
    await page.goto(`${WEB_URL}/cart`, { waitUntil: 'networkidle' });
    await expect(page.getByText('روسری نخی تابستانی قواره ۱۴۰').first()).toBeVisible();

    // 3. Create customer shipping address on API & run real sandbox checkout with coupon CHARGHAD10
    const addrRes = await request.post(`${API_URL}/addresses`, {
      headers: { Authorization: `Bearer ${parsedAuth.token}`, Accept: 'application/json' },
      data: {
        title: 'منزل',
        recipientName: 'فاطمه احمدی',
        recipientPhone: customerPhone,
        province: 'تهران',
        city: 'تهران',
        postalCode: '1234567890',
        fullAddress: 'تهران، خیابان انقلاب، پلاک ۱۲',
        isDefault: true,
      },
    });
    expect(addrRes.ok(), `Address create HTTP ${addrRes.status()}`).toBeTruthy();

    await page.goto(`${WEB_URL}/checkout`, { waitUntil: 'networkidle' });
    await page.getByLabel('کد تخفیف').fill('CHARGHAD10');
    await page.getByRole('button', { name: 'اعمال' }).click();
    await expect(page.getByText(/۶۸[٬,]۰۰۰/).first()).toBeVisible();

    const payBtn = page.getByRole('button', { name: 'ورود به درگاه تستی' });
    await expect(payBtn).toBeEnabled();
    // Commit a checkout but drop its HTTP reply. Reload and retry through the UI.
    let committed = '';
    await page.route('**/orders/direct-checkout', async route => {
      const response = await route.fetch();
      expect(response.status()).toBe(201);
      committed = (await response.json()).order.orderNumber;
      await route.abort('failed');
    }, {times: 1});
    await payBtn.click();
    await expect.poll(() => committed).not.toBe('');
    await expect(payBtn).toBeEnabled();
    await page.reload({waitUntil:'networkidle'});
    await expect(page.getByText(committed, {exact:true}).first()).toBeVisible();
    await expect(payBtn).toBeEnabled();
    const replay = page.waitForResponse(r => r.url().endsWith('/orders/direct-checkout') && r.request().method() === 'POST');
    await payBtn.click();
    expect((await (await replay).json()).idempotentReplay).toBe(true);
    await expect(page.getByRole('heading', { name: 'درگاه پرداخت تستی' })).toBeVisible();
    await page.getByRole('button', { name: 'پرداخت موفق' }).click();

    await page.waitForURL(/\/checkout\/result\?.*order=/);
    await expect(page.getByText(/پرداخت شما با موفقیت انجام شد|پرداخت با موفقیت انجام شد/).first()).toBeVisible({ timeout: 15_000 });

    const resultUrl = new URL(page.url());
    const orderNumber = resultUrl.searchParams.get('order') || '';
    expect(orderNumber).toBeTruthy();
    expect(orderNumber).toBe(committed);

    // 4. Verify tracking page reflects confirmed order state & cart cleared purchased item
    await page.goto(`${WEB_URL}/track-order?order=${encodeURIComponent(orderNumber)}`, {
      waitUntil: 'networkidle',
    });
    await page.getByPlaceholder('09123456789').fill(customerPhone);
    await page.getByRole('button', { name: 'استعلام وضعیت سفارش' }).click();
    await expect(page.getByText('تأیید پرداخت').first()).toBeVisible();

    const cartAfterRes = await request.get(`${API_URL}/cart`, {
      headers: { Authorization: `Bearer ${parsedAuth.token}`, Accept: 'application/json' },
    });
    expect(cartAfterRes.ok()).toBeTruthy();
    const cartAfter = (await cartAfterRes.json()) as {
      items?: Array<{ productId?: string }>;
      totalQuantity?: number;
    };
    expect(Array.isArray(cartAfter.items) ? cartAfter.items.length : -1).toBe(0);
    expect(cartAfter.totalQuantity).toBe(0);
    expect(errors).toEqual([]);
    await ctx.close();
  });

  test('T02/T09/T15: Admin login on Desktop & Mobile, RBAC STAFF isolation & 409 VERSION_CONFLICT', async ({
    browser,
    request,
  }) => {
    const adminSession = await getAdminSession(request);
    const staffPhone = '09123450002';
    const staffInitial = await otpLoginApi(request, staffPhone);

    const promoteRes = await request.patch(`${API_URL}/admin/users/${staffInitial.user.id}/role`, {
      headers: { Authorization: `Bearer ${adminSession.token}`, Accept: 'application/json' },
      data: { role: 'STAFF' },
    });
    expect(promoteRes.ok(), `Promote staff HTTP ${promoteRes.status()}`).toBeTruthy();

    // STAFF gets 403 on ADMIN-only catalog & finance endpoints
    const staffProductsRes = await request.get(`${API_URL}/admin/products`, {
      headers: { Authorization: `Bearer ${staffInitial.token}`, Accept: 'application/json' },
    });
    expect(staffProductsRes.status()).toBe(403);

    const staffFinanceRes = await request.get(`${API_URL}/admin/finance/report`, {
      headers: { Authorization: `Bearer ${staffInitial.token}`, Accept: 'application/json' },
    });
    expect(staffFinanceRes.status()).toBe(403);

    // STAFF succeeds on STAFF-allowed orders endpoint
    const staffOrdersRes = await request.get(`${API_URL}/admin/orders?page=1&count=10`, {
      headers: { Authorization: `Bearer ${staffInitial.token}`, Accept: 'application/json' },
    });
    expect(staffOrdersRes.ok()).toBeTruthy();

    // Optimistic Concurrency Check (T02): two edits using identical ifUpdatedAt -> second returns 409
    const adminProdRes = await request.get(`${API_URL}/admin/products?search=scarf-cotton-summer`, {
      headers: { Authorization: `Bearer ${adminSession.token}`, Accept: 'application/json' },
    });
    expect(adminProdRes.ok()).toBeTruthy();
    const prodList = (await adminProdRes.json()) as Array<{
      id: string;
      title: string;
      slug: string;
      basePrice: number;
      totalStock: number;
      productType: string;
      status: string;
      updatedAt: string;
    }>;
    const targetProd = prodList[0];
    expect(targetProd?.updatedAt).toBeTruthy();

    const firstPatch = await request.patch(`${API_URL}/admin/products/${targetProd.id}`, {
      headers: { Authorization: `Bearer ${adminSession.token}`, Accept: 'application/json' },
      data: {
        title: targetProd.title,
        slug: targetProd.slug,
        basePrice: targetProd.basePrice + 1000,
        totalStock: targetProd.totalStock,
        productType: targetProd.productType,
        status: targetProd.status,
        ifUpdatedAt: targetProd.updatedAt,
      },
    });
    expect(firstPatch.ok(), `First patch HTTP ${firstPatch.status()}`).toBeTruthy();
    const firstUpdated = (await firstPatch.json()) as { updatedAt: string };

    // Re-submit using the now-stale original timestamp (real concurrent tab conflict)
    const stalePatch = await request.patch(`${API_URL}/admin/products/${targetProd.id}`, {
      headers: { Authorization: `Bearer ${adminSession.token}`, Accept: 'application/json' },
      data: {
        title: `${targetProd.title} (stale)`,
        slug: targetProd.slug,
        basePrice: targetProd.basePrice,
        totalStock: targetProd.totalStock,
        productType: targetProd.productType,
        status: targetProd.status,
        ifUpdatedAt: targetProd.updatedAt,
      },
    });
    expect(stalePatch.status()).toBe(409);
    const conflictBody = (await stalePatch.json()) as { code?: string };
    expect(conflictBody.code).toBe('VERSION_CONFLICT');

    // Restore original price using fresh timestamp
    await request.patch(`${API_URL}/admin/products/${targetProd.id}`, {
      headers: { Authorization: `Bearer ${adminSession.token}`, Accept: 'application/json' },
      data: {
        title: targetProd.title,
        slug: targetProd.slug,
        basePrice: targetProd.basePrice,
        totalStock: targetProd.totalStock,
        productType: targetProd.productType,
        status: targetProd.status,
        ifUpdatedAt: firstUpdated.updatedAt,
      },
    });

    // Admin UI renders Finance widget, Products & Orders cleanly on Desktop and Mobile
    for (const viewport of [
      { width: 1280, height: 800 },
      { width: 390, height: 844 },
    ]) {
      const ctx = await browser.newContext({ viewport });
      const page = await ctx.newPage();
      const errors: string[] = [];
      page.on('pageerror', (err) => errors.push(err.message));

      await page.goto(`${WEB_URL}/admin`, { waitUntil: 'domcontentloaded' });
      await page.evaluate(
        ({ token, user }) => {
          localStorage.setItem('charghad_user_v1', JSON.stringify({ user, token }));
        },
        { token: adminSession.token, user: adminSession.user },
      );
      await page.goto(`${WEB_URL}/admin`, { waitUntil: 'networkidle' });
      await expect(page.getByText('مرکز مالی و حسابداری').first()).toBeVisible({ timeout: 15_000 });

      if (viewport.width > 1000) {
        // Exercise the real browser download with a deterministic 3-page finance response.
        await page.route('**/admin/finance/report?*', async route => {
          const url = new URL(route.request().url());
          if (!url.searchParams.has('page')) return route.continue();
          const current = Number(url.searchParams.get('page'));
          const rows = Array.from({length:501}, (_, i) => ({
            orderId: String(i + 1), orderNumber: 'C-' + i, status: 'PAID', subtotal: 1000,
            shippingCost: 50, discountAmount: 10, walletUsed: 40, gatewayAmount: 1000,
            grossAmount: 1040, refundedAmount: 10, netCollected: 1030,
          }));
          await route.fulfill({json: {page:current,total:501,totalPages:3,
            items:rows.slice((current - 1)*200, current*200)}});
        });
        const pending = page.waitForEvent('download');
        await page.getByRole('button', {name:'اکسل سفارش‌ها'}).click();
        const file = await (await pending).path();
        const check = `
import sys, zipfile, xml.etree.ElementTree as ET
with zipfile.ZipFile(sys.argv[1]) as archive:
    sheet = ET.fromstring(archive.read("xl/worksheets/sheet1.xml"))
    rows = sheet.findall(".//{*}row")
    assert len(rows) == 502, len(rows)
    ids = ["".join(row.find("{*}c").itertext()) for row in rows[1:]]
    assert len(set(ids)) == 501
`;
        execFileSync('python3', ['-c', check, file!]);
      }

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(4);
      expect(errors).toEqual([]);
      await ctx.close();
    }
  });

  test('T25: save and reload all page editors and upload then delete an unused image', async ({browser, request}) => {
    const admin = await getAdminSession(request);
    const ctx = await browser.newContext({viewport: {width: 1440, height: 900}});
    await ctx.addInitScript(session => localStorage.setItem('charghad_user_v1', JSON.stringify(session)), admin);
    const page = await ctx.newPage();
    const pages = ['صفحهٔ اصلی', 'درباره ما', 'تماس با ما', 'شرایط مرجوعی'];
    const choose = async (index: number) => {
      await page.locator('[aria-label="انتخاب صفحه"]').getByRole('button').nth(index).click();
      return page.locator('input[id^="page-content-"]').first();
    };
    await page.goto(WEB_URL + '/admin?tab=page-content', {waitUntil:'networkidle'});
    for (const [i, label] of pages.entries()) {
      const field = await choose(i);
      await field.fill('بررسی ' + label);
      const saved = page.waitForResponse(r => r.url().endsWith('/admin/settings') && r.request().method() === 'PATCH');
      await page.getByRole('button', {name:'ذخیرهٔ متن صفحه'}).click();
      expect((await saved).ok()).toBeTruthy();
      await expect(page.getByRole('button', {name:'ذخیرهٔ متن صفحه'})).toBeDisabled();
    }
    await page.reload({waitUntil:'networkidle'});
    for (const [i, label] of pages.entries()) {
      await expect(await choose(i)).toHaveValue('بررسی ' + label);
    }
    await page.goto(WEB_URL + '/admin?tab=media', {waitUntil:'networkidle'});
    const uploaded = page.waitForResponse(r => r.url().endsWith('/media') && r.request().method() === 'POST');
    const png = await page.screenshot({type:'png', clip:{x:0,y:0,width:32,height:32}});
    await page.locator('input[type=file]').first().setInputFiles({name:'ci-sample.png',mimeType:'image/png',buffer:png});
    const response = await uploaded;
    expect(response.status()).toBe(201);
    const image = await response.json();
    const remove = page.getByRole('button', {name:'حذف ' + image.name, exact:true});
    page.once('dialog', dialog => dialog.accept());
    const deleted = page.waitForResponse(r => r.url().includes('/media/') && r.request().method() === 'DELETE');
    await remove.click();
    expect((await deleted).ok()).toBeTruthy();
    await expect(remove).toHaveCount(0);
    await ctx.close();
  });

  test('T18: Maintenance mode returns 503 for guests and grants access via ?preview= server check + signed HttpOnly cookie', async ({
    browser,
    request,
  }) => {
    const adminSession = await getAdminSession(request);
    const previewSecret = 'e2e-preview-secret-77';

    // Enable maintenance mode & set preview secret
    const resUx = await request.patch(`${API_URL}/admin/settings`, {
      headers: { Authorization: `Bearer ${adminSession.token}`, Accept: 'application/json' },
      data: {
        key: 'storefrontUx',
        value: {
          maintenance: {
            enabled: true,
            mode: 'maintenance',
            theme: 'dark',
            title: 'به‌روزرسانی موقت چارقد',
            message: 'تست نگهداری E2E',
          },
        },
      },
    });
    expect(resUx.ok(), `Maintenance storefrontUx HTTP ${resUx.status()}`).toBeTruthy();

    const resPriv = await request.patch(`${API_URL}/admin/settings`, {
      headers: { Authorization: `Bearer ${adminSession.token}`, Accept: 'application/json' },
      data: { key: 'maintenancePrivate', value: { previewKey: previewSecret } },
    });
    expect(resPriv.ok(), `Maintenance previewKey HTTP ${resPriv.status()}`).toBeTruthy();

    try {
      // Wait for proxy.ts MAINT_TTL cache (15s) to refresh to enabled
      await expect
        .poll(
          async () => {
            const guestRes = await request.get(`${WEB_URL}/shop`);
            return guestRes.status();
          },
          { timeout: 25_000, intervals: [1000] },
        )
        .toBe(503);

      // Verify ?preview= redirects (stripping query) and sets signed HttpOnly cookie
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const page = await ctx.newPage();

      await page.goto(`${WEB_URL}/shop?preview=${encodeURIComponent(previewSecret)}`, {
        waitUntil: 'networkidle',
      });
      expect(page.url()).not.toContain('preview=');
      await expect(page.getByText('روسری نخی تابستانی قواره ۱۴۰').first()).toBeVisible();

      const cookies = await ctx.cookies();
      const previewCookie = cookies.find((c) => c.name === 'charghad_maint_preview');
      expect(previewCookie).toBeTruthy();
      expect(previewCookie?.httpOnly).toBe(true);
      expect(previewCookie?.value).not.toContain(previewSecret);

      // Reload without query still works via signed cookie
      const reloadRes = await page.reload({ waitUntil: 'networkidle' });
      expect(reloadRes?.status()).toBe(200);
      const rotated = await request.patch(API_URL + '/admin/settings', {
        headers: { Authorization: 'Bearer ' + adminSession.token, Accept: 'application/json' },
        data: { key: 'maintenancePrivate', value: { previewKey: previewSecret + '-new' } },
      });
      expect(rotated.ok()).toBeTruthy();
      await expect.poll(async () => (await ctx.request.get(WEB_URL + '/shop')).status(),
        { timeout: 25000, intervals: [1000] }).toBe(503);
      await ctx.close();
    } finally {
      await request.patch(`${API_URL}/admin/settings`, {
        headers: { Authorization: `Bearer ${adminSession.token}`, Accept: 'application/json' },
        data: { key: 'storefrontUx', value: { maintenance: { enabled: false } } },
      });
    }
  });
});
