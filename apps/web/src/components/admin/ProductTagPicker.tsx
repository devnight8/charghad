'use client';

import { useEffect, useState } from 'react';
import { Plus, Tag as TagIcon, X } from 'lucide-react';
import { toast } from 'sonner';
import { toEnglishSlug } from '@/lib/persian-slug';

export interface SimpleTagItem {
  id: string;
  name: string;
  slug: string;
}

export function ProductTagPicker({
  selectedIds,
  onChange,
  apiBase,
  token,
}: {
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  apiBase: string;
  token: string;
}) {
  const [allTags, setAllTags] = useState<SimpleTagItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`${apiBase}/admin/tags`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    })
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (active && Array.isArray(data)) {
          setAllTags(data.map((t) => ({ id: String(t.id), name: String(t.name), slug: String(t.slug) })));
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [apiBase, token]);

  const toggle = (id: string) => {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((x) => x !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  };

  const handleQuickCreate = async () => {
    const cleanName = newName.trim();
    if (!cleanName || creating) return;
    const slug = toEnglishSlug(cleanName);
    if (!slug) {
      toast.error('نام برچسب معتبر نیست.');
      return;
    }
    setCreating(true);
    try {
      const res = await fetch(`${apiBase}/admin/tags`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: cleanName,
          slug,
          seoNoIndex: true,
          isActive: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.message || 'ساخت برچسب انجام نشد.');
      const created: SimpleTagItem = { id: String(data.id), name: String(data.name), slug: String(data.slug) };
      setAllTags((prev) => [created, ...prev.filter((t) => t.id !== created.id)]);
      if (!selectedIds.includes(created.id)) {
        onChange([...selectedIds, created.id]);
      }
      setNewName('');
      toast.success(`برچسب «${created.name}» ساخته و متصل شد (پیش‌فرض noindex).`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'خطا در ساخت برچسب.');
    } finally {
      setCreating(false);
    }
  };

  const selectedTags = allTags.filter((t) => selectedIds.includes(t.id));

  return (
    <div className="space-y-2.5 text-xs">
      {selectedTags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selectedTags.map((tag) => (
            <span
              key={tag.id}
              className="inline-flex max-w-full items-center gap-1 break-words rounded-full bg-pink-50 px-2.5 py-1 text-[11px] font-bold text-brand"
            >
              <TagIcon className="h-3 w-3 shrink-0" />
              <span className="min-w-0 break-words">{tag.name}</span>
              <button
                type="button"
                onClick={() => toggle(tag.id)}
                className="shrink-0 cursor-pointer rounded-full p-1.5 hover:bg-pink-100"
                aria-label={`حذف ${tag.name}`}
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="flex gap-2">
        <input
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              void handleQuickCreate();
            }
          }}
          placeholder="نام برچسب جدید (مثلاً: چادر ندا بویینگ)"
          className="h-10 min-w-0 flex-1 rounded-xl border border-stone-200 bg-white px-3 text-base outline-none focus:border-[var(--brand-primary)] sm:text-xs"
        />
        <button
          type="button"
          disabled={creating || !newName.trim()}
          onClick={() => void handleQuickCreate()}
          className="inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-1 rounded-xl border border-stone-200 bg-stone-50 px-3 text-[11px] font-bold text-stone-700 transition hover:border-brand hover:bg-pink-50 hover:text-brand disabled:opacity-45"
        >
          <Plus className="h-3.5 w-3.5" />
          {creating ? '...' : 'افزودن'}
        </button>
      </div>

      {loading ? (
        <p className="text-[11px] text-stone-400">در حال دریافت برچسب‌ها…</p>
      ) : allTags.length > 0 ? (
        <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto rounded-xl border border-stone-100 bg-stone-50/70 p-2">
          {allTags.map((tag) => {
            const active = selectedIds.includes(tag.id);
            return (
              <button
                key={tag.id}
                type="button"
                onClick={() => toggle(tag.id)}
                className={`min-h-8 max-w-full cursor-pointer break-words rounded-full px-3 py-1.5 text-[11px] font-bold transition ${
                  active
                    ? 'bg-brand text-white shadow-2xs'
                    : 'bg-white text-stone-600 ring-1 ring-stone-200 hover:ring-brand/50'
                }`}
              >
                {tag.name}
              </button>
            );
          })}
        </div>
      ) : (
        <p className="text-[11px] text-stone-400">هنوز برچسبی تعریف نشده است؛ از کادر بالا بسازید.</p>
      )}
    </div>
  );
}
