'use client';

import { useState, type FormEvent } from 'react';
import { useAuth } from '@/context/AuthContext';

const inputClass = 'w-full rounded-xl border border-stone-200 px-3 py-2 text-sm text-stone-900';

export function PreviewOtpLogin({ customer = false }: { customer?: boolean }) {
  const { sendPreviewOtp, verifyPreviewOtp } = useAuth();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [displayCode, setDisplayCode] = useState<string>();
  const [code, setCode] = useState('');
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const customerPhone = customer ? phone.trim() : undefined;
    setPending(true);
    try {
      if (displayCode) {
        await verifyPreviewOtp(password, code, customerPhone);
      } else {
        setDisplayCode(await sendPreviewOtp(password, customerPhone));
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3 text-start">
      {displayCode ? (
        <>
          <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-center text-sm font-bold text-emerald-800">
            کد تأیید تستی <strong dir="ltr" className="ms-2 font-mono text-lg">{displayCode}</strong>
          </div>
          <label className="block text-sm font-bold text-stone-700">
            کد تأیید
            <input className={inputClass} dir="ltr" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={code} onChange={(event) => setCode(event.target.value)} />
          </label>
        </>
      ) : (
        <>
          {customer && (
            <label className="block text-sm font-bold text-stone-700">
              شماره موبایل مشتری
              <input className={inputClass} type="tel" dir="ltr" autoComplete="tel" pattern="09[0-9]{9}" required value={phone} onChange={(event) => setPhone(event.target.value)} />
            </label>
          )}
          <label className="block text-sm font-bold text-stone-700">
            {customer ? 'رمز دسترسی نسخهٔ تستی' : 'رمز مدیر تستی'}
            <input className={inputClass} name="password" type="password" dir="ltr" autoComplete="current-password" maxLength={128} required value={password} onChange={(event) => setPassword(event.target.value)} />
          </label>
        </>
      )}
      <button type="submit" disabled={pending} className="w-full rounded-xl bg-[#1C1917] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#e4097f] disabled:opacity-60">
        {displayCode ? 'تأیید و ورود' : 'دریافت کد تستی'}
      </button>
      {displayCode && (
        <button type="button" disabled={pending} className="w-full text-center text-sm text-stone-600" onClick={() => { setDisplayCode(undefined); setCode(''); }}>
          بازگشت برای دریافت کد جدید
        </button>
      )}
    </form>
  );
}
