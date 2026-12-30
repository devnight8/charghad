'use client';

import React from 'react';
import { Printer, X } from 'lucide-react';
import { formatToman as formatPrice } from '@/lib/catalog';
import { shippingMethodLabel } from '@charghad/shared';
import { formatOrderDateTime } from '@/lib/format-order-time';
import { useSiteConfig } from '@/context/SiteConfigContext';

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface PrintableOrder {
  id: string;
  orderNumber: string;
  totalAmount: number;
  subtotal?: number;
  discountAmount?: number;
  shippingCost?: number;
  shippingMethod?: string;
  trackingCode?: string | null;
  createdAt: string;
  addressSnapshot?: {
    recipientName?: string;
    recipientPhone?: string;
    province?: string;
    city?: string;
    postalCode?: string;
    fullAddress?: string;
  };
  user?: { phone: string; firstName?: string | null; lastName?: string | null };
  items: Array<{
    id: string;
    titleSnapshot: string;
    variantLabelSnapshot?: string | null;
    skuSnapshot?: string | null;
    quantity: number;
    unitPrice?: number;
    totalPrice: number;
  }>;
}

interface Props {
  order: PrintableOrder | null;
  mode: 'invoice' | 'label';
  onClose: () => void;
}

export function PrintOrderModal({ order, mode, onClose }: Props) {
  const { general } = useSiteConfig();
  if (!order) return null;

  const supportPhone = (general.phonePrimary || '').trim();
  const addr = order.addressSnapshot || {};
  const customerName =
    addr.recipientName ||
    [order.user?.firstName, order.user?.lastName].filter(Boolean).join(' ') ||
    'مشتری گرامی';
  const customerPhone = addr.recipientPhone || order.user?.phone || '—';

  const handlePrint = () => {
    const el = document.getElementById('charghad-print-sheet');
    if (!el) return;
    const win = window.open('', '_blank', 'width=850,height=700');
    if (!win) {
      window.print();
      return;
    }
    win.opener = null;
    const safeTitle = escapeHtml(`${mode === 'invoice' ? 'فاکتور رسمی' : 'برچسب پستی'} - ${order.orderNumber}`);
    win.document.write(`<!DOCTYPE html>
      <html lang="fa" dir="rtl">
      <head>
        <meta charset="utf-8" />
        <title>${safeTitle}</title>
        <style>
          body { font-family: Tahoma, system-ui, sans-serif; direction: rtl; margin: 20px; color: #111; }
          table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 13px; }
          th, td { border: 1px solid #d4d4d8; padding: 8px; text-align: right; }
          th { background: #f4f4f5; }
          .box { border: 2px solid #18181b; border-radius: 12px; padding: 16px; }
          .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #e4e4e7; padding-bottom: 12px; margin-bottom: 12px; }
          .muted { color: #52525b; font-size: 12px; }
          .badge { display: inline-block; padding: 2px 8px; border-radius: 99px; background: #fdf2f8; color: #be185d; font-weight: bold; font-size: 12px; }
          .sku { display: inline-block; direction: ltr; unicode-bidi: isolate; font-family: ui-monospace, Consolas, monospace; font-size: 11px; font-weight: bold; background: #f4f4f5; border: 1px solid #d4d4d8; padding: 1px 6px; border-radius: 4px; color: #18181b; }
        </style>
      </head>
      <body>${el.innerHTML}</body>
      </html>`);
    win.document.close();
    win.focus();
    setTimeout(() => {
      win.print();
    }, 250);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm sm:p-4">
      <div className="print-light flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white p-4 shadow-2xl sm:p-6">
        <div className="mb-4 flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3">
          <h3 className="min-w-0 flex-1 break-words text-sm font-extrabold text-gray-900 sm:text-base">
            {mode === 'invoice'
              ? `پیش‌نمایش فاکتور رسمی — ${order.orderNumber}`
              : `پیش‌نمایش برچسب ارسال پستی — ${order.orderNumber}`}
          </h3>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="flex min-h-10 items-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--brand-primary-hover)]"
            >
              <Printer className="h-4 w-4" />
              چاپ مستقیم
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="بستن"
              className="flex h-10 w-10 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div id="charghad-print-sheet" className="min-h-0 flex-1 overflow-y-auto">
          {mode === 'label' ? (
            <div className="box rounded-xl border-2 border-gray-900 bg-white p-4 text-sm text-stone-900 sm:p-5">
              <div className="header mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 pb-3">
                <div>
                  <div className="text-base font-black text-[var(--brand-primary)]">حجاب‌سرای چارقد</div>
                  <div className="muted text-xs text-gray-500">
                    charghadhejab.com{supportPhone ? ` | پشتیبانی: ${supportPhone}` : ''}
                  </div>
                </div>
                <div className="text-left">
                  <div className="font-mono text-sm font-bold">{order.orderNumber}</div>
                  <div className="text-xs text-gray-500">
                    {formatOrderDateTime(order.createdAt)}
                  </div>
                </div>
              </div>

              <div className="mb-4 rounded-xl bg-gray-50 p-4 leading-7">
                <div className="mb-1 text-xs font-bold text-gray-500">گیرنده:</div>
                <div className="text-base font-extrabold text-gray-900">{customerName}</div>
                <div>
                  استان: <b>{addr.province || '—'}</b> | شهر: <b>{addr.city || '—'}</b>
                </div>
                <div>آدرس کامل: {addr.fullAddress || 'ثبت نشده'}</div>
                <div className="mt-2 flex flex-wrap gap-6 text-xs font-bold">
                  <span>کد پستی: {addr.postalCode || '—'}</span>
                  <span>موبایل: {customerPhone}</span>
                  <span>روش ارسال: {shippingMethodLabel(order.shippingMethod)}</span>
                </div>
              </div>

              <div className="rounded-xl border border-dashed border-gray-300 p-3 text-xs">
                <div className="mb-1.5 font-bold text-gray-700">محتویات بسته (چک‌لیست انبار):</div>
                <ul className="space-y-1">
                  {order.items.map((item) => (
                    <li key={item.id}>
                      • {item.titleSnapshot}{' '}
                      {item.variantLabelSnapshot ? `(${item.variantLabelSnapshot}) ` : ''}
                      {item.skuSnapshot ? (
                        <span className="sku mx-1 inline-block rounded border border-gray-300 bg-gray-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-gray-900" dir="ltr">
                          SKU: {item.skuSnapshot}
                        </span>
                      ) : null}
                      — <b>{item.quantity} عدد</b>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <div className="box rounded-xl border border-gray-200 bg-white p-4 text-sm text-stone-900 sm:p-5">
              <div className="header mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 pb-3">
                <div>
                  <div className="text-base font-black text-[var(--brand-primary)] sm:text-lg">فروشگاه اینترنتی حجاب‌سرای چارقد</div>
                  <div className="muted text-xs text-gray-500">فاکتور فروش رسمی مشتری</div>
                </div>
                <div className="text-left text-xs">
                  <div>
                    شماره سفارش: <bdi dir="ltr" className="font-mono font-bold">{order.orderNumber}</bdi>
                  </div>
                  <div>تاریخ و ساعت: {formatOrderDateTime(order.createdAt)}</div>
                  {order.trackingCode && <div>کد رهگیری: <bdi dir="ltr">{order.trackingCode}</bdi></div>}
                </div>
              </div>

              <div className="mb-4 grid grid-cols-1 gap-3 rounded-xl bg-gray-50 p-3 text-xs sm:grid-cols-2">
                <div>
                  <span className="text-gray-500">خریدار: </span>
                  <b>{customerName}</b>
                </div>
                <div>
                  <span className="text-gray-500">تلفن: </span>
                  <bdi dir="ltr" className="font-bold">{customerPhone}</bdi>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-gray-500">نشانی ارسال: </span>
                  {addr.province}، {addr.city}، {addr.fullAddress} (کدپستی: {addr.postalCode || '—'})
                </div>
              </div>

              <div className="overflow-x-auto print:overflow-visible">
              <table className="w-full min-w-[480px] border-collapse text-xs">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="border border-gray-200 p-2 text-right">ردیف</th>
                    <th className="border border-gray-200 p-2 text-center">کد کالا (SKU)</th>
                    <th className="border border-gray-200 p-2 text-right">شرح کالا و سایز</th>
                    <th className="border border-gray-200 p-2 text-center">تعداد</th>
                    <th className="border border-gray-200 p-2 text-left">مبلغ کل (تومان)</th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((item, idx) => (
                    <tr key={item.id}>
                      <td className="border border-gray-200 p-2">{idx + 1}</td>
                      <td className="border border-gray-200 p-2 text-center font-mono text-[11px] font-bold text-gray-800">
                        {item.skuSnapshot ? <span dir="ltr" className="sku">{item.skuSnapshot}</span> : '—'}
                      </td>
                      <td className="border border-gray-200 p-2 font-bold">
                        {item.titleSnapshot}
                        {item.variantLabelSnapshot && (
                          <span className="mr-1 font-normal text-gray-500">
                            ({item.variantLabelSnapshot})
                          </span>
                        )}
                      </td>
                      <td className="border border-gray-200 p-2 text-center">{item.quantity}</td>
                      <td className="border border-gray-200 p-2 text-left font-bold">
                        {formatPrice(item.totalPrice)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>

              <div className="mt-4 flex flex-col items-end space-y-1 text-xs">
                {order.discountAmount ? (
                  <div className="text-emerald-700">
                    تخفیف اعمال‌شده: {formatPrice(order.discountAmount)} تومان
                  </div>
                ) : null}
                <div>هزینه ارسال: {order.shippingCost ? `${formatPrice(order.shippingCost)} تومان` : 'رایگان'}</div>
                <div className="mt-1 rounded-lg bg-pink-50 px-3 py-1.5 text-sm font-black text-[var(--brand-primary)]">
                  مبلغ قابل پرداخت / پرداخت‌شده: {formatPrice(order.totalAmount)} تومان
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
