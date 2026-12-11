'use client';

import { useId, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { MediaLibrary, MediaUploadButton, mediaUrl } from './MediaLibrary';

export function AdminImageField({ label, value, onChange, apiBase, token, removable = false, onBusyChange }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  apiBase: string;
  token: string;
  removable?: boolean;
  onBusyChange: (busy: boolean) => void;
}) {
  const { user } = useAuth();
  const id = useId();
  const [libraryOpen, setLibraryOpen] = useState(false);
  const canUseMedia = user?.role === 'ADMIN' || user?.role === 'STAFF';

  function choose(url: string) {
    onChange(url);
    setLibraryOpen(false);
  }

  return (
    <div role="group" aria-label={label} className="min-w-0 space-y-2">
      <label htmlFor={id} className="block text-xs font-bold text-stone-700">{label}</label>
      <input id={id} type="text" dir="ltr" value={value} onChange={(event) => onChange(event.target.value)} className="w-full rounded-xl border border-stone-200 px-3 py-2 font-mono text-xs focus:border-pink-500" />
      <div className="flex flex-wrap items-center gap-2">
        {canUseMedia && <>
          <MediaUploadButton apiBase={apiBase} token={token} multiple={false} onBusyChange={onBusyChange}
            onUploaded={([image]) => { if (image) choose(mediaUrl(apiBase, image.id)); }} />
          <button type="button" aria-expanded={libraryOpen} onClick={() => setLibraryOpen(!libraryOpen)} className="rounded-xl border border-stone-200 px-3 py-2 text-xs font-bold text-stone-700 hover:border-pink-300">
            {libraryOpen ? 'بستن کتابخانهٔ رسانه' : 'انتخاب از رسانه'}
          </button>
        </>}
        {removable && value && (
          <button type="button" onClick={() => onChange('')} aria-label={`حذف ${label}`} className="inline-flex items-center gap-1 rounded-xl border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700">
            <Trash2 aria-hidden="true" className="h-3.5 w-3.5" /> حذف تصویر
          </button>
        )}
      </div>
      {value.trim() && <img src={value.trim()} alt={`پیش‌نمایش ${label}`} className="h-20 max-w-full rounded-lg border border-stone-200 object-contain" />}
      {libraryOpen && canUseMedia && <MediaLibrary apiBase={apiBase} token={token} selectedUrls={[value]} onSelect={choose} selectLabel="انتخاب تصویر" />}
    </div>
  );
}
