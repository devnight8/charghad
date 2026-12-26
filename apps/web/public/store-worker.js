const FONT_CACHE = 'charghad-offline-fonts-v1';
const OFFLINE_FONTS = [
  '/fonts/iransansx/IRANSansXFaNum-Regular.woff2',
  '/fonts/iransansx/IRANSansXFaNum-Bold.woff2',
  '/fonts/iransansx/IRANSansXFaNum-Black.woff2',
];

const OFFLINE_HTML = `<!doctype html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>اتصال برقرار نیست | حجاب‌سرای چارقد</title>
  <style>
    @font-face {
      font-family: 'IRANSansXFaNum';
      src: url('/fonts/iransansx/IRANSansXFaNum-Regular.woff2') format('woff2');
      font-weight: 400;
      font-display: swap;
    }
    @font-face {
      font-family: 'IRANSansXFaNum';
      src: url('/fonts/iransansx/IRANSansXFaNum-Bold.woff2') format('woff2');
      font-weight: 700;
      font-display: swap;
    }
    @font-face {
      font-family: 'IRANSansXFaNum';
      src: url('/fonts/iransansx/IRANSansXFaNum-Black.woff2') format('woff2');
      font-weight: 900;
      font-display: swap;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
      font-family: 'IRANSansXFaNum', Tahoma, "Segoe UI", system-ui, sans-serif;
      color: #1c1917;
      background:
        radial-gradient(circle at 80% 18%, rgba(236, 72, 153, 0.12), transparent 36%),
        radial-gradient(circle at 18% 82%, rgba(219, 39, 119, 0.08), transparent 40%),
        #faf9f7;
    }
    .card {
      width: 100%;
      max-width: 440px;
      background: rgba(255, 255, 255, 0.94);
      border: 1px solid rgba(28, 25, 23, 0.08);
      border-radius: 28px;
      padding: 36px 28px 30px;
      text-align: center;
      box-shadow: 0 24px 60px -24px rgba(28, 25, 23, 0.18);
    }
    .brand {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      font-weight: 700;
      color: #db2777;
      background: #fdf2f8;
      border: 1px solid #fbcfe8;
      border-radius: 999px;
      padding: 6px 14px;
      margin-bottom: 24px;
    }
    .icon-wrap {
      width: 72px;
      height: 72px;
      margin: 0 auto 20px;
      border-radius: 22px;
      background: linear-gradient(135deg, #fdf2f8 0%, #fce7f3 100%);
      border: 1px solid #fbcfe8;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #db2777;
    }
    h1 {
      font-size: 22px;
      font-weight: 900;
      letter-spacing: -0.02em;
      margin-bottom: 10px;
    }
    p {
      font-size: 13.5px;
      line-height: 1.9;
      color: #57534e;
      margin-bottom: 24px;
    }
    .actions {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
    }
    .btn {
      flex: 1 1 140px;
      height: 46px;
      border-radius: 14px;
      font-family: inherit;
      font-size: 13.5px;
      font-weight: 700;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      transition: transform 0.15s ease, background-color 0.2s ease, box-shadow 0.2s ease;
    }
    .btn:active { transform: scale(0.98); }
    .btn-primary {
      border: none;
      color: #fff;
      background: linear-gradient(135deg, #ec4899 0%, #db2777 100%);
      box-shadow: 0 10px 24px -10px rgba(219, 39, 119, 0.7);
    }
    .btn-primary:hover { background: linear-gradient(135deg, #db2777 0%, #be185d 100%); }
    .btn-secondary {
      border: 1px solid #e7e5e4;
      background: #fff;
      color: #44403c;
    }
    .btn-secondary:hover { background: #f5f5f4; }
    .hint {
      margin-top: 18px;
      padding-top: 16px;
      border-top: 1px solid #f5f5f4;
      font-size: 11.5px;
      color: #78716c;
    }
    .dot {
      display: inline-block;
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #f59e0b;
      margin-left: 6px;
      vertical-align: middle;
      animation: pulse 1.6s infinite;
    }
    @keyframes pulse {
      0%, 100% { opacity: 1; transform: scale(1); }
      50% { opacity: 0.4; transform: scale(0.85); }
    }
  </style>
</head>
<body>
  <main class="card">
    <div class="brand">حجاب‌سرای چارقد</div>
    <div class="icon-wrap" aria-hidden="true">
      <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
        <path d="M2 2l20 20" />
        <path d="M8.5 16.5a5 5 0 0 1 7 0" />
        <path d="M2 8.82a15 15 0 0 1 4.17-2.65" />
        <path d="M10.66 5c4.01-.36 8.14.9 11.34 3.76" />
        <path d="M16.85 11.25a10 10 0 0 1 2.22 1.68" />
        <path d="M5 12.86a10 10 0 0 1 5.17-2.69" />
        <line x1="12" y1="20" x2="12.01" y2="20" />
      </svg>
    </div>
    <h1>اتصال برقرار نیست</h1>
    <p>
      ارتباط با سرور موقتاً قطع شده است. لطفاً اتصال اینترنت یا VPN خود را بررسی کنید و دوباره تلاش کنید.
    </p>
    <div class="actions">
      <button type="button" class="btn btn-primary" onclick="location.reload()">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
          <path d="M21 3v5h-5" />
        </svg>
        تلاش مجدد
      </button>
      <button type="button" class="btn btn-secondary" onclick="history.length > 1 ? history.back() : (location.href='/')">
        بازگشت
      </button>
    </div>
    <div class="hint">
      <span class="dot"></span>
      به‌محض برقراری اینترنت، صفحه به‌صورت خودکار بازخوانی می‌شود.
    </div>
  </main>
  <script>
    window.addEventListener('online', function () {
      location.reload();
    });
  </script>
</body>
</html>`;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(FONT_CACHE).then((cache) => cache.addAll(OFFLINE_FONTS)).catch(() => {}),
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k.startsWith('charghad-offline-') && k !== FONT_CACHE).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

async function fetchWithRetry(request) {
  try {
    return await fetch(request);
  } catch {
    await new Promise((r) => setTimeout(r, 600));
    return fetch(request);
  }
}

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  if (OFFLINE_FONTS.includes(url.pathname)) {
    event.respondWith(
      caches.match(event.request).then(
        (cached) =>
          cached ||
          fetch(event.request).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(FONT_CACHE).then((cache) => cache.put(event.request, copy)).catch(() => {});
            }
            return res;
          }),
      ),
    );
    return;
  }

  if (event.request.mode !== 'navigate' || event.request.method !== 'GET') return;
  event.respondWith(
    fetchWithRetry(event.request).catch(
      () =>
        new Response(OFFLINE_HTML, {
          status: 503,
          headers: { 'Content-Type': 'text/html; charset=utf-8' },
        }),
    ),
  );
});
