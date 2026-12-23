'use client';

import { useState } from 'react';

export function SeoScoreAnalyzer({
  entityLabel,
  title,
  seoTitle,
  seoDescription,
  htmlContent,
  minWords = 200,
}: {
  entityLabel: string;
  title: string;
  seoTitle: string;
  seoDescription: string;
  htmlContent: string;
  minWords?: number;
}) {
  const [focusKeyword, setFocusKeyword] = useState('');

  const kw = focusKeyword.trim().toLowerCase();
  const effectiveTitle = (seoTitle || title || '').trim();
  const effectiveDesc = (seoDescription || '').trim();
  const plainText = (htmlContent || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const words = plainText ? plainText.split(' ').filter(Boolean).length : 0;
  const hasH2 = /<h2\b/i.test(htmlContent || '');
  const hasLink = /<a\b[^>]*href=/i.test(htmlContent || '');

  const checks = [
    {
      ok: effectiveTitle.length >= 30 && effectiveTitle.length <= 65,
      label: `طول عنوان سئو (${effectiveTitle.length} کاراکتر — بهینه ۳۰ تا ۶۵)`,
    },
    {
      ok: effectiveDesc.length >= 110 && effectiveDesc.length <= 165,
      label: `طول توضیحات متا (${effectiveDesc.length} کاراکتر — بهینه ۱۱۰ تا ۱۶۵)`,
    },
    {
      ok: words >= minWords,
      label: `حجم محتوا (${words.toLocaleString('fa-IR')} کلمه — توصیه حداقل ${minWords.toLocaleString('fa-IR')} کلمه)`,
    },
    {
      ok: hasH2,
      label: 'استفاده از زیرتیتر H2 در متن برای ساختار سئو',
    },
    {
      ok: hasLink,
      label: 'وجود حداقل یک لینک داخلی در متن',
    },
    ...(kw
      ? [
          {
            ok: effectiveTitle.toLowerCase().includes(kw),
            label: 'وجود کلمه کلیدی کانونی در عنوان سئو',
          },
          {
            ok: effectiveDesc.toLowerCase().includes(kw),
            label: 'وجود کلمه کلیدی کانونی در توضیحات متا',
          },
          {
            ok: plainText.toLowerCase().includes(kw),
            label: 'وجود کلمه کلیدی کانونی در متن محتوا',
          },
        ]
      : []),
  ];

  const score = Math.round((checks.filter((c) => c.ok).length / checks.length) * 100);

  return (
    <div className="space-y-3 rounded-2xl border border-stone-200 bg-stone-50/80 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-black text-stone-800">آنالیز زنده سئو {entityLabel}</span>
        <span
          className={`rounded-full px-3 py-1 text-xs font-black ${
            score >= 75
              ? 'bg-emerald-100 text-emerald-700'
              : score >= 50
                ? 'bg-amber-100 text-amber-700'
                : 'bg-red-100 text-red-700'
          }`}
        >
          امتیاز سئو: {score.toLocaleString('fa-IR')}٪
        </span>
      </div>

      <div>
        <input
          type="text"
          value={focusKeyword}
          onChange={(e) => setFocusKeyword(e.target.value)}
          placeholder="کلمه کلیدی کانونی برای بررسی دقیق‌تر (اختیاری، مثلاً: چادر عربی کن‌کن)"
          className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs outline-none focus:border-[var(--brand-primary)]"
        />
      </div>

      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
        {checks.map((c) => (
          <div key={c.label} className="flex items-center gap-1.5 text-[11px]">
            <span className={c.ok ? 'font-black text-emerald-600' : 'text-amber-600'}>
              {c.ok ? '✓' : '○'}
            </span>
            <span className={c.ok ? 'text-stone-700' : 'text-stone-500'}>{c.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
