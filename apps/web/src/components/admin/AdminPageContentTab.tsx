'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ExternalLink, Save } from 'lucide-react';
import { toast } from 'sonner';
import { PAGE_CONTENT, pageContentHref, pageContentKey, resolvePageContent, type PageContentSlug } from '@/lib/page-content';

interface AdminPageContentTabProps {
  initialPage?: PageContentSlug;
  settings: Record<string, Record<string, unknown>>;
  status: 'loading' | 'ready' | 'error';
  apiBase: string;
  token: string;
  onSaved: (key: string, value: Record<string, string>) => void;
}

const pages = Object.keys(PAGE_CONTENT) as PageContentSlug[];
const fieldClass = 'w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm text-stone-900 focus-visible:outline-2 focus-visible:outline-[var(--brand-primary)]';

export function AdminPageContentTab({ initialPage, settings, status, apiBase, token, onSaved }: AdminPageContentTabProps) {
  const [page, setPage] = useState(initialPage ?? 'about-us');
  const key = pageContentKey(page);
  return (
    <section className="space-y-5 rounded-2xl border border-stone-200 bg-white p-4 sm:p-6">
      <div className="flex flex-wrap gap-2" aria-label="انتخاب صفحه">
        {pages.map((slug) => (
          <button
            type="button"
            key={slug}
            aria-pressed={page === slug}
            onClick={() => setPage(slug)}
            className="rounded-xl border border-stone-200 px-4 py-2 text-sm font-bold text-stone-700 aria-pressed:border-pink-200 aria-pressed:bg-pink-50 aria-pressed:text-pink-800"
          >
            {PAGE_CONTENT[slug].name}
          </button>
        ))}
      </div>
      {status === 'ready' ? (
        <PageContentForm key={page} page={page} saved={settings[key]} apiBase={apiBase} token={token} onSaved={onSaved} />
      ) : (
        <p role="status" className="text-sm text-stone-600">
          {status === 'loading' ? 'در حال دریافت متن صفحه…' : 'دریافت متن صفحه ناموفق بود. از دکمهٔ بروزرسانی پنل دوباره تلاش کنید.'}
        </p>
      )}
    </section>
  );
}

function PageContentForm({ page, saved, apiBase, token, onSaved }: {
  page: PageContentSlug;
  saved?: Record<string, unknown>;
  apiBase: string;
  token: string;
  onSaved: AdminPageContentTabProps['onSaved'];
}) {
  const [changes, setChanges] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const values: Record<string, string> = { ...resolvePageContent(page, saved), ...changes };
  const fields = Object.entries(PAGE_CONTENT[page].fields);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = values.title?.trim();
    if (title === '') {
      toast.error('عنوان صفحه را وارد کنید.');
      return;
    }

    const key = pageContentKey(page);
    const value = title === undefined ? values : { ...values, title };
    setSaving(true);
    try {
      const response = await fetch(`${apiBase}/admin/settings`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ key, value }),
      });
      if (!response.ok) {
        toast.error('ذخیرهٔ متن صفحه انجام نشد.');
        return;
      }

      onSaved(key, value);
      setChanges({});
      toast.success('متن صفحه ذخیره شد.');
    } catch {
      toast.error('ارتباط با سرور برقرار نشد.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-black text-stone-900">
          {page === 'home' ? 'ویرایش صفحهٔ اصلی' : `ویرایش صفحهٔ ${PAGE_CONTENT[page].name}`}
        </h2>
        <div className="flex flex-wrap gap-3 text-sm font-bold text-pink-700">
          {page === 'home' && <Link prefetch={false} href="/v2" className="hover:underline">مشاهدهٔ نسخهٔ مدرن</Link>}
          <Link prefetch={false} href={pageContentHref(page)} className="inline-flex items-center gap-1.5 hover:underline">
            <ExternalLink aria-hidden="true" className="h-4 w-4" />
            مشاهدهٔ صفحه
          </Link>
        </div>
      </div>
      {page === 'home' && (
        <Link href="/admin?tab=banners" className="inline-flex rounded-lg bg-stone-100 px-3 py-2 text-sm font-bold text-stone-800 hover:bg-stone-200">
          ویرایش عنوان و متن بنرها و اسلایدر
        </Link>
      )}
      <fieldset disabled={saving} className="grid gap-4 sm:grid-cols-2">
        {fields.map(([name, { label, multiline }]) => {
          const props = {
            id: `page-content-${name}`,
            value: values[name],
            onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
              const value = event.target.value;
              setChanges((current) => ({ ...current, [name]: value }));
            },
            className: fieldClass,
          };
          return (
            <div key={name} className={`space-y-1.5 text-xs font-bold text-stone-700 ${multiline ? 'sm:col-span-2' : ''}`}>
              <label htmlFor={props.id} className="block">{label}</label>
              {multiline ? <textarea rows={3} {...props} /> : <input type="text" required={name === 'title'} {...props} />}
            </div>
          );
        })}
      </fieldset>
      <button
        type="submit"
        disabled={saving || !Object.keys(changes).length}
        className="inline-flex items-center gap-2 rounded-xl bg-[var(--brand-primary)] px-5 py-3 text-sm font-bold text-white hover:bg-[var(--brand-primary-hover)] disabled:opacity-50"
      >
        <Save aria-hidden="true" className="h-4 w-4" />
        {saving ? 'در حال ذخیره…' : 'ذخیرهٔ متن صفحه'}
      </button>
    </form>
  );
}
