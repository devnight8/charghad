'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { CustomerLogin } from '@/components/account/CustomerLogin';
import { formatToman } from '@/lib/catalog';
import { clientApiUrl as API_BASE } from '@/lib/client-api-url';

export default function Retry() {
  const { token, isLoading } = useAuth();
  const [order, setOrder] = useState<{ id: string; orderNumber: string; totalAmount: number }>();
  const [availableGateways, setAvailableGateways] = useState<{ sepehr: boolean; card: boolean; sandbox: boolean }>({
    sepehr: false,
    card: false,
    sandbox: false,
  });
  const [authority, setAuthority] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!token) return;
    const number = new URLSearchParams(location.search).get('order');
    const headers = { Authorization: 'Bearer ' + token };
    fetch(`${API_BASE}/payments/options`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data) return;
        setAvailableGateways({
          sepehr: data.sepehr === true,
          card: data.card === true,
          sandbox: data.sandbox === true,
        });
      })
      .catch(() => {});
    fetch(`${API_BASE}/orders/${encodeURIComponent(number || '')}`, { headers, cache: 'no-store' })
      .then((response) => response.json())
      .then((data) => {
        if (data?.status === 'PENDING_PAYMENT') setOrder(data);
        else setError('سفارش در انتظار پرداخت پیدا نشد.');
      })
      .catch(() => setError('خطا در دریافت سفارش'));
  }, [token]);

  async function pay(choice: string) {
    if (!order || busy) return;
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`${API_BASE}/payments/${authority ? 'sandbox' : 'request'}`, {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify(authority ? { authority, status: choice } : { orderId: order.id, gateway: choice }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || 'درگاه در دسترس نیست');
      if (authority) {
        const query = new URLSearchParams({
          orderNumber: order.orderNumber,
          gateway: 'sandbox',
          status: data.ok ? 'success' : 'failed',
          amount: String(order.totalAmount),
          refId: data.refId || '',
          reason: data.reason || '',
        });
        location.replace('/checkout/result?' + query);
        return;
      }
      if (choice === 'card' && data.gateway === 'card') {
        location.assign('/my-account?tab=orders');
        return;
      }
      const targetUrl = data.redirectUrl || data.paymentUrl;
      if (typeof targetUrl === 'string' && /^(\/(?!\/|\\)|https?:\/\/)/i.test(targetUrl.trim())) {
        location.assign(targetUrl.trim());
        return;
      }
      if (data.authority) setAuthority(data.authority);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'اتصال برقرار نشد');
    } finally {
      setBusy(false);
    }
  }

  if (!isLoading && !token) return <CustomerLogin checkout />;
  const options: Array<[string, string]> = authority
    ? [
        ['OK', 'موفق'],
        ['NOK', 'ناموفق'],
      ]
    : [
        ...(availableGateways.sepehr ? [['sepehr', 'پرداخت آنلاین سپهر پی'] as [string, string]] : []),
        ...(availableGateways.card ? [['card', 'کارت‌به‌کارت بانکی'] as [string, string]] : []),
        ...(availableGateways.sandbox ? [['sandbox', 'درگاه آزمایشی'] as [string, string]] : []),
      ];

  return (
    <div className="mx-auto my-16 max-w-lg space-y-5 rounded-3xl border border-stone-200 bg-white p-6 text-center shadow-sm">
      <h1 className="font-black text-ink-heading">ادامه پرداخت سفارش {order?.orderNumber}</h1>
      {order && (
        <>
          <p className="font-bold text-stone-800">{formatToman(order.totalAmount)} تومان</p>
          {authority && <p className="text-xs text-amber-700">آزمایشی · بدون کسر وجه</p>}
          {options.length > 0 ? (
            <div className="flex flex-wrap justify-center gap-2">
              {options.map(([value, label]) => (
                <button
                  key={value}
                  disabled={busy}
                  className="cursor-pointer rounded-xl bg-brand px-4 py-3 text-sm font-bold text-white disabled:opacity-60"
                  onClick={() => pay(value)}
                >
                  {label}
                </button>
              ))}
            </div>
          ) : (
            <p className="text-xs text-stone-500">در حال حاضر درگاه پرداخت فعالی یافت نشد.</p>
          )}
        </>
      )}
      {error && <p role="alert" className="text-xs font-bold text-rose-600">{error}</p>}
      <a className="block text-xs font-bold text-brand hover:underline" href="/my-account">
        بازگشت به حساب کاربری
      </a>
    </div>
  );
}
