const API_BASE = ((typeof window === 'undefined' && process.env.SERVER_API_URL)
  || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1').replace(/\/+$/, '');

type Resource = 'category' | 'category-index' | 'products' | 'product' | 'product-context' | 'canonical-index' | 'tags' | 'tag' | 'articles' | 'article' | 'settings' | 'redirects';
type Options = { revalidate?: number; budgetMs?: number; signal?: AbortSignal };
type ReadResult<T> =
  | { ok: true; status: number; data: T }
  | { ok: false; status: number; missing: boolean };

const transient = new Set([408, 500, 502, 503, 504]);

// Public JSON reads only. No credentials, bodies, user-supplied hosts or write methods.
export async function readStorefront<T>(
  resource: Resource,
  path: string,
  { revalidate, budgetMs = 4500, signal }: Options = {},
): Promise<ReadResult<T>> {
  const server = typeof window === 'undefined';
  const deadline = Date.now() + budgetMs;
  const failed = { ok: false, status: 0, missing: false } as const;
  for (let attempt = 1; attempt <= 2; attempt++) {
    const start = Date.now();
    if (signal?.aborted || (server && start >= deadline)) return failed;
    const controller = new AbortController();
    const abort = () => controller.abort();
    signal?.addEventListener('abort', abort, { once: true });
    const attemptMs = server
      ? (attempt === 1 ? Math.min(2700, Math.ceil(budgetMs * 0.65)) : budgetMs)
      : Math.max(budgetMs, 9000);
    const timer = setTimeout(abort, server ? Math.min(deadline - start, attemptMs) : attemptMs);
    let status = 0;
    let reason = '';
    let retry = false;
    try {
      const response = await fetch(API_BASE + path, {
        ...(server && revalidate ? { next: { revalidate } } : { cache: 'no-store' as const }),
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });
      status = response.status;
      if (response.ok) return { ok: true, status, data: await response.json() as T };
      if (status === 404 && response.headers.get('content-type')?.includes('application/json')) {
        const error = await response.json();
        const missing = resource === 'product'
          ? error?.code === 'PRODUCT_NOT_FOUND' || error?.message === 'محصول مورد نظر یافت نشد.'
          : resource === 'article'
            ? error?.code === 'ARTICLE_NOT_FOUND' || error?.message === 'مقاله یافت نشد.'
            : Boolean(error?.message);
        if (missing) return { ok: false, status, missing: true };
      }
      reason = 'http';
      retry = transient.has(status) && !response.headers.has('retry-after');
      await response.body?.cancel().catch(() => {});
    } catch (error) {
      if (signal?.aborted) return failed;
      const e = error as { name?: string; cause?: { code?: string } };
      reason = controller.signal.aborted ? 'timeout' : e?.cause?.code || e?.name || 'network';
      retry = status === 0 || (status >= 200 && status < 300 && reason !== 'SyntaxError');
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', abort);
    }
    const again = server && attempt === 1 && retry && deadline - Date.now() >= 450;
    if (server && process.env.VERCEL) {
      // Never log URLs, search terms, response bodies, request headers or raw errors.
      console.warn('storefront.read', {
        resource, region: process.env.VERCEL_REGION, status, reason, attempt, again, elapsedMs: Date.now() - start,
      });
    }
    if (!again) return { ok: false, status, missing: false };
    await new Promise((resolve) => setTimeout(resolve, 75 + Math.random() * 100));
  }
  return failed;
}
