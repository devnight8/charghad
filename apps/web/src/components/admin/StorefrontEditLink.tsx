'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { Pencil } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';
export const STOREFRONT_EDIT_SLOT = 'storefront-edit-slot';

export function StorefrontEditLink({ kind, slug }: { kind: 'product' | 'category'; slug: string }) {
  const { user, token } = useAuth();
  const [verifiedToken, setVerifiedToken] = useState<string | null>(null);
  const adminToken = user?.role === 'ADMIN' ? token : null;

  useEffect(() => {
    if (!adminToken) return;
    const controller = new AbortController();

    async function verifyAdmin() {
      try {
        const response = await fetch(`${API_BASE}/auth/me`, {
          headers: { Authorization: `Bearer ${adminToken}` },
          cache: 'no-store',
          signal: controller.signal,
        });
        if (response.ok && (await response.json())?.role === 'ADMIN' && !controller.signal.aborted) {
          setVerifiedToken(adminToken);
        }
      } catch {
        // The toolbar requires a verified admin session.
      }
    }

    void verifyAdmin();
    return () => controller.abort();
  }, [adminToken]);

  if (!adminToken || adminToken !== verifiedToken) return null;
  const slot = document.getElementById(STOREFRONT_EDIT_SLOT);
  if (!slot) return null;

  const query = new URLSearchParams({ [kind === 'product' ? 'editProduct' : 'editCategory']: slug });
  const label = kind === 'product' ? 'ویرایش محصول' : 'ویرایش دسته‌بندی';

  return createPortal(
    <nav aria-label="مدیریت صفحه" className="bg-stone-900 text-white">
      <div className="store-container flex min-h-10 items-center gap-4 py-1 text-xs">
        <Link href="/admin" className="py-2 text-stone-200 hover:text-white">پنل مدیریت</Link>
        <Link
          href={`/admin?${query}`}
          className="inline-flex min-h-8 items-center gap-1.5 rounded-md bg-white/10 px-2.5 font-bold hover:bg-white/20"
        >
          <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
          {label}
        </Link>
      </div>
    </nav>,
    slot,
  );
}
