'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { CardAdmin } from '../CardTransfer';
import type { PrintableOrder } from './PrintOrderModal';

import { clientApiUrl as api } from '@/lib/client-api-url';
type Payment = {status:string; gateway:string; amount:number; refId?:string; createdAt:string};
type Order = PrintableOrder & {status:string; payments?:Payment[]};
type Customer = {phone:string; firstName?:string|null; lastName?:string|null; role:string};
type Cost = {orderId:string; amount:number};
const money = (value:number) => value.toLocaleString('fa-IR');
async function download(name:string, rows:(string|number)[][]) {
  const {default:write} = await import('write-excel-file/browser');
  await write(rows.map(row => row.map(value => typeof value === 'number'
    ? {type:Number,value} : {type:String,value}))).toFile(name + '.xlsx');
}

export function Finance({orders, customers, token, admin}:{
  orders:Order[]; customers:Customer[]; token:string; admin:boolean;
}) {
  const [costs,setCosts] = useState<Record<string,number>>({});
  const [filter,setFilter] = useState('');
  useEffect(() => {
    if (!admin || !token) return;
    const controller = new AbortController();
    fetch(api + '/admin/costs', {
      headers: { Authorization: 'Bearer ' + token },
      signal: controller.signal,
    })
      .then(response => {
        if (!response.ok) throw new Error(response.statusText);
        return response.json();
      })
      .then((rows: Cost[]) => setCosts(Object.fromEntries(rows.map(row => [row.orderId, row.amount]))))
      .catch(() => {
        if (!controller.signal.aborted) toast.error('هزینه‌ها دریافت نشد', { id: 'admin-costs' });
      });
    return () => controller.abort();
  },[admin,token]);
  const transactions = orders.flatMap(order => {
    const titles = [...new Set(order.items.map(item => item.titleSnapshot).filter(Boolean))];
    return (order.payments || []).map(payment => ({
      ...payment, number: order.orderNumber, products: titles.join('، ') || 'نام محصول ثبت نشده',
    }));
  })
    .filter(payment => !filter || payment.status === filter);
  const sales = orders.filter(order => ['PAID','PROCESSING','SHIPPED','DELIVERED'].includes(order.status)
    && !order.payments?.some(payment => payment.gateway === 'sandbox' && payment.status === 'VERIFIED'));
  const complete = sales.filter(order => costs[order.id] !== undefined);
  const profit = complete.reduce((sum,order) => sum + order.totalAmount - costs[order.id],0);
  const button = 'rounded-xl border border-stone-200 px-3 py-2 hover:border-brand';
  const maximum = Math.max(1,...complete.map(order => Math.abs(order.totalAmount-costs[order.id])));
  return <section className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5 text-xs">
    <div className="flex flex-wrap items-center gap-3">
      <h2 className="ml-auto text-base font-black">گزارش مالی · {money(orders.length)} سفارش اخیر</h2>
      <button className={button} onClick={()=>download('orders',[['سفارش','تلفن','مبلغ','وضعیت','تاریخ'],...orders.map(order=>[order.orderNumber,order.user?.phone||'',order.totalAmount,order.status,order.createdAt])])}>اکسل سفارش‌ها</button>
      <button className={button} onClick={()=>download('customers',[['مشتری','تلفن','نقش'],...customers.map(customer=>[[customer.firstName,customer.lastName].join(' '),customer.phone,customer.role])])}>اکسل مشتریان</button>
    </div>
    {admin && <details><summary className="cursor-pointer font-bold">سود بر اساس هزینه ثبت‌شده: {complete.length ? money(profit)+' تومان' : 'هنوز محاسبه نشده'} · {complete.length} از {sales.length} فروش</summary>
      <p className="my-3">برای هر سفارش، مجموع هزینه کالا و ارسال را به تومان وارد کنید. سفارش بدون هزینه و پرداخت تستی در سود محاسبه نمی‌شود.</p>
      <div className="max-h-72 overflow-auto">{sales.map(order => <form key={order.id} className="flex flex-wrap items-center gap-3 border-t py-2" onSubmit={async event=>{
        event.preventDefault();
        const amount=Number(new FormData(event.currentTarget).get('amount'));
        const response=await fetch(api+'/admin/costs/'+order.id,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({amount})});
        if(response.ok) setCosts(previous=>({...previous,[order.id]:amount}));
        else toast.error('هزینه ذخیره نشد');
      }}>
        <span>{order.orderNumber} · {money(order.totalAmount)}</span>
        <input key={costs[order.id]} required name="amount" type="number" min="0" className="w-32 rounded-lg border p-2" defaultValue={costs[order.id]} placeholder="هزینه کل"/>
        <button className={button}>ثبت</button>
        {costs[order.id]!==undefined && <><span>{money(order.totalAmount-costs[order.id])}</span><div className="min-w-20 flex-1"><div className="h-2 rounded" style={{background:order.totalAmount>=costs[order.id]?'#059669':'#e11d48',width:100*Math.abs(order.totalAmount-costs[order.id])/maximum+'%'}}/></div></>}
      </form>)}</div></details>}
    {admin&&<CardAdmin token={token}/>}
    <details><summary className="cursor-pointer font-bold">پرداخت‌ها و کدهای پیگیری</summary>
      <select className={button+' my-3'} value={filter} onChange={event=>setFilter(event.target.value)}>
        <option value="">همه</option><option value="VERIFIED">موفق</option><option value="FAILED">ناموفق</option><option value="PENDING">در انتظار</option><option value="REFUNDED">برگشتی</option>
      </select>
      <div className="max-h-72 overflow-auto"><table className="w-full whitespace-nowrap text-right"><thead><tr>{['نام محصول','زمان','درگاه','تومان','وضعیت','پیگیری'].map(title=><th key={title}>{title}</th>)}</tr></thead>
        <tbody>{transactions.map((payment,index) => (
          <tr key={index} className="border-t">
            <td className="min-w-52 max-w-xs p-2">
              <div className="whitespace-normal break-words font-bold leading-6">{payment.products}</div>
              <div className="text-[11px] opacity-75">شماره سفارش: <bdi dir="ltr">{payment.number}</bdi></div>
            </td>
            {[new Date(payment.createdAt).toLocaleString('fa-IR'),payment.gateway,money(payment.amount),payment.status,payment.refId||'—'].map((cell,column)=><td className="p-2" key={column}>{cell}</td>)}
          </tr>
        ))}</tbody>
      </table>{!transactions.length && 'تراکنشی وجود ندارد.'}</div>
    </details>
  </section>;
}
