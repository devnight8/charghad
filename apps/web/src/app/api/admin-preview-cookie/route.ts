import { NextResponse } from 'next/server';

const API_BASE = (
  process.env.SERVER_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  'https://api-v2.charghadhejab.com/api/v1'
).replace(/\/+$/, '');

export const ADMIN_BYPASS_COOKIE = 'charghad_admin_bypass';

export async function POST(request: Request) {
  const auth = request.headers.get('authorization') || '';
  if (!auth.toLowerCase().startsWith('bearer ')) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const token = auth.slice(7).trim();
  if (!token) return NextResponse.json({ ok: false }, { status: 401 });

  try {
    const check = await fetch(`${API_BASE}/auth/me`, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      cache: 'no-store',
    });
    if (!check.ok) return NextResponse.json({ ok: false }, { status: 401 });
    const data = (await check.json().catch(() => null)) as {
      role?: string;
      user?: { role?: string };
    } | null;
    const role = data?.role || data?.user?.role;
    if (role !== 'ADMIN' && role !== 'STAFF') {
      return NextResponse.json({ ok: false }, { status: 403 });
    }

    const res = NextResponse.json({ ok: true });
    res.cookies.set(ADMIN_BYPASS_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 14,
    });
    return res;
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_BYPASS_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
  return res;
}
