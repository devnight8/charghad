'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { CustomerLogin } from '@/components/account/CustomerLogin';
import { formatToman } from '@/lib/catalog';

const api = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export default function Retry() {
  const { token, isLoading } = useAuth();
  const [order, setOrder] = useState<{id:string; orderNumber:string; totalAmount:number}>();
  const [test, setTest] = useState(false);
  const [authority, setAuthority] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!token) return;
    const number = new URLSearchParams(location.search).get('order');
    const headers = { Authorization: 'Bearer ' + token };
    fetch(api + '/payments/options').then(response => response.json()).then(data => setTest(data.sandbox)).catch(() => {});
    fetch(api + '/orders/' + encodeURIComponent(number || ''), { headers, cache:'no-store' })
      .then(response => response.json()).then(data => {
        if (data.status === 'PENDING_PAYMENT') setOrder(data);
        else setError('سفارش در انتظار پرداخت پیدا نشد.');
      }).catch(() => setError('خطا در دریافت سفارش'));
  }, [token]);

  async function pay(choice: string) {
    if (!order || busy) return;
    setBusy(true);
    setError('');
    try {
      const response = await fetch(api + '/payments/' + (authority ? 'sandbox' : 'request'), {
        method:'POST', headers:{ Authorization:'Bearer ' + token, 'Content-Type':'application/json' },
        body: JSON.stringify(authority ? {authority, status:choice} : {orderId:order.id, gateway:choice}),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'درگاه در دسترس نیست');
      if (authority) {
        const query = new URLSearchParams({orderNumber:order.orderNumber, gateway:'sandbox', status:data.ok?'success':'failed',
          amount:String(order.totalAmount), refId:data.refId || '', reason:data.reason || ''});
        location.replace('/checkout/result?' + query);
      } else if (data.paymentUrl) location.assign(data.paymentUrl);
      else setAuthority(data.authority);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'اتصال برقرار نشد');
    } finally { setBusy(false); }
  }

  if (!isLoading && !token) return <CustomerLogin checkout />;
  const options = authority ? [['OK','موفق'],['NOK','ناموفق']] : [['zarinpal','زرین‌پال'],['zibal','زیبال'],...(test ? [['sandbox','آزمایشی']] : [])];
  return <main className="mx-auto my-16 max-w-lg space-y-5 rounded-3xl border p-6 text-center">
    <h1 className="font-black text-ink-heading">ادامه پرداخت سفارش {order?.orderNumber}</h1>
    {order && <><p>{formatToman(order.totalAmount)} تومان</p>
      {authority && <p>آزمایشی · بدون کسر وجه</p>}
      <div className="flex justify-center gap-2">{options.map(([value,label]) =>
        <button key={value} disabled={busy} className="rounded-xl bg-brand px-4 py-3 text-white" onClick={() => pay(value)}>{label}</button>)}</div></>}
    {error && <p role="alert">{error}</p>}<a className="block" href="/my-account">حساب کاربری</a>
  </main>;
}
