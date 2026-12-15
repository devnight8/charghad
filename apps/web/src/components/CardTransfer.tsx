'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { clientApiUrl as api } from '@/lib/client-api-url';

type Settings = { number:string; bank:string; holder:string; enabled:boolean };
export type Receipt = { id:string; order:{orderNumber:string}; amount:number; refId:string|null; rawResponse:Settings & {rejected?:boolean; receiptImageUrl?:string} };
const digits = (value:string) => value.replace(/[۰-۹٠-٩]/g, digit => String(digit.charCodeAt(0)%16)).replace(/\D/g,'');
const field = 'w-full rounded-xl border border-stone-200 bg-white p-3 text-sm';
const button = 'rounded-xl bg-pink-600 px-4 py-3 text-sm font-bold text-white disabled:opacity-50';

async function request(token:string,path:string,body?:object,method='POST'){
  const result=await fetch(api+path,{method:body?method:'GET',cache:'no-store',
    headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
  const data=await result.json().catch(()=>({}));
  if(!result.ok)throw Error(data.message||'درخواست انجام نشد');
  return data;
}

export function Transfer({token,row,onSent}:{token:string;row:Receipt;onSent?:()=>void}){
  const [reference,setReference]=useState('');
  const [sent,setSent]=useState(row.refId);
  const [receiptUrl,setReceiptUrl]=useState(row.rawResponse.receiptImageUrl||'');
  const [uploading,setUploading]=useState(false);
  const [busy,setBusy]=useState(false);
  const destination=row.rawResponse;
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
  return <section className="mx-auto my-6 max-w-lg space-y-4 rounded-3xl border border-stone-200 bg-white p-6 text-center text-sm">
    <h2 className="font-bold">کارت به کارت · سفارش <bdi>{row.order.orderNumber}</bdi></h2>
    <strong className="block text-xl">{row.amount.toLocaleString('fa-IR')} تومان</strong>
    {sent?<p className="rounded-xl bg-amber-50 p-4 text-amber-900">کد پیگیری <bdi>{sent}</bdi> ثبت شد. منتظر تأیید فروشگاه باشید (پس از بررسی پیامک ارسال می‌شود).</p>:<>
      {destination.rejected&&<p className="text-red-600">رسید تأیید نشد. قبل از واریز مجدد، کد پیگیری را بررسی کنید.</p>}
      <div className="rounded-2xl bg-stone-900 p-5 text-white">
        <p>{destination.bank} · {destination.holder}</p>
        <p dir="ltr" className="my-3 font-mono text-xl">{destination.number.match(/.{4}/g)?.join(' ')}</p>
        <button onClick={()=>navigator.clipboard.writeText(destination.number).then(()=>toast.success('شماره کارت کپی شد')).catch(()=>toast.error('شماره را دستی کپی کنید'))}>کپی شماره کارت</button>
      </div>
      <input className={field} dir="ltr" aria-label="کد پیگیری بانکی" placeholder="کد پیگیری بانکی پس از واریز" inputMode="numeric" value={reference} onChange={event=>setReference(digits(event.target.value).slice(0,24))}/>
      <div className="rounded-xl border border-dashed border-stone-300 bg-stone-50 p-3 text-xs">
        <label className="inline-flex cursor-pointer items-center gap-2 font-bold text-stone-700 hover:text-pink-600">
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
        {receiptUrl && (
          <a href={receiptUrl} target="_blank" rel="noreferrer" className="mt-2 block">
            <img src={receiptUrl} alt="تصویر فیش واریزی" className="mx-auto max-h-36 rounded-lg border border-stone-200 object-contain" />
          </a>
        )}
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

export function CardAdmin({token}:{token:string}){
  const [settings,change]=useState<Settings>();
  const [rows,setRows]=useState<Receipt[]>([]);
  const [busy,lock]=useState(false);
  useEffect(()=>{
    request(token,'/admin/settings').then(data=>change(data.cardTransfer??{enabled:false,number:'',holder:'',bank:''}))
      .catch(()=>toast.error('تنظیمات کارت دریافت نشد'));
    request(token,'/payments/card/review').then(setRows).catch(()=>toast.error('رسیدها دریافت نشد'));
  },[token]);
  async function action(work:()=>Promise<void>){
    lock(true);
    try{await work()}catch(error){toast.error((error as Error).message)}finally{lock(false)}
  }
  return <details className="rounded-xl border border-stone-200 p-4">
    <summary className="cursor-pointer font-bold">کارت به کارت · تنظیمات و بررسی رسیدها ({rows.length.toLocaleString('fa-IR')})</summary>
    {settings&&<fieldset disabled={busy} className="my-4 grid gap-3 sm:grid-cols-3">
      <label className="sm:col-span-3"><input type="checkbox" checked={settings.enabled} onChange={event=>change({...settings,enabled:event.target.checked})}/> فعال در تسویه حساب</label>
      <label>شماره کارت<input className={field} dir="ltr" inputMode="numeric" value={settings.number} onChange={event=>change({...settings,number:digits(event.target.value).slice(0,16)})}/></label>
      <label>نام صاحب کارت<input className={field} value={settings.holder} onChange={event=>change({...settings,holder:event.target.value})}/></label>
      <label>بانک<input className={field} value={settings.bank} onChange={event=>change({...settings,bank:event.target.value})}/></label>
      <button className={button} onClick={()=>action(async()=>{
        await request(token,'/admin/settings',{key:'cardTransfer',value:settings},'PATCH');
        toast.success('تنظیمات کارت ذخیره شد');
      })}>ذخیره تنظیمات</button>
    </fieldset>}
    <button disabled={busy} className="py-3 font-bold text-pink-700" onClick={()=>action(async()=>setRows(await request(token,'/payments/card/review')))}>به‌روزرسانی رسیدها</button>
    {rows.map(row=><div key={row.id} className="flex flex-wrap items-center gap-3 border-t border-stone-200 py-4">
      <span>سفارش <bdi>{row.order.orderNumber}</bdi></span>
      <strong>{row.amount.toLocaleString('fa-IR')} تومان</strong>
      <span>مقصد: {row.rawResponse.bank} · {row.rawResponse.number.slice(-4)}</span>
      <span>پیگیری: <bdi>{row.refId}</bdi></span>
      {row.rawResponse.receiptImageUrl && (
        <a
          href={row.rawResponse.receiptImageUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs font-bold text-pink-700 hover:bg-pink-50"
        >
          <img src={row.rawResponse.receiptImageUrl} alt="فیش" className="h-6 w-6 rounded object-cover" />
          <span>مشاهده فیش</span>
        </a>
      )}
      {[true,false].map(approve=><button key={String(approve)} disabled={busy} className={approve?button:'text-red-700'} onClick={()=>action(async()=>{
        if(!window.confirm(approve?'واریز این مبلغ و کد پیگیری را در گردش حساب بانکی بررسی و تأیید می‌کنید؟':'رسید برای اصلاح به مشتری برگردد؟'))return;
        const result=await request(token,'/payments/card/'+row.id+'/review',{approve,reference:row.refId});
        if(!result.ok)throw Error('ثبت نتیجه ناموفق بود');
        if(approve)window.location.reload();
        else setRows(rows.filter(item=>item.id!==row.id));
      })}>{approve?'تأیید واریز':'رد و درخواست اصلاح'}</button>)}
    </div>)}
  </details>;
}

export function MyTransfers({token}:{token:string}){
  const [rows,setRows]=useState<Receipt[]>([]);
  useEffect(()=>{request(token,'/payments/card/mine').then(setRows).catch(()=>toast.error('دریافت رسیدها انجام نشد'))},[token]);
  return <>{rows.map(row=><Transfer key={row.id} row={row} token={token}/>)}</>;
}
