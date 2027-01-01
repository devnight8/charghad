import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { adminPages } from './admin-pages';

export function useAdminSearch<T extends { id: string }>(
  endpoint: string, token: string | null | undefined, term: string, loaded: T[],
) {
  const query = term.trim();
  const [result, setResult] = useState<{ query: string; token: string; rows: T[] }>();
  useEffect(() => {
    if (!token || !query) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      adminPages<T>(endpoint + '?search=' + encodeURIComponent(query), token, controller.signal)
        .then(rows => { if (!controller.signal.aborted) setResult({ query, token, rows }); })
        .catch(() => {
          if (!controller.signal.aborted) {
            setResult(undefined);
            toast.error('جست‌وجو کامل نشد. دوباره تلاش کنید.');
          }
        });
    }, 300);
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, [query, token, endpoint, loaded]);
  if (!query) return loaded;
  return result?.query === query && result.token === token ? result.rows : [];
}
