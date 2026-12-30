'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { clientApiUrl as api } from '@/lib/client-api-url';

type Settings = { number:string; bank:string; holder:string; enabled:boolean };
export type Receipt = { id:string; status?:string; updatedAt?:string; order:{orderNumber:string; status?:string}; amount:number; refId:string|null; rawResponse:Settings & {rejected?:boolean; receiptImageUrl?:string} };
const digits = (value:string) => value.replace(/[۰-۹٠-٩]/g, digit => String(digit.charCodeAt(0)%16)).replace(/\D/g,'');
const field = 'w-full rounded-xl border border-stone-200 bg-white p-3 text-base sm:text-sm';
const button = 'rounded-xl bg-pink-600 px-4 py-3 text-sm font-bold text-white disabled:opacity-50';

async function request(token:string,path:string,body?:object,method='POST'){
  const result=await fetch(api+path,{method:body?method:'GET',cache:'no-store',
    headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
  const data=await result.json().catch(()=>({}));
  if(!result.ok)throw Error(data.message||'درخواست انجام نشد');
  return data;
}

function PrivateReceiptPreview({
  paymentId,
  token,
  compact = false,
}: {
  paymentId: string;
  token: string;
  compact?: boolean;
}) {
  const [blobUrl, setBlobUrl] = useState('');
  useEffect(() => {
    let active = true;
    let objectUrl = '';
    fetch(`${api}/payments/card/${paymentId}/receipt-image`, {
      cache: 'no-store',
      headers: { Authorization: 'Bearer ' + token },
    })
      .then((res) => (res.ok ? res.blob() : null))
      .then((blob) => {
        if (!active || !blob) return;
        objectUrl = URL.createObjectURL(blob);
        setBlobUrl(objectUrl);
      })
      .catch(() => {});
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [paymentId, token]);

  if (!blobUrl) return null;
  if (compact) {
    return (
      <a
        href={blobUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs font-bold text-pink-700 hover:bg-pink-50"
      >
        <img src={blobUrl} alt="فیش" className="h-6 w-6 rounded object-cover" />
        <span>مشاهده فیش</span>
      </a>
    );
  }
  return (
    <a href={blobUrl} target="_blank" rel="noopener noreferrer" className="mt-2 block">
      <img src={blobUrl} alt="تصویر فیش واریزی" className="mx-auto max-h-36 rounded-lg border border-stone-200 object-contain" />
    </a>
  );
}

export function Transfer({token,row,onSent}:{token:string;row:Receipt;onSent?:()=>void}){
  const [reference,setReference]=useState('');
  const [sent,setSent]=useState(row.refId);
  const destination = row.rawResponse ?? ({ number: '', bank: '', holder: '', enabled: false } as Receipt['rawResponse']);
  const [receiptUrl,setReceiptUrl]=useState(destination.receiptImageUrl||'');
  const [uploading,setUploading]=useState(false);
  const [busy,setBusy]=useState(false);
  const uploadReceiptImage = async (file: File) => {
    setUploading(true);
    try {
      const form = new FormData();
      form.append('image', file);
      const res = await fetch(`${api}/payments/card/${row.id}/receipt-image`, {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + token },
        body: form,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw Error(data.message || 'آپلود تصویر انجام نشد');
      setReceiptUrl(data.receiptImageUrl || '');
      toast.success('تصویر فیش واریزی با موفقیت ثبت شد');
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setUploading(false);
    }
  };
  return <section className="mx-auto my-6 max-w-lg space-y-4 rounded-3xl border border-stone-200 bg-white p-4 text-center text-sm sm:p-6">
    <h2 className="break-words font-bold">کارت به کارت · سفارش <bdi dir="ltr">{row.order?.orderNumber || '—'}</bdi></h2>
    <strong className="block text-xl tabular-nums">{(Number(row.amount) || 0).toLocaleString('fa-IR')} تومان</strong>
    {sent?<p className="break-words rounded-xl bg-amber-50 p-4 text-amber-900">کد پیگیری <bdi dir="ltr" className="break-all font-mono">{sent}</bdi> ثبت شد. منتظر تأیید فروشگاه باشید (پس از بررسی پیامک ارسال می‌شود).</p>:<>
      {destination?.rejected&&<p className="text-red-600">رسید تأیید نشد. قبل از واریز مجدد، کد پیگیری را بررسی کنید.</p>}
      <div className="rounded-2xl bg-stone-900 p-4 text-white sm:p-5">
        <p className="break-words">{destination?.bank || 'بانک'} · {destination?.holder || ''}</p>
        <p dir="ltr" className="my-3 whitespace-nowrap font-mono text-[clamp(0.875rem,4.2vw,1.125rem)] tracking-normal sm:tracking-wider">{(destination?.number || '').match(/.{1,4}/g)?.join(' ') || '—'}</p>
        <button type="button" className="min-h-10 cursor-pointer rounded-xl bg-white/15 px-4 text-xs font-bold text-white transition hover:bg-white/25" onClick={()=>{
          if (!destination?.number || !navigator.clipboard?.writeText) {
            toast.error('شماره را دستی کپی کنید');
            return;
          }
          navigator.clipboard.writeText(destination.number).then(()=>toast.success('شماره کارت کپی شد')).catch(()=>toast.error('شماره را دستی کپی کنید'));
        }}>کپی شماره کارت</button>
      </div>
      <input className={`${field} text-center placeholder:text-right`} dir="ltr" aria-label="کد پیگیری بانکی" placeholder="کد پیگیری بانکی پس از واریز" inputMode="numeric" value={reference} onChange={event=>setReference(digits(event.target.value).slice(0,24))}/>
      <div className="rounded-xl border border-dashed border-stone-300 bg-stone-50 p-2 text-xs">
        <label className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg font-bold text-stone-700 hover:text-pink-600">
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={uploading}
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void uploadReceiptImage(f);
            }}
          />
          <span>{uploading ? 'در حال آپلود تصویر فیش...' : receiptUrl ? 'تغییر تصویر فیش واریزی ✓' : 'آپلود تصویر فیش واریزی (اختیاری)'}</span>
        </label>
        {receiptUrl && <PrivateReceiptPreview paymentId={row.id} token={token} />}
      </div>
      <button className={button} disabled={busy||uploading||reference.length<4} onClick={async()=>{
        setBusy(true);
        try{await request(token,'/payments/card/'+row.id+'/receipt',{reference});setSent(reference);onSent?.()}
        catch(error){toast.error((error as Error).message)}finally{setBusy(false)}
      }}>ثبت رسید برای بررسی</button>
    </>}
    <a href="/my-account" className="block text-pink-600">پیگیری در سفارش‌های من</a>
  </section>;
}

export function CardAdmin({ token, embedded = false }: { token: string; embedded?: boolean }) {
  const [settings, change] = useState<Settings>();
  const [rows, setRows] = useState<Receipt[]>([]);
  const [view, setView] = useState<'pending' | 'archive'>('pending');
  const [busy, lock] = useState(false);

  const loadRows = async (targetView: 'pending' | 'archive' = view) => {
    const path = targetView === 'archive' ? '/payments/card/review?all=true' : '/payments/card/review';
    setRows(await request(token, path));
  };

  useEffect(() => {
    request(token, '/admin/settings')
      .then((data) => change(data.cardTransfer ?? { enabled: false, number: '', holder: '', bank: '' }))
      .catch(() => toast.error('تنظیمات کارت دریافت نشد'));
  }, [token]);

  useEffect(() => {
    const path = view === 'archive' ? '/payments/card/review?all=true' : '/payments/card/review';
    request(token, path).then(setRows).catch(() => toast.error('رسیدها دریافت نشد'));
  }, [token, view]);
  async function action(work: () => Promise<void>) {
    lock(true);
    try {
      await work();
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      lock(false);
    }
  }

  const content = (
    <div className="space-y-5">
      {settings && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Live Bank Card Preview */}
          <div className="flex flex-col justify-between rounded-2xl bg-gradient-to-br from-[#1C1917] via-stone-800 to-stone-900 p-5 text-white shadow-md lg:col-span-5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-stone-300">{settings.bank || 'نام بانک'}</span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-black ${
                  settings.enabled ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/10 text-stone-300'
                }`}
              >
                {settings.enabled ? 'فعال در تسویه' : 'غیرفعال'}
              </span>
            </div>
            <div dir="ltr" className="my-5 whitespace-nowrap text-center font-mono text-[clamp(0.875rem,4.2vw,1.125rem)] font-bold tracking-normal text-white sm:tracking-widest">
              {settings.number
                ? settings.number.match(/.{1,4}/g)?.join(' ')
                : '•••• •••• •••• ••••'}
            </div>
            <div className="flex items-center justify-between text-xs text-stone-300">
              <span>{settings.holder || 'نام صاحب کارت'}</span>
              <span className="text-[10px] opacity-70">کارت‌به‌کارت چارقد</span>
            </div>
          </div>

          {/* Settings Form */}
          <fieldset
            disabled={busy}
            className="grid grid-cols-1 gap-3 rounded-2xl border border-stone-200 bg-stone-50/60 p-4 sm:grid-cols-2 lg:col-span-7"
          >
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-xs font-bold text-stone-800 sm:col-span-2">
              <span>فعال بودن پرداخت کارت‌به‌کارت در تسویه‌حساب</span>
              <input
                type="checkbox"
                checked={settings.enabled}
                onChange={(event) => change({ ...settings, enabled: event.target.checked })}
                className="h-4 w-4 accent-pink-600"
              />
            </label>
            <label className="block text-xs font-bold text-stone-700 sm:col-span-2">
              شماره ۱۶ رقمی کارت
              <input
                className={`${field} mt-1 font-mono`}
                dir="ltr"
                inputMode="numeric"
                placeholder="6037991122334455"
                value={settings.number}
                onChange={(event) => change({ ...settings, number: digits(event.target.value).slice(0, 16) })}
              />
            </label>
            <label className="block text-xs font-bold text-stone-700">
              نام صاحب کارت
              <input
                className={`${field} mt-1`}
                value={settings.holder}
                onChange={(event) => change({ ...settings, holder: event.target.value })}
              />
            </label>
            <label className="block text-xs font-bold text-stone-700">
              نام بانک
              <input
                className={`${field} mt-1`}
                value={settings.bank}
                onChange={(event) => change({ ...settings, bank: event.target.value })}
              />
            </label>
            <div className="sm:col-span-2">
              <button
                type="button"
                className={`${button} w-full cursor-pointer`}
                onClick={() =>
                  action(async () => {
                    await request(token, '/admin/settings', { key: 'cardTransfer', value: settings }, 'PATCH');
                    toast.success('تنظیمات کارت ذخیره شد');
                  })
                }
              >
                ذخیره تنظیمات کارت‌به‌کارت
              </button>
            </div>
          </fieldset>
        </div>
      )}

      {/* Pending Receipts Queue / Archive */}
      <div className="rounded-2xl border border-stone-200/80 bg-white p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl bg-stone-100 p-1 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setView('pending')}
                className={`min-h-9 cursor-pointer rounded-lg px-3 py-1.5 transition ${
                  view === 'pending' ? 'bg-white text-[#1C1917] shadow-2xs' : 'text-stone-500 hover:text-stone-800'
                }`}
              >
                در انتظار بررسی
              </button>
              <button
                type="button"
                onClick={() => setView('archive')}
                className={`min-h-9 cursor-pointer rounded-lg px-3 py-1.5 transition ${
                  view === 'archive' ? 'bg-white text-[#1C1917] shadow-2xs' : 'text-stone-500 hover:text-stone-800'
                }`}
              >
                بایگانی همه رسیدها
              </button>
            </div>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                rows.length > 0 && view === 'pending' ? 'bg-amber-100 text-amber-800' : 'bg-stone-100 text-stone-500'
              }`}
            >
              {rows.length.toLocaleString('fa-IR')} مورد
            </span>
          </div>
          <button
            type="button"
            disabled={busy}
            className="min-h-9 cursor-pointer rounded-lg border border-stone-200 px-3 py-1.5 text-[11px] font-bold text-pink-700 transition hover:bg-pink-50"
            onClick={() => action(() => loadRows(view))}
          >
            به‌روزرسانی لیست
          </button>
        </div>

        {rows.length === 0 ? (
          <div className="rounded-xl border border-dashed border-stone-200 py-8 text-center text-xs text-stone-400">
            {view === 'pending'
              ? 'هیچ رسید کارت‌به‌کارت در انتظار بررسی وجود ندارد.'
              : 'هنوز هیچ رسید کارت‌به‌کارتی در سیستم ثبت نشده است.'}
          </div>
        ) : (
          <div className="space-y-2.5">
            {rows.map((row) => {
              const orderStatus = row.order?.status;
              const raw = row.rawResponse;
              const canReview =
                view === 'pending' ||
                (row.status === 'PENDING' &&
                  Boolean(row.refId) &&
                  orderStatus !== 'CANCELLED' &&
                  orderStatus !== 'REFUNDED');
              return (
              <div
                key={row.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200 bg-stone-50/50 p-3.5 text-xs"
              >
                <div className="flex min-w-0 flex-wrap items-center gap-2 sm:gap-3">
                  <span className="font-bold text-[#1C1917]">
                    سفارش <bdi dir="ltr">{row.order?.orderNumber || '—'}</bdi>
                  </span>
                  <strong className="tabular-nums text-pink-700">{(Number(row.amount) || 0).toLocaleString('fa-IR')} تومان</strong>
                  <span className="text-stone-500">
                    مقصد: {raw?.bank || '—'} · {(raw?.number || '').slice(-4) || '—'}
                  </span>
                  <span className="max-w-full break-all rounded-md bg-white px-2 py-0.5 font-mono text-[11px] text-stone-700 ring-1 ring-stone-200">
                    پیگیری: <bdi dir="ltr">{row.refId || 'ثبت نشده'}</bdi>
                  </span>
                  {view === 'archive' && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        row.status === 'VERIFIED'
                          ? 'bg-emerald-50 text-emerald-700'
                          : orderStatus === 'CANCELLED' || orderStatus === 'REFUNDED'
                            ? 'bg-red-50 text-red-700'
                            : raw?.rejected
                              ? 'bg-amber-50 text-amber-800'
                              : 'bg-stone-200/80 text-stone-700'
                      }`}
                    >
                      {row.status === 'VERIFIED'
                        ? 'تأییدشده'
                        : orderStatus === 'REFUNDED'
                          ? 'سفارش مرجوع‌شده'
                          : orderStatus === 'CANCELLED'
                            ? 'سفارش لغوشده'
                            : raw?.rejected
                              ? 'رد شده (منتظر اصلاح)'
                              : row.refId
                                ? 'در انتظار تأیید'
                                : 'منتظر ثبت کد پیگیری'}
                    </span>
                  )}
                  {raw?.receiptImageUrl && (
                    <PrivateReceiptPreview paymentId={row.id} token={token} compact />
                  )}
                </div>
                {canReview && (
                <div className="flex flex-wrap items-center gap-2">
                  {[true, false].map((approve) => (
                    <button
                      key={String(approve)}
                      type="button"
                      disabled={busy}
                      className={
                        approve
                          ? 'min-h-10 cursor-pointer rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50'
                          : 'min-h-10 cursor-pointer rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-bold text-red-700 hover:bg-red-100 disabled:opacity-50'
                      }
                      onClick={() =>
                        action(async () => {
                          if (
                            !window.confirm(
                              approve
                                ? 'واریز این مبلغ و کد پیگیری را در گردش حساب بانکی بررسی و تأیید می‌کنید؟'
                                : 'رسید برای اصلاح به مشتری برگردد؟',
                            )
                          )
                            return;
                          const result = await request(token, '/payments/card/' + row.id + '/review', {
                            approve,
                            reference: row.refId,
                          });
                          if (!result.ok) throw Error('ثبت نتیجه ناموفق بود');
                          if (approve) window.location.reload();
                          else setRows(rows.filter((item) => item.id !== row.id));
                        })
                      }
                    >
                      {approve ? 'تأیید واریز' : 'رد و درخواست اصلاح'}
                    </button>
                  ))}
                </div>
                )}
              </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );

  if (embedded) return content;

  return (
    <details className="rounded-2xl border border-stone-200 p-4">
      <summary className="cursor-pointer font-bold">
        کارت به کارت · تنظیمات و بررسی رسیدها ({rows.length.toLocaleString('fa-IR')})
      </summary>
      <div className="mt-4">{content}</div>
    </details>
  );
}

export function MyTransfers({token}:{token:string}){
  const [rows,setRows]=useState<Receipt[]>([]);
  useEffect(()=>{request(token,'/payments/card/mine').then(setRows).catch(()=>toast.error('دریافت رسیدها انجام نشد'))},[token]);
  return <>{rows.map(row=><Transfer key={row.id} row={row} token={token}/>)}</>;
}
