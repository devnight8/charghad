'use client';

import { useState, type FormEvent } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export function PreviewAdminAccess() {
  const { grantPreviewAdminAccess } = useAuth();
  const [password, setPassword] = useState('');
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    try {
      if (await grantPreviewAdminAccess(password)) setPassword('');
    } finally {
      setPending(false);
    }
  }

  return (
    <details className="relative">
      <summary className="flex cursor-pointer list-none items-center gap-1.5 rounded-xl border border-pink-200 bg-pink-50 px-3 py-2 text-xs font-bold text-pink-800">
        <ShieldCheck aria-hidden="true" className="h-4 w-4" />
        دسترسی کامل مدیر
      </summary>
      <form onSubmit={submit} className="absolute start-0 top-full z-50 mt-2 w-72 max-w-[85vw] space-y-3 rounded-xl border border-stone-200 bg-white p-4 text-stone-900 shadow-lg">
        <label htmlFor="preview-admin-password" className="block text-xs font-bold">رمز مدیر تستی</label>
        <input id="preview-admin-password" name="password" dir="ltr" type="password" autoComplete="current-password" maxLength={128} required value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
        <button type="submit" disabled={pending} className="w-full rounded-lg bg-stone-900 px-3 py-2 text-xs font-bold text-white disabled:opacity-60">
          تأیید دسترسی کامل
        </button>
      </form>
    </details>
  );
}
