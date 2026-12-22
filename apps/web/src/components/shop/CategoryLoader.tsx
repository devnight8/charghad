'use client';

import { useEffect, useState } from 'react';
import { notFound } from 'next/navigation';
import { fetchLiveCategoryBySlug, type CategoryResult } from '@/lib/api';
import { CategoryContent } from './CategoryContent';

export function CategoryLoader({ slug }: { slug: string }) {
  const [result, setResult] = useState<CategoryResult | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    fetchLiveCategoryBySlug(slug).then((data) => {
      if (active) setResult(data);
    });
    return () => { active = false; };
  }, [slug, attempt]);

  if (result?.status === 'missing') notFound();
  if (result?.status === 'found') {
    const { category } = result;
    return (
      <>
        <title>{category.seoTitle?.trim() || category.name + ' | حجاب‌سرای چارقد'}</title>
        {category.seoNoIndex && <meta name="robots" content="noindex, follow" />}
        <CategoryContent category={category} products={null} />
      </>
    );
  }

  return (
    <div className="store-container py-16 text-center text-sm" role="status">
      {result ? (
        <>
          <p>ارتباط با فروشگاه برقرار نشد.</p>
          <button type="button" className="mt-4 rounded-full border border-line px-5 py-2 font-bold"
            onClick={() => { setResult(null); setAttempt((value) => value + 1); }}>
            تلاش دوباره
          </button>
        </>
      ) : 'در حال دریافت دسته‌بندی…'}
    </div>
  );
}
