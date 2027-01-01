'use client';

import { useEffect, useState } from 'react';
import {
  CreditCard,
  FileSpreadsheet,
  ReceiptText,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import { CardAdmin } from '../CardTransfer';
import type { PrintableOrder } from './PrintOrderModal';
import { clientApiUrl as api } from '@/lib/client-api-url';

type Payment = { id?: string; status: string; gateway: string; amount: number; refId?: string; traceNumber?: string; rrn?: string; createdAt: string };
type Order = PrintableOrder & {
  status: string;
  subtotal?: number;
  discountAmount?: number;
  walletUsed?: number;
  refundedAmount?: number;
  shippingCost?: number;
  paidFullyByWallet?: boolean;
  payments?: Payment[];
};
type Customer = { phone: string; firstName?: string | null; lastName?: string | null; role: string };
type Cost = { orderId: string; amount: number };
type FinanceReportSummary = {
  totalOrders: number;
  grossRevenue: number;
  gatewayRevenue: number;
  walletRevenue: number;
  refundedTotal: number;
  netRevenue: number;
  shippingTotal: number;
  discountTotal: number;
  avgOrderValue: number;
};
type FinanceReportRow = {
  orderId: string;
  orderNumber: string;
  status: string;
  customerPhone?: string | null;
  customerName?: string | null;
  subtotal: number;
  discountAmount: number;
  shippingCost: number;
  grossAmount: number;
  walletUsed: number;
  gatewayAmount: number;
  refundedAmount: number;
  netCollected: number;
  invoiceStatus?: string;
  externalId?: string | null;
  tehranDate?: string | null;
  createdAt?: string | null;
};

const money = (value: number) => (Number.isFinite(value) ? value : 0).toLocaleString('fa-IR');
const formatDateSafe = (value?: string | null) => {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString('fa-IR', { timeZone: 'Asia/Tehran' });
};

const STATUS_META: Record<string, { label: string; cls: string }> = {
  VERIFIED: { label: 'موفق', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  PENDING: { label: 'در انتظار', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  PENDING_VERIFY: { label: 'در صف استعلام', cls: 'bg-sky-50 text-sky-700 border-sky-200' },
  FAILED: { label: 'ناموفق', cls: 'bg-red-50 text-red-700 border-red-200' },
  REFUNDED: { label: 'برگشتی', cls: 'bg-stone-100 text-stone-700 border-stone-200' },
};

const GATEWAY_LABELS: Record<string, string> = {
  sepehr: 'سپهرپی (بانک صادرات)',
  zarinpal: 'زرین‌پال',
  zibal: 'زیبال',
  card: 'کارت‌به‌کارت',
  sandbox: 'درگاه تستی',
};

const orderRevenue = (order: Order) => {
  const gatewayPaid = Number(order.totalAmount) || 0;
  const walletUsed = Number(order.walletUsed) || 0;
  const refunded = Number(order.refundedAmount) || 0;
  if (gatewayPaid > 0 || walletUsed > 0) {
    return Math.max(0, gatewayPaid + walletUsed - refunded);
  }
  return Math.max(
    0,
    (Number(order.subtotal) || 0) - (Number(order.discountAmount) || 0) + (Number(order.shippingCost) || 0) - refunded,
  );
};

async function download(name: string, rows: (string | number)[][]) {
  const { default: write } = await import('write-excel-file/browser');
  await write(
    rows.map((row) =>
      row.map((value) => (typeof value === 'number' ? { type: Number, value } : { type: String, value })),
    ),
  ).toFile(name + '.xlsx');
}

export function Finance({
  orders,
  customers,
  token,
  admin,
  onRefresh,
}: {
  orders: Order[];
  customers: Customer[];
  token: string;
  admin: boolean;
  onRefresh?: () => void;
}) {
  const [costs, setCosts] = useState<Record<string, number>>({});
  const [reportSummary, setReportSummary] = useState<FinanceReportSummary | null>(null);
  const [reportRows, setReportRows] = useState<FinanceReportRow[]>([]);
  const [reportNonce, setReportNonce] = useState(0);
  const [filter, setFilter] = useState('');
  const [activePanel, setActivePanel] = useState<'transactions' | 'card' | 'profit'>('transactions');
  const [inquiringId, setInquiringId] = useState<string | null>(null);

  const handleInquirePayment = async (paymentId: string) => {
    if (!admin || !token || inquiringId) return;
    setInquiringId(paymentId);
    try {
      const res = await fetch(`${api}/admin/payments/${encodeURIComponent(paymentId)}/inquire`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data?.message || 'استعلام تراکنش انجام نشد.');
        return;
      }
      const nextStatus = String(data?.status || '').toUpperCase();
      if (nextStatus === 'FAILED') {
        toast.error(data?.message || 'تراکنش توسط درگاه ناموفق اعلام شد.');
      } else if (nextStatus === 'PENDING' || nextStatus === 'PENDING_VERIFY') {
        toast.warning(data?.message || 'تراکنش هنوز در حال بررسی است.');
      } else {
        toast.success(data?.message || 'استعلام تراکنش انجام شد.');
      }
      setReportNonce((n) => n + 1);
      onRefresh?.();
    } catch {
      toast.error('خطای ارتباط در استعلام تراکنش.');
    } finally {
      setInquiringId(null);
    }
  };

  useEffect(() => {
    if (!admin || !token) return;
    const controller = new AbortController();
    fetch(api + '/admin/costs', {
      headers: { Authorization: 'Bearer ' + token },
      signal: controller.signal,
    })
      .then((response) => {
        if (!response.ok) throw new Error(response.statusText);
        return response.json();
      })
      .then((rows: Cost[]) =>
        setCosts(
          Object.fromEntries(
            (Array.isArray(rows) ? rows : []).map((row) => [row.orderId, Number(row.amount) || 0]),
          ),
        ),
      )
      .catch(() => {
        if (!controller.signal.aborted) toast.error('هزینه‌ها دریافت نشد', { id: 'admin-costs' });
      });

    fetch(api + '/admin/finance/report?count=500', {
      headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' },
      signal: controller.signal,
    })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (data?.summary && typeof data.summary === 'object') {
          setReportSummary(data.summary as FinanceReportSummary);
        }
        if (Array.isArray(data?.items)) {
          setReportRows(data.items as FinanceReportRow[]);
        }
      })
      .catch(() => {
        // Keep slice fallback silently if report fetch is aborted or unavailable
      });

    return () => controller.abort();
  }, [admin, token, reportNonce]);

  const allTransactions = orders.flatMap((order) => {
    const titles = [
      ...new Set((Array.isArray(order.items) ? order.items : []).map((item) => item.titleSnapshot).filter(Boolean)),
    ];
    return (Array.isArray(order.payments) ? order.payments : []).map((payment) => ({
      ...payment,
      number: order.orderNumber,
      products: titles.join('، ') || 'نام محصول ثبت نشده',
    }));
  });
  const transactions = allTransactions.filter((payment) => !filter || payment.status === filter);

  const sales = orders.filter(
    (order) =>
      (['PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED'].includes(order.status) ||
        (order.status === 'REFUNDED' &&
          (Number(order.walletUsed) > 0 ||
            Number(order.refundedAmount) > 0 ||
            order.payments?.some((p) => p.status === 'VERIFIED' && p.gateway !== 'sandbox')))) &&
      !order.payments?.some((payment) => payment.gateway === 'sandbox' && payment.status === 'VERIFIED'),
  );
  const totalSalesAmount = reportSummary
    ? Number(reportSummary.netRevenue ?? 0)
    : sales.reduce((sum, order) => sum + orderRevenue(order), 0);
  const complete = sales.filter((order) => costs[order.id] !== undefined);
  const completeRevenue = complete.reduce((sum, order) => sum + orderRevenue(order), 0);
  const profit = complete.reduce((sum, order) => sum + orderRevenue(order) - costs[order.id], 0);
  const marginPct = completeRevenue > 0 ? Math.round((profit / completeRevenue) * 100) : 0;
  const maximum = Math.max(1, ...complete.map((order) => Math.abs(orderRevenue(order) - costs[order.id])));
  const verifiedCount = allTransactions.filter((t) => t.status === 'VERIFIED').length;

  return (
    <section className="overflow-hidden rounded-3xl border border-stone-200/90 bg-white shadow-[0_10px_30px_rgba(28,25,23,0.04)]">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 px-5 py-4 sm:px-6">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-brand/10 text-brand">
            <Wallet className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-base font-black text-[#1C1917]">مرکز مالی و حسابداری</h2>
            <p className="text-[11px] text-stone-500">
              {reportSummary
                ? `گزارش کامل از ${money(reportSummary.totalOrders)} سفارش پرداخت‌شده · ناخالص ${money(reportSummary.grossRevenue)} تومان`
                : `گزارش از ${money(orders.length)} سفارش اخیر · سود خالص، کارت‌به‌کارت و تراکنش‌ها`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              reportRows.length > 0
                ? download('orders', [
                    [
                      'سفارش',
                      'نام مشتری',
                      'تلفن',
                      'جمع اقلام',
                      'تخفیف',
                      'ارسال',
                      'ناخالص',
                      'کیف پول',
                      'درگاه',
                      'مستردشده',
                      'دریافتی خالص',
                      'وضعیت',
                      'وضعیت فاکتور',
                      'تاریخ تهران',
                    ],
                    ...reportRows.map((row) => [
                      row.orderNumber,
                      row.customerName || '',
                      row.customerPhone || '',
                      row.subtotal,
                      row.discountAmount,
                      row.shippingCost,
                      row.grossAmount,
                      row.walletUsed,
                      row.gatewayAmount,
                      row.refundedAmount,
                      row.netCollected,
                      row.status,
                      row.invoiceStatus || '',
                      row.tehranDate || row.createdAt || '',
                    ]),
                  ])
                : download('orders', [
                    ['سفارش', 'تلفن', 'مبلغ', 'وضعیت', 'تاریخ'],
                    ...orders.map((order) => [
                      order.orderNumber,
                      order.user?.phone || '',
                      order.totalAmount,
                      order.status,
                      order.createdAt,
                    ]),
                  ])
            }
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2 text-xs font-bold text-stone-700 transition hover:border-brand hover:bg-pink-50 hover:text-brand"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
            <span>اکسل سفارش‌ها</span>
          </button>
          <button
            type="button"
            onClick={() =>
              download('customers', [
                ['مشتری', 'تلفن', 'نقش'],
                ...customers.map((customer) => [
                  [customer.firstName, customer.lastName].filter(Boolean).join(' '),
                  customer.phone,
                  customer.role,
                ]),
              ])
            }
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2 text-xs font-bold text-stone-700 transition hover:border-brand hover:bg-pink-50 hover:text-brand"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-sky-600" />
            <span>اکسل مشتریان</span>
          </button>
        </div>
      </div>

      {/* 3 Mini KPI Cards */}
      <div className="grid grid-cols-1 gap-3 border-b border-stone-100 bg-stone-50/50 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-3 sm:px-6">
        <div className="min-w-0 rounded-2xl border border-stone-200/80 bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <span className="text-[11px] font-bold text-stone-500">فروش واقعی تأییدشده (خالص)</span>
            <span className="shrink-0 rounded-lg bg-pink-50 p-1.5 text-brand">
              <TrendingUp className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-lg font-black text-[#1C1917] tabular-nums">
            {money(totalSalesAmount)} <span className="text-xs font-semibold text-stone-400">تومان</span>
          </div>
          <div className="mt-1 text-[11px] text-stone-500">
            {reportSummary
              ? `از ${money(reportSummary.totalOrders)} سفارش · کیف‌پول ${money(reportSummary.walletRevenue)} · برگشت ${money(reportSummary.refundedTotal)}`
              : `از ${money(sales.length)} سفارش پرداخت‌شده`}
          </div>
        </div>

        <div className="min-w-0 rounded-2xl border border-stone-200/80 bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <span className="text-[11px] font-bold text-stone-500">سود خالص ثبت‌شده</span>
            <span
              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-black ${
                profit >= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
              }`}
            >
              {complete.length ? `حاشیه سود ${marginPct.toLocaleString('fa-IR')}٪` : 'در انتظار ثبت هزینه'}
            </span>
          </div>
          <div className={`mt-2 text-lg font-black tabular-nums ${profit >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>
            {complete.length ? (
              <>
                {money(profit)} <span className="text-xs font-semibold text-stone-400">تومان</span>
              </>
            ) : (
              <span className="text-sm text-stone-400">هنوز محاسبه نشده</span>
            )}
          </div>
          <div className="mt-1 text-[11px] text-stone-500">
            ثبت‌شده برای {money(complete.length)} از {money(sales.length)} فروش
          </div>
        </div>

        <div className="min-w-0 rounded-2xl border border-stone-200/80 bg-white p-4 sm:col-span-2 lg:col-span-1">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <span className="text-[11px] font-bold text-stone-500">تراکنش‌های درگاه و کارت</span>
            <span className="shrink-0 rounded-lg bg-indigo-50 p-1.5 text-indigo-600">
              <ReceiptText className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-lg font-black text-[#1C1917] tabular-nums">
            {money(verifiedCount)}{' '}
            <span className="text-xs font-semibold text-stone-400">موفق از {money(allTransactions.length)}</span>
          </div>
          <div className="mt-1 text-[11px] text-stone-500">رهگیری کامل کد پیگیری بانکی و کارت‌به‌کارت</div>
        </div>
      </div>

      {/* Segmented Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-stone-100 px-5 py-3 sm:px-6">
        {[
          { id: 'transactions' as const, label: 'پرداخت‌ها و کدهای پیگیری', icon: ReceiptText, show: true },
          { id: 'card' as const, label: 'کارت‌به‌کارت و بررسی رسیدها', icon: CreditCard, show: admin },
          { id: 'profit' as const, label: 'ثبت هزینه و محاسبه سود', icon: TrendingUp, show: admin },
        ]
          .filter((tab) => tab.show)
          .map((tab) => {
            const Icon = tab.icon;
            const active = activePanel === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActivePanel(tab.id)}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold transition ${
                  active
                    ? 'bg-[#1C1917] text-white shadow-sm'
                    : 'bg-stone-100/80 text-stone-600 hover:bg-stone-200/70 hover:text-stone-900'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
      </div>

      {/* Active Panel Content */}
      <div className="p-5 sm:px-6">
        {activePanel === 'transactions' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { value: '', label: 'همه' },
                { value: 'VERIFIED', label: 'موفق' },
                { value: 'PENDING', label: 'در انتظار' },
                { value: 'FAILED', label: 'ناموفق' },
                { value: 'REFUNDED', label: 'برگشتی' },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setFilter(opt.value)}
                  className={`cursor-pointer rounded-full px-3 py-1.5 text-[11px] font-bold transition ${
                    filter === opt.value
                      ? 'bg-brand text-white'
                      : 'border border-stone-200 bg-white text-stone-600 hover:border-brand hover:text-brand'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="max-h-80 overflow-auto rounded-2xl border border-stone-200/80">
              <table className="w-full whitespace-nowrap text-right text-xs">
                <thead className="sticky top-0 bg-stone-50 text-stone-600">
                  <tr>
                    {['محصول و سفارش', 'زمان', 'درگاه', 'مبلغ (تومان)', 'وضعیت', 'کد پیگیری'].map((title) => (
                      <th key={title} className="px-3.5 py-3 font-extrabold">
                        {title}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {transactions.map((payment, index) => {
                    const st = STATUS_META[payment.status] || {
                      label: payment.status,
                      cls: 'bg-stone-100 text-stone-700 border-stone-200',
                    };
                    return (
                      <tr key={index} className="hover:bg-stone-50/70">
                        <td className="min-w-52 max-w-xs px-3.5 py-3">
                          <div className="whitespace-normal break-words font-bold text-[#1C1917] leading-5">
                            {payment.products}
                          </div>
                          <div className="mt-0.5 text-[11px] text-stone-400">
                            سفارش: <bdi dir="ltr">{payment.number}</bdi>
                          </div>
                        </td>
                        <td className="px-3.5 py-3 text-stone-500">
                          {formatDateSafe(payment.createdAt)}
                        </td>
                        <td className="px-3.5 py-3 font-semibold text-stone-700">
                          {GATEWAY_LABELS[payment.gateway] || payment.gateway}
                        </td>
                        <td className="px-3.5 py-3 font-black text-[#1C1917]">{money(payment.amount)}</td>
                        <td className="px-3.5 py-3">
                          <span className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${st.cls}`}>
                            {st.label}
                          </span>
                        </td>
                        <td className="px-3.5 py-3 font-mono text-[11px] text-stone-600">
                          <div className="flex items-center gap-2">
                            <bdi dir="ltr">{payment.refId || '—'}</bdi>
                            {admin && payment.id && payment.gateway === 'sepehr' && ['PENDING', 'PENDING_VERIFY'].includes(payment.status) && (
                              <button
                                type="button"
                                disabled={inquiringId === payment.id}
                                onClick={() => handleInquirePayment(payment.id!)}
                                className="cursor-pointer rounded-lg border border-sky-200 bg-sky-50 px-2 py-1 font-sans text-[10px] font-bold text-sky-700 hover:bg-sky-100 disabled:opacity-50"
                              >
                                {inquiringId === payment.id ? 'در حال استعلام…' : 'استعلام سپهر'}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {!transactions.length && (
                <div className="py-10 text-center text-xs font-medium text-stone-400">
                  تراکنشی با این فیلتر یافت نشد.
                </div>
              )}
            </div>
          </div>
        )}

        {activePanel === 'card' && admin && <CardAdmin token={token} embedded />}

        {activePanel === 'profit' && admin && (
          <div className="space-y-3">
            <p className="rounded-xl bg-stone-50 px-3.5 py-2.5 text-xs text-stone-600">
              برای هر سفارش، مجموع هزینه خرید کالا و ارسال را به تومان وارد کنید تا سود خالص و نمودار حاشیه سود به‌صورت زنده محاسبه شود.
            </p>
            <div className="max-h-96 space-y-2 overflow-auto sm:max-h-[420px]">
              {sales.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-stone-200 py-10 text-center text-xs text-stone-400">
                  هنوز سفارش فروش واقعی ثبت نشده است.
                </div>
              ) : (
                sales.map((order) => {
                  const hasCost = costs[order.id] !== undefined;
                  const rev = orderRevenue(order);
                  const net = hasCost ? rev - costs[order.id] : 0;
                  return (
                    <form
                      key={order.id}
                      className="flex flex-wrap items-center gap-3 rounded-2xl border border-stone-200/80 bg-stone-50/40 px-4 py-3"
                      onSubmit={async (event) => {
                        event.preventDefault();
                        const amount = Number(new FormData(event.currentTarget).get('amount'));
                        const response = await fetch(api + '/admin/costs/' + order.id, {
                          method: 'POST',
                          headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
                          body: JSON.stringify({ amount }),
                        });
                        if (response.ok) {
                          setCosts((previous) => ({ ...previous, [order.id]: amount }));
                          toast.success('هزینه سفارش ذخیره شد');
                        } else {
                          toast.error('هزینه ذخیره نشد');
                        }
                      }}
                    >
                      <div className="min-w-36">
                        <div dir="ltr" className="font-mono text-xs font-black text-[#1C1917]">
                          {order.orderNumber}
                        </div>
                        <div className="text-[11px] text-stone-500">فروش: {money(rev)} تومان</div>
                      </div>
                      <input
                        key={costs[order.id]}
                        required
                        name="amount"
                        type="number"
                        min="0"
                        className="min-h-10 min-w-0 flex-1 rounded-xl border border-stone-200 bg-white px-3 py-2 text-base font-bold outline-none focus:border-brand sm:w-36 sm:flex-none sm:text-xs"
                        defaultValue={costs[order.id]}
                        placeholder="هزینه کل (تومان)"
                      />
                      <button
                        type="submit"
                        className="min-h-10 shrink-0 cursor-pointer rounded-xl bg-[#1C1917] px-4 py-2 text-xs font-bold text-white transition hover:bg-brand"
                      >
                        ثبت
                      </button>
                      {hasCost && (
                        <div className="flex min-w-44 flex-1 items-center gap-2.5">
                          <span
                            className={`whitespace-nowrap text-xs font-black ${
                              net >= 0 ? 'text-emerald-700' : 'text-red-600'
                            }`}
                          >
                            {net >= 0 ? '+' : ''}
                            {money(net)} تومان
                          </span>
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-stone-200">
                            <div
                              className="h-full rounded-full"
                              style={{
                                background: net >= 0 ? '#059669' : '#e11d48',
                                width: `${Math.max(6, (100 * Math.abs(net)) / maximum)}%`,
                              }}
                            />
                          </div>
                        </div>
                      )}
                    </form>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
