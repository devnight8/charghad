'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { notFound, useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

export default function GitHubAdminSignIn() {
  const { isLoading, finishPreviewGitHubLogin } = useAuth();
  const router = useRouter();
  const started = useRef(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (isLoading || started.current) return;
    started.current = true;
    if (new URLSearchParams(window.location.search).has('error')) {
      setFailed(true);
      return;
    }
    void finishPreviewGitHubLogin().then((ok) => {
      if (ok) router.replace('/admin');
      else setFailed(true);
    });
  }, [finishPreviewGitHubLogin, isLoading, router]);

  if (process.env.NEXT_PUBLIC_PREVIEW !== 'true') notFound();

  return (
    <div className="store-container space-y-3 py-12 text-center">
      <p role={failed ? 'alert' : 'status'}>
        {failed ? 'ورود مدیر با GitHub انجام نشد. با حساب GitHub مالک وارد شوید.' : 'در حال تکمیل ورود مدیر…'}
      </p>
      {failed && <Link href="/admin" className="text-sm font-bold text-brand">بازگشت به پنل مدیریت</Link>}
    </div>
  );
}
