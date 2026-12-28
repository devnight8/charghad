import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';

const API_BASE = ((process.env.SERVER_API_URL || process.env.NEXT_PUBLIC_API_URL) || 'http://localhost:4000/api/v1').replace(/\/+$/, '');

export async function POST(req: Request) {
  const auth = req.headers.get('authorization') || '';
  if (!auth.toLowerCase().startsWith('bearer ')) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const meRes = await fetch(`${API_BASE}/auth/me`, {
      headers: { Authorization: auth, Accept: 'application/json' },
      cache: 'no-store',
    });
    if (!meRes.ok) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }
    const me = (await meRes.json()) as { role?: string; user?: { role?: string } };
    const role = me?.role || me?.user?.role;
    if (role !== 'ADMIN' && role !== 'STAFF') {
      return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
    }

    revalidatePath('/', 'layout');
    return NextResponse.json({ revalidated: true, at: new Date().toISOString() });
  } catch {
    return NextResponse.json({ message: 'Revalidation failed' }, { status: 500 });
  }
}
