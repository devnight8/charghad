'use client';

import { useEffect } from 'react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[Charghad Global Error]', error);
  }, [error]);

  return (
    <html lang="fa" dir="rtl">
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px 16px',
          fontFamily: 'Vazirmatn, IRANSansX, Tahoma, sans-serif',
          background:
            'radial-gradient(circle at 80% 15%, rgba(219, 39, 119, 0.12), transparent 40%), radial-gradient(circle at 20% 85%, rgba(245, 158, 11, 0.10), transparent 40%), #FAFAF9',
          color: '#1C1917',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: '520px',
            background: 'rgba(255,255,255,0.96)',
            border: '1px solid #E7E5E4',
            borderRadius: '24px',
            padding: '40px 28px',
            textAlign: 'center',
            boxShadow: '0 24px 60px -20px rgba(28, 25, 23, 0.18)',
          }}
        >
          <div
            style={{
              display: 'inline-block',
              padding: '6px 14px',
              borderRadius: '9999px',
              background: '#FFF1F2',
              color: '#BE123C',
              fontSize: '12px',
              fontWeight: 700,
              border: '1px solid #FECDD3',
            }}
          >
            خطای موقت سرور · حجاب‌سرای چارقد
          </div>

          <div
            style={{
              marginTop: '16px',
              fontSize: '88px',
              fontWeight: 900,
              lineHeight: 1.05,
              background: 'linear-gradient(270deg, #1C1917, #DB2777, #D97706)',
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              color: 'transparent',
            }}
          >
            ۵۰۰
          </div>

          <h1 style={{ margin: '12px 0 8px', fontSize: '20px', fontWeight: 900 }}>
            متأسفانه خطای موقتی رخ داد
          </h1>
          <p
            style={{
              margin: '0 auto',
              maxWidth: '380px',
              fontSize: '14px',
              lineHeight: 1.9,
              color: '#78716C',
            }}
          >
            لطفاً یک بار دیگر تلاش کنید. اگر مشکل ادامه داشت، چند لحظه بعد به صفحه اصلی برگردید.
          </p>

          {error.digest && (
            <div
              style={{
                marginTop: '16px',
                display: 'inline-block',
                padding: '6px 12px',
                borderRadius: '10px',
                background: '#F5F5F4',
                border: '1px solid #E7E5E4',
                fontSize: '11px',
                color: '#57534E',
                direction: 'ltr',
                fontFamily: 'monospace',
              }}
            >
              Ref: {error.digest}
            </div>
          )}

          <div
            style={{
              marginTop: '28px',
              display: 'flex',
              flexWrap: 'wrap',
              gap: '12px',
              justifyContent: 'center',
            }}
          >
            <button
              type="button"
              onClick={() => reset()}
              style={{
                cursor: 'pointer',
                border: 'none',
                borderRadius: '14px',
                padding: '12px 24px',
                fontSize: '14px',
                fontWeight: 700,
                color: '#FFFFFF',
                background: 'linear-gradient(270deg, #DB2777, #BE185D)',
                fontFamily: 'inherit',
              }}
            >
              تلاش مجدد
            </button>
            <a
              href="/"
              style={{
                textDecoration: 'none',
                borderRadius: '14px',
                padding: '12px 24px',
                fontSize: '14px',
                fontWeight: 700,
                color: '#1C1917',
                background: '#FFFFFF',
                border: '1px solid #D6D3D1',
              }}
            >
              صفحه اصلی
            </a>
          </div>
        </div>
      </body>
    </html>
  );
}
