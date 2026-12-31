'use client';

import { useState } from 'react';
import sanitizeHtml from 'sanitize-html';
import { ChevronDown, ChevronUp, HelpCircle } from 'lucide-react';
import type { StoreCategoryFaq } from '@/lib/catalog';

const SEO_SANITIZE_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [
    'h2', 'h3', 'h4', 'p', 'br', 'hr', 'strong', 'b', 'em', 'i', 'u', 's', 'mark',
    'ul', 'ol', 'li', 'blockquote', 'a', 'img', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'span', 'div',
  ],
  allowedAttributes: {
    a: ['href', 'title', 'target', 'rel'],
    img: ['src', 'alt', 'title', 'width', 'height'],
    '*': ['class'],
  },
  allowedSchemes: ['http', 'https', 'mailto', 'tel'],
  transformTags: {
    a: (tagName, attribs) => ({
      tagName,
      attribs:
        attribs.target === '_blank'
          ? { ...attribs, rel: 'noopener noreferrer' }
          : attribs,
    }),
  },
};

export function CategorySeoSection({
  categoryName,
  htmlContent,
  faqs,
}: {
  categoryName: string;
  htmlContent?: string | null;
  faqs?: StoreCategoryFaq[] | null;
}) {
  const [expanded, setExpanded] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const sanitized = htmlContent?.trim() ? sanitizeHtml(htmlContent, SEO_SANITIZE_OPTIONS) : '';
  // Wrap sanitized tables in a scrollable container so mobile viewports never squeeze columns.
  const cleanHtml = sanitized
    ? sanitized
        .replace(/<table(\b[^>]*)>/gi, '<div class="my-4 w-full overflow-x-auto rounded-xl border border-stone-200 [scrollbar-width:thin]"><table$1>')
        .replace(/<\/table>/gi, '</table></div>')
    : '';
  const validFaqs = Array.isArray(faqs)
    ? faqs.filter((f) => f && typeof f.question === 'string' && f.question.trim() && typeof f.answer === 'string' && f.answer.trim())
    : [];

  if (!cleanHtml && validFaqs.length === 0) return null;

  const isLongContent = cleanHtml.replace(/<[^>]+>/g, '').length > 420;

  return (
    <section aria-label={`توضیحات تخصصی ${categoryName}`} className="store-container pb-14 pt-4">
      {cleanHtml && (
        <div className="rounded-3xl border border-line-light bg-white p-4 shadow-[0_8px_28px_rgba(30,24,24,0.03)] sm:p-8">
          <div className="relative">
            <article
              className={`prose-seo max-w-none text-sm leading-8 text-stone-700 [&_a]:font-bold [&_a]:text-brand [&_a]:underline-offset-4 hover:[&_a]:underline [&_blockquote]:my-4 [&_blockquote]:border-r-4 [&_blockquote]:border-brand [&_blockquote]:bg-pink-50/40 [&_blockquote]:px-4 [&_blockquote]:py-2 [&_h2]:mt-6 [&_h2]:mb-3 [&_h2]:text-lg [&_h2]:font-black [&_h2]:text-[#1C1917] [&_h3]:mt-5 [&_h3]:mb-2 [&_h3]:text-base [&_h3]:font-extrabold [&_h3]:text-[#1C1917] [&_li]:my-1 [&_ol]:my-3 [&_ol]:list-decimal [&_ol]:pr-6 [&_p]:mb-3 [&_table]:w-full [&_table]:min-w-[520px] [&_table]:border-collapse [&_table]:text-xs [&_td]:border-t [&_td]:border-l [&_td]:border-stone-200 [&_td]:px-3 [&_td]:py-2.5 [&_td:last-child]:border-l-0 [&_th]:border-l [&_th]:border-stone-200 [&_th]:bg-stone-50 [&_th]:px-3 [&_th]:py-2.5 [&_th]:text-right [&_th]:font-extrabold [&_th]:text-stone-800 [&_th:last-child]:border-l-0 [&_ul]:my-3 [&_ul]:list-disc [&_ul]:pr-6 ${
                isLongContent && !expanded ? 'max-h-[260px] overflow-hidden' : ''
              }`}
              dangerouslySetInnerHTML={{ __html: cleanHtml }}
            />
            {isLongContent && !expanded && (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-white via-white/90 to-transparent" />
            )}
          </div>

          {isLongContent && (
            <div className="mt-4 flex justify-center border-t border-stone-100 pt-4">
              <button
                type="button"
                onClick={() => setExpanded((prev) => !prev)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-stone-200 bg-stone-50 px-5 py-2 text-xs font-bold text-[#1C1917] transition hover:border-brand hover:bg-pink-50 hover:text-brand"
              >
                {expanded ? (
                  <>
                    <span>بستن توضیحات</span>
                    <ChevronUp className="h-4 w-4" />
                  </>
                ) : (
                  <>
                    <span>مشاهده کامل توضیحات {categoryName}</span>
                    <ChevronDown className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )}

      {validFaqs.length > 0 && (
        <div className="mt-6 rounded-3xl border border-line-light bg-white p-6 shadow-[0_8px_28px_rgba(30,24,24,0.03)] sm:p-8">
          <div className="mb-5 flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand/10 text-brand">
              <HelpCircle className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-black text-[#1C1917]">سوالات متداول درباره {categoryName}</h2>
              <p className="text-xs text-stone-500">پاسخ پرتکرارترین پرسش‌های خریداران چارقد</p>
            </div>
          </div>

          <div className="divide-y divide-stone-100">
            {validFaqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={idx} className="py-3">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="flex w-full cursor-pointer items-center justify-between gap-3 text-right text-sm font-extrabold text-[#1C1917] transition hover:text-brand"
                  >
                    <span>{faq.question}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-stone-400 transition-transform duration-300 ease-out ${isOpen ? 'rotate-180 text-brand' : ''}`}
                    />
                  </button>
                  <div
                    className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
                      isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                    }`}
                  >
                    <div className="overflow-hidden">
                      <p className="pt-2.5 text-xs leading-7 text-stone-600">{faq.answer}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
