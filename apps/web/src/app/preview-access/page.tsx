'use client';

import { useState, type FormEvent } from 'react';
import { notFound, useRouter } from 'next/navigation';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';
const loginRoutes = ['/admin', '/checkout', '/my-account'];

export default function PreviewAccessPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  if (process.env.NEXT_PUBLIC_PREVIEW !== 'true') notFound();

  async function activate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError('');
    try {
      const response = await fetch(`${API_URL}/auth/preview-otp/activate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      if (!response.ok) {
        setError(response.status === 401 ? 'رمز دسترسی اشتباه است.' : 'فعال‌سازی انجام نشد. دوباره تلاش کنید.');
        return;
      }
      const returnTo = new URLSearchParams(window.location.search).get('returnTo');
      setPassword('');
      router.replace(returnTo && loginRoutes.includes(returnTo) ? returnTo : '/my-account');
    } catch {
      setError('اتصال به نسخهٔ تستی برقرار نشد.');
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="store-container flex min-h-[50vh] items-center justify-center py-10">
      <form onSubmit={activate} className="w-full max-w-sm space-y-4 rounded-2xl border border-stone-200 bg-white p-6">
        <h1 className="text-lg font-black text-stone-900">فعال‌سازی مرورگر تست</h1>
        <p className="text-sm leading-6 text-stone-600">رمز نسخهٔ تستی را از تنظیمات Render وارد کنید. فعال‌سازی این مرورگر هفت روز اعتبار دارد.</p>
        <label htmlFor="preview-access-password" className="block text-sm font-bold text-stone-700">رمز نسخهٔ تستی</label>
        <input id="preview-access-password" name="password" type="password" dir="ltr" autoComplete="off" maxLength={128} required value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-xl border border-stone-200 px-3 py-2" />
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <button type="submit" disabled={pending} className="w-full rounded-xl bg-[#1C1917] px-4 py-3 text-sm font-bold text-white disabled:opacity-60">
          {pending ? 'در حال فعال‌سازی…' : 'فعال‌سازی مرورگر'}
        </button>
      </form>
    </div>
  );
}
