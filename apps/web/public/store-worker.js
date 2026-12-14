self.addEventListener('fetch', event => {
  if (event.request.mode !== 'navigate' || event.request.method !== 'GET') return;
  event.respondWith(fetch(event.request).catch(() => new Response(
    '<html lang="fa" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>چارقد</title><main style="padding:12%;font-family:Tahoma"><h1>اتصال برقرار نیست</h1><p>اتصال اینترنت را بررسی کنید و صفحه را دوباره بارگذاری کنید.</p></main></html>',
    { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
  )));
});
