import { clientApiUrl } from './client-api-url';

export class ApiClientError extends Error {
  status: number;
  code?: string;
  data?: unknown;

  constructor(message: string, status: number, code?: string, data?: unknown) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.data = data;
  }
}

export function extractApiError(payload: unknown, fallback: string = 'خطایی رخ داد. دوباره تلاش کنید.'): string {
  if (!payload || typeof payload !== 'object') return fallback;
  const msg = (payload as { message?: unknown }).message;
  if (typeof msg === 'string' && msg.trim()) return msg.trim();
  if (Array.isArray(msg) && typeof msg[0] === 'string' && msg[0].trim()) return msg[0].trim();
  const error = (payload as { error?: unknown }).error;
  if (typeof error === 'string' && error.trim()) return error.trim();
  return fallback;
}

export async function apiFetch<T = unknown>(
  path: string,
  options: RequestInit & { token?: string | null } = {},
): Promise<T> {
  const { token, headers, ...rest } = options;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const res = await fetch(`${clientApiUrl}${normalizedPath}`, {
    ...rest,
    headers: {
      Accept: 'application/json',
      ...(rest.body && !(rest.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(headers || {}),
    },
  });

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const code = data && typeof data === 'object' ? (data as { code?: string }).code : undefined;
    const defaultMsg =
      res.status === 401
        ? 'نشست شما منقضی شده است. لطفاً دوباره وارد شوید.'
        : res.status === 403
          ? 'شما دسترسی لازم برای این عملیات را ندارید.'
          : res.status === 404
            ? 'مورد درخواستی یافت نشد.'
            : res.status >= 500
              ? 'خطای موقت سرور. لطفاً کمی بعد دوباره تلاش کنید.'
              : 'درخواست ناموفق بود.';
    throw new ApiClientError(extractApiError(data, defaultMsg), res.status, code, data);
  }

  return data as T;
}
