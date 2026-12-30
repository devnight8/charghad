'use client';

import { useRef } from 'react';
import { formatOrderDateTime } from '@/lib/format-order-time';
import { Printer, X } from 'lucide-react';
import { useSiteConfig } from '@/context/SiteConfigContext';
import type { PrintableOrder } from './PrintOrderModal';

export function BulkPrintModal({
  orders,
  mode,
  onClose,
}: {
  orders: PrintableOrder[];
  mode: 'label' | 'invoice';
  onClose: () => void;
}) {
  const printRef = useRef<HTMLDivElement>(null);
  const { general, ux } = useSiteConfig();
  const senderName = ux.senderName || general.brandName;
  const senderPhone = ux.senderPhone || general.phonePrimary;

  const handlePrint = () => {
    const el = printRef.current;
    if (!el) return;
    const win = window.open('', '_blank', 'width=960,height=780');
    if (!win) {
      window.print();
      return;
    }
    win.opener = null;
    win.document.write(`<!DOCTYPE html>
      <html lang="fa" dir="rtl">
      <head>
        <meta charset="utf-8" />
        <title>${mode === 'label' ? 'چاپ گروهی برچسب پستی' : 'چاپ گروهی فاکتور'} (${orders.length})</title>
        <style>
          @page { size: A4; margin: 10mm; }
          body { font-family: Tahoma, system-ui, sans-serif; direction: rtl; margin: 0; color: #111; }
          .labels-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
          .label-card { border: 2px dashed #27272a; border-radius: 10px; padding: 12px; break-inside: avoid; page-break-inside: avoid; font-size: 12px; }
          .invoice-page { border: 1.5px solid #27272a; border-radius: 12px; padding: 16px; margin-bottom: 16px; page-break-after: always; break-after: page; font-size: 12px; }
          .invoice-page:last-child { page-break-after: auto; break-after: auto; }
          .row { display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #e4e4e7; padding-bottom: 6px; margin-bottom: 8px; }
          .muted { color: #52525b; font-size: 11px; }
          table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 11px; }
          th, td { border: 1px solid #d4d4d8; padding: 6px; text-align: right; }
          th { background: #f4f4f5; }
          .sku { display: inline-block; direction: ltr; unicode-bidi: isolate; font-family: ui-monospace, Consolas, monospace; font-size: 10px; font-weight: bold; background: #f4f4f5; border: 1px solid #d4d4d8; padding: 1px 5px; border-radius: 4px; color: #18181b; }
          .items-list { margin: 4px 0 0; padding-right: 14px; font-size: 11px; line-height: 1.7; }
        </style>
      </head>
      <body>${el.innerHTML}</body>
      </html>`);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 250);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs sm:p-4">
      <div className="print-light flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-stone-200 px-4 py-3.5 sm:px-6 sm:py-4">
          <div className="min-w-0 flex-1">
            <h3 className="break-words text-sm font-black text-[#1C1917] sm:text-base">
              {mode === 'label' ? 'پیش‌نمایش چاپ گروهی برچسب پستی' : 'پیش‌نمایش چاپ گروهی فاکتور رسمی'} ({orders.length.toLocaleString('fa-IR')} سفارش)
            </h3>
            <p className="text-xs text-stone-500">
              {mode === 'label' ? 'چیدمان ۲ برچسب در هر ردیف روی برگه A4 با خط برش' : 'هر فاکتور در یک صفحه مجزای A4 چاپ می‌شود'}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-xs font-bold text-white hover:bg-brand-hover"
            >
              <Printer className="h-4 w-4" />
              <span>چاپ یک‌جا ({orders.length.toLocaleString('fa-IR')})</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="بستن"
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-stone-500 hover:bg-stone-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div ref={printRef}>
            {mode === 'label' ? (
              <div className="labels-grid grid grid-cols-1 gap-4 sm:grid-cols-2">
                {orders.map((order) => {
                  const addr = order.addressSnapshot;
                  return (
                    <div
                      key={order.id}
                      className="label-card space-y-2 rounded-xl border-2 border-dashed border-stone-700 p-4 text-xs"
                    >
                      <div className="row flex items-center justify-between border-b border-stone-200 pb-2">
                        <strong className="text-sm font-black">{senderName}</strong>
                        <span dir="ltr" className="font-mono text-xs font-bold">{order.orderNumber}</span>
                      </div>
                      <div className="muted text-[11px] text-stone-500">
                        فرستنده: {senderName} · تلفن: <bdi dir="ltr">{senderPhone}</bdi>
                        {ux.senderPostalCode ? <> · کد پستی: <bdi dir="ltr">{ux.senderPostalCode}</bdi></> : null}
                        {ux.senderAddress ? <div className="mt-0.5">{ux.senderAddress}</div> : null}
                      </div>
                      <div className="rounded-lg bg-stone-50 p-2.5">
                        <div className="font-black text-stone-900">
                          گیرنده: {addr?.recipientName || `${order.user?.firstName || ''} ${order.user?.lastName || ''}`.trim() || 'مشتری چارقد'}
                        </div>
                        <div className="mt-1 text-stone-700">
                          تلفن: <bdi dir="ltr">{addr?.recipientPhone || order.user?.phone || '—'}</bdi>
                        </div>
                        <div className="mt-1 text-stone-700">
                          استان {addr?.province || '—'}، شهر {addr?.city || '—'}
                        </div>
                        <div className="mt-1 leading-6 text-stone-800">{addr?.fullAddress || '—'}</div>
                        <div className="mt-1 font-mono font-bold text-stone-900">
                          کد پستی: <bdi dir="ltr">{addr?.postalCode || '—'}</bdi>
                        </div>
                      </div>
                      <div className="text-[11px] text-stone-600">
                        <div className="font-bold text-stone-800">
                          اقلام ({order.items.reduce((s, i) => s + i.quantity, 0).toLocaleString('fa-IR')} عدد):
                        </div>
                        <ul className="items-list mt-1 list-disc space-y-0.5 pr-4">
                          {order.items.map((i, idx) => (
                            <li key={i.id || idx}>
                              {i.titleSnapshot}
                              {i.variantLabelSnapshot ? ` (${i.variantLabelSnapshot})` : ''}{' '}
                              {i.skuSnapshot ? (
                                <span dir="ltr" className="sku mx-1 inline-block rounded border border-stone-300 bg-stone-100 px-1 py-0.5 font-mono text-[10px] font-bold text-stone-900">
                                  SKU: {i.skuSnapshot}
                                </span>
                              ) : null}
                              × <b>{i.quantity.toLocaleString('fa-IR')}</b>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-6">
                {orders.map((order) => {
                  const addr = order.addressSnapshot;
                  return (
                    <div key={order.id} className="invoice-page rounded-2xl border border-stone-300 bg-white p-4 text-xs sm:p-5">
                      <div className="row flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 pb-3">
                        <div>
                          <div className="text-base font-black">{senderName}</div>
                          <div className="muted text-[11px] text-stone-500">فاکتور فروش · تلفن: {senderPhone}</div>
                        </div>
                        <div className="text-left">
                          <div dir="ltr" className="font-mono font-black">{order.orderNumber}</div>
                          <div className="muted text-[11px] text-stone-500">
                            {formatOrderDateTime(order.createdAt)}
                          </div>
                        </div>
                      </div>
                      <div className="my-2 text-stone-700">
                        <strong>خریدار:</strong> {addr?.recipientName || order.user?.phone || '—'} ·{' '}
                        {addr?.province} {addr?.city} {addr?.fullAddress} · کد پستی: {addr?.postalCode || '—'}
                      </div>
                      <div className="overflow-x-auto print:overflow-visible">
                      <table className="w-full min-w-[460px] border-collapse text-right text-xs">
                        <thead>
                          <tr className="bg-stone-50">
                            <th className="border border-stone-200 p-2 text-center">کد کالا (SKU)</th>
                            <th className="border border-stone-200 p-2">شرح کالا</th>
                            <th className="border border-stone-200 p-2 text-center">تعداد</th>
                            <th className="border border-stone-200 p-2">مبلغ کل (تومان)</th>
                          </tr>
                        </thead>
                        <tbody>
                          {order.items.map((item, idx) => (
                            <tr key={idx}>
                              <td className="border border-stone-200 p-2 text-center font-mono text-[11px] font-bold text-stone-800">
                                {item.skuSnapshot ? <span dir="ltr" className="sku">{item.skuSnapshot}</span> : '—'}
                              </td>
                              <td className="border border-stone-200 p-2">
                                {item.titleSnapshot} {item.variantLabelSnapshot ? `(${item.variantLabelSnapshot})` : ''}
                              </td>
                              <td className="border border-stone-200 p-2 text-center">{item.quantity.toLocaleString('fa-IR')}</td>
                              <td className="border border-stone-200 p-2 font-bold">
                                {(item.totalPrice ?? (item.unitPrice ?? 0) * item.quantity).toLocaleString('fa-IR')}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      </div>
                      <div className="mt-3 flex flex-wrap justify-between gap-2 font-black text-stone-900">
                        <span>هزینه ارسال: {(order.shippingCost ?? 0).toLocaleString('fa-IR')} تومان</span>
                        <span>تخفیف: {(order.discountAmount ?? 0).toLocaleString('fa-IR')} تومان</span>
                        <span>مبلغ نهایی: {order.totalAmount.toLocaleString('fa-IR')} تومان</span>
                      </div>
                      {ux.invoiceFooterNote && (
                        <div className="muted mt-3 border-t border-stone-200 pt-2 text-center text-[11px] text-stone-500">
                          {ux.invoiceFooterNote}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
