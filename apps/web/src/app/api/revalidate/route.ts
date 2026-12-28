import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';

const API_BASE = (
  process.env.SERVER_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  'https://api-v2.charghadhejab.com/api/v1'
).replace(/\/+$/, '');

export async function POST(request: Request) {
  const auth = request.headers.get('authorization') || '';
  if (!auth.toLowerCase().startsWith('bearer ')) {
    return NextResponse.json({ ok: false, message: 'دسترسی غیرمجاز.' }, { status: 401 });
  }

  try {
    const check = await fetch(`${API_BASE}/auth/me`, {
      headers: { Authorization: auth, Accept: 'application/json' },
      cache: 'no-store',
    });
    if (!check.ok) {
      return NextResponse.json({ ok: false, message: 'نشست مدیریت معتبر نیست.' }, { status: 401 });
    }
    const data = (await check.json().catch(() => null)) as {
      role?: string;
      previewPageEditor?: boolean;
      user?: { role?: string; previewPageEditor?: boolean };
    } | null;
    const role = data?.role || data?.user?.role;
    const isPreviewEditor = Boolean(data?.previewPageEditor || data?.user?.previewPageEditor);
    if (role !== 'ADMIN' && role !== 'STAFF' && !isPreviewEditor) {
      return NextResponse.json({ ok: false, message: 'فقط مدیر سایت مجاز به پاک‌سازی کش است.' }, { status: 403 });
    }

    revalidatePath('/', 'layout');
    return NextResponse.json({ ok: true, revalidated: true, revalidatedAt: new Date().toISOString() });
  } catch {
    return NextResponse.json({ ok: false, message: 'خطا در پاک‌سازی کش سایت.' }, { status: 500 });
  }
}
