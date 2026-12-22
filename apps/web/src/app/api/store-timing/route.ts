import { createHash } from 'node:crypto';

const api = process.env.SERVER_API_URL || process.env.NEXT_PUBLIC_API_URL;

async function sample(path: string) {
  const t = Date.now();
  let headersMs: number | undefined;
  let status: number | undefined;
  try {
    const res = await fetch(api + path, { cache: 'no-store', signal: AbortSignal.timeout(8500) });
    headersMs = Date.now() - t;
    status = res.status;
    await res.json();
    return { status, headersMs, ms: Date.now() - t };
  } catch (error) {
    const e = error as { name?: string; cause?: {code?: string} };
    return { status, headersMs, ms: Date.now() - t, error: e.cause?.code || e.name };
  }
}

export async function GET(req: Request) {
  const key = req.headers.get('x-store-test') || '';
  if (Date.now() > 1797932718000 || createHash('sha256').update(key).digest('hex') !== '9201bbdec3109e46602e66221cdeedbf00a4f7cfc31a172e70471c4a970e3447') {
    return new Response(null, { status: 404 });
  }
  const [category, redirects, products] = await Promise.all([
    sample('/categories/traditional-black-chador'),
    sample('/site-config/redirects'),
    sample('/products?category=black-chador&limit=48'),
  ]);
  const warm = await sample('/categories/traditional-black-chador');
  return Response.json({ region: process.env.VERCEL_REGION, category, redirects, products, warm },
    { headers: { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' } });
}
