'use client';

import { useEffect, useState } from 'react';
import { RefreshCw, Send } from 'lucide-react';
import { toast } from 'sonner';

export type ParsikSubTab =
  | 'settings'
  | 'variants'
  | 'customers'
  | 'groups'
  | 'products'
  | 'invoices';

export function AdminParsikDataView({
  tab,
  apiBase,
  token,
}: {
  tab: Exclude<ParsikSubTab, 'settings'>;
  apiBase: string;
  token: string;
}) {
  const [items, setItems] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pushingId, setPushingId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const endpoint =
        tab === 'products'
          ? '/admin/parsik/products?page=1&count=100'
          : tab === 'variants'
            ? '/admin/parsik/variants'
            : tab === 'customers'
              ? '/admin/parsik/customers?page=1&count=100'
              : tab === 'groups'
                ? '/admin/parsik/groups'
                : '/admin/parsik/invoices';

      const res = await fetch(`${apiBase}${endpoint}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.status === false) {
        setError(
          typeof data.message === 'string'
            ? data.message
            : 'دریافت اطلاعات از پارسیک انجام نشد. ابتدا توکن را در تب تنظیمات ذخیره کنید.',
        );
        setItems([]);
        return;
      }
      setItems(Array.isArray(data.items) ? data.items : []);
    } catch {
      setError('ارتباط با سرور برقرار نشد.');
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [tab]); // eslint-disable-line react-hooks/exhaustive-deps

  const pushInvoice = async (orderId: string) => {
    setPushingId(orderId);
    try {
      const res = await fetch(`${apiBase}/admin/parsik/invoices/${encodeURIComponent(orderId)}/push`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.status) {
        toast.success(`فاکتور در پارسیک ثبت شد (شماره: ${data.invoiceNumber ?? '—'})`);
        await load();
      } else {
        toast.error(data.message || 'ارسال فاکتور به پارسیک ناموفق بود.');
      }
    } catch {
      toast.error('خطا در ارسال فاکتور به پارسیک.');
    } finally {
      setPushingId(null);
    }
  };

  const titles: Record<Exclude<ParsikSubTab, 'settings'>, string> = {
    variants: 'گروه‌های تنوع کالا در پارسیک',
    customers: 'مشتریان / اشخاص پارسیک',
    groups: 'گروه‌های محصول (دسته‌بندی) پارسیک',
    products: 'محصولات، قیمت و موجودی پارسیک',
    invoices: 'فاکتورهای فروش و ارسال به پارسیک',
  };

  return (
    <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-black text-stone-900">{titles[tab]}</h3>
          <p className="text-xs text-stone-500">
            {loading ? 'در حال دریافت زنده…' : `${items.length.toLocaleString('fa-IR')} مورد دریافت شد`}
          </p>
        </div>
        <button
          type="button"
          disabled={loading}
          onClick={() => void load()}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2 text-xs font-bold text-stone-700 transition hover:border-[#e4097f] hover:text-[#e4097f] disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          به‌روزرسانی لیست
        </button>
      </div>

      {error && (
        <div className="mb-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-700">
          {error}
        </div>
      )}

      {!loading && !error && items.length === 0 && (
        <div className="rounded-2xl border border-dashed border-stone-200 bg-stone-50 py-10 text-center text-xs text-stone-500">
          موردی برای نمایش یافت نشد.
        </div>
      )}

      {items.length > 0 && tab === 'invoices' && (
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="border-b border-stone-100 bg-stone-50 text-stone-500">
              <tr>
                <th className="px-4 py-3">شماره سفارش</th>
                <th className="px-4 py-3">موبایل مشتری</th>
                <th className="px-4 py-3">مبلغ (تومان)</th>
                <th className="px-4 py-3">وضعیت در پارسیک</th>
                <th className="px-4 py-3">شماره فاکتور</th>
                <th className="px-4 py-3 text-left">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {items.map((row) => {
                const orderId = String(row.orderId ?? '');
                const sent = row.invoiceStatus === 'SENT';
                return (
                  <tr key={orderId} className="hover:bg-stone-50/70">
                    <td className="px-4 py-3 font-mono font-bold text-stone-900">{String(row.orderNumber ?? '—')}</td>
                    <td className="px-4 py-3 font-mono text-stone-600" dir="ltr">{String(row.customerPhone ?? '—')}</td>
                    <td className="px-4 py-3 font-bold tabular-nums text-stone-800">
                      {Number(row.totalAmount ?? 0).toLocaleString('fa-IR')}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-lg px-2.5 py-1 text-[10px] font-bold ${
                          sent ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {sent ? 'ثبت‌شده در پارسیک ✓' : 'در انتظار ارسال'}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-stone-600">{String(row.externalId ?? '—')}</td>
                    <td className="px-4 py-3 text-left">
                      <button
                        type="button"
                        disabled={pushingId === orderId}
                        onClick={() => void pushInvoice(orderId)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#e4097f] px-3 py-1.5 text-[11px] font-bold text-white transition hover:bg-[#c5076d] disabled:opacity-50"
                      >
                        <Send className="h-3 w-3" />
                        {pushingId === orderId ? 'در حال ارسال…' : sent ? 'ارسال مجدد' : 'ارسال به پارسیک'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {items.length > 0 && tab !== 'invoices' && (
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="border-b border-stone-100 bg-stone-50 text-stone-500">
              <tr>
                {tab === 'products' && (
                  <>
                    <th className="px-4 py-3">کد کالا</th>
                    <th className="px-4 py-3">نام کالا</th>
                    <th className="px-4 py-3">گروه</th>
                    <th className="px-4 py-3">قیمت فروش</th>
                    <th className="px-4 py-3">موجودی</th>
                  </>
                )}
                {tab === 'customers' && (
                  <>
                    <th className="px-4 py-3">کد تفصیلی</th>
                    <th className="px-4 py-3">نام</th>
                    <th className="px-4 py-3">موبایل</th>
                    <th className="px-4 py-3">مانده</th>
                  </>
                )}
                {tab === 'groups' && (
                  <>
                    <th className="px-4 py-3">کد گروه</th>
                    <th className="px-4 py-3">نام گروه</th>
                  </>
                )}
                {tab === 'variants' && (
                  <>
                    <th className="px-4 py-3">اطلاعات گروه تنوع</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {items.slice(0, 100).map((row, idx) => (
                <tr key={idx} className="hover:bg-stone-50/70">
                  {tab === 'products' && (
                    <>
                      <td className="px-4 py-3 font-mono font-bold text-stone-700">{String(row.fldCodeKala ?? row.Code ?? '—')}</td>
                      <td className="px-4 py-3 font-bold text-stone-900">{String(row.fldNameKala ?? row.Name ?? '—')}</td>
                      <td className="px-4 py-3 text-stone-500">{String(row.fldGroupName ?? row.GroupName ?? '—')}</td>
                      <td className="px-4 py-3 font-bold tabular-nums text-stone-800">
                        {Number(row.fldFeeForoosh ?? row.RegularPrice ?? 0).toLocaleString('fa-IR')}
                      </td>
                      <td className="px-4 py-3 font-bold tabular-nums text-emerald-700">
                        {Number(row.sumMande ?? row.Few ?? 0).toLocaleString('fa-IR')}
                      </td>
                    </>
                  )}
                  {tab === 'customers' && (
                    <>
                      <td className="px-4 py-3 font-mono font-bold text-stone-700">{String(row.fldCodeTafsili ?? row.Code ?? '—')}</td>
                      <td className="px-4 py-3 font-bold text-stone-900">{String(row.fldName ?? row.Name ?? '—')}</td>
                      <td className="px-4 py-3 font-mono text-stone-600" dir="ltr">{String(row.fldMobile ?? row.Mobile ?? '—')}</td>
                      <td className="px-4 py-3 font-bold tabular-nums text-stone-800">
                        {Number(row.fldMande ?? row.Balance ?? 0).toLocaleString('fa-IR')}
                      </td>
                    </>
                  )}
                  {tab === 'groups' && (
                    <>
                      <td className="px-4 py-3 font-mono font-bold text-stone-700">{String(row.fldCodeGroup ?? row.fldCode ?? '—')}</td>
                      <td className="px-4 py-3 font-bold text-stone-900">{String(row.fldGroupName ?? row.fldName ?? '—')}</td>
                    </>
                  )}
                  {tab === 'variants' && (
                    <td className="px-4 py-3 font-mono text-[11px] text-stone-700" dir="ltr">
                      {JSON.stringify(row).slice(0, 260)}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
