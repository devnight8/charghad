'use client';
import { useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Copy, Crown, Gift } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { toast } from 'sonner';

import { clientApiUrl } from '@/lib/client-api-url';

const api = `${clientApiUrl}/club`;

export function Club({ points }: { points: number }) {
  const { token } = useAuth();
  const [member, setMember] = useState<{ inviteCode: string; invitedBy?: string }>();
  const [loading, setLoading] = useState(Boolean(token));
  const [inviteOpen, setInviteOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const tier = points >= 500 ? 'طلایی' : points >= 100 ? 'نقره‌ای' : 'برنزی';
  const target = points < 100 ? 100 : 500;
  const remaining = (target - points).toLocaleString('fa-IR');

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    fetch(api, { headers: { Authorization: 'Bearer ' + token }, signal: controller.signal })
      .then(response => response.ok ? response.json() : undefined)
      .then(setMember)
      .catch(() => {})
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [token]);

  async function register(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!member || saving) return;
    const code = String(new FormData(event.currentTarget).get('code') || '').trim();
    if (!code) return toast.error('کد معرف را وارد کنید');
    setSaving(true);
    try {
      const response = await fetch(api + '/invite', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      });
      if (!response.ok) return toast.error('کد معتبر نیست یا قبلاً سفارش داشته‌اید');
      setMember({ ...member, invitedBy: 'registered' });
      toast.success('معرف ثبت شد');
    } catch {
      toast.error('ارتباط برقرار نشد. دوباره تلاش کنید.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="@container rounded-3xl border border-stone-200/80 bg-white p-5 text-stone-900 shadow-2xs sm:p-6">
      <div className="grid items-center gap-5 @2xl:grid-cols-[2fr_3fr] @2xl:gap-7">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-2xl bg-amber-50 p-3 text-amber-600"><Crown size={21} /></span>
            <h2 className="text-base font-black">باشگاه چارقد</h2>
            <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-bold">{tier}</span>
          </div>
          <div className="mt-5 flex items-baseline justify-between gap-2 text-xs text-stone-500">
            <strong className="text-sm text-stone-900">{points.toLocaleString('fa-IR')} امتیاز</strong>
            {points < 500 && <span>هدف: {target.toLocaleString('fa-IR')}</span>}
          </div>
          <div className="my-2 h-2 overflow-hidden rounded-full bg-stone-100">
            <div className="h-full rounded-full bg-brand" style={{ width: Math.min(100, points / target * 100) + '%' }} />
          </div>
          <p className="text-xs leading-6 text-stone-500">
            {points >= 500 ? 'به بالاترین سطح باشگاه رسیدید.' : remaining + ' امتیاز تا سطح ' + (points < 100 ? 'نقره‌ای' : 'طلایی')}
          </p>
        </div>

        <div className="min-w-0 border-t border-stone-100 pt-5 @2xl:border-t-0 @2xl:border-r @2xl:pt-0 @2xl:pr-7">
          <AnimatePresence mode="wait" initial={false}>
            {loading ? (
              <motion.div
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="space-y-3"
                aria-hidden="true"
              >
                <div className="h-5 w-32 animate-pulse rounded-lg bg-stone-100" />
                <div className="h-4 w-56 animate-pulse rounded-lg bg-stone-100" />
                <div className="h-11 w-full animate-pulse rounded-xl bg-stone-100" />
              </motion.div>
            ) : member?.inviteCode ? (
              <motion.div
                key="invite"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              >
                <h3 className="flex items-center gap-2 text-sm font-black"><Gift size={18} className="text-brand" />دعوت از دوستان</h3>
                <p className="mt-2 text-xs leading-6 text-stone-600">با اولین پرداخت اینترنتی دوستتان، <strong className="text-brand">۲۰٬۰۰۰ تومان</strong> اعتبار بگیرید.</p>
                <div className="mt-3 flex items-center gap-2 rounded-xl border border-dashed border-pink-200 bg-pink-50/50 px-3 py-2">
                  <code dir="ltr" className="min-w-0 flex-1 select-all text-center font-mono text-sm font-semibold break-all">{member.inviteCode}</code>
                  <button type="button" className="flex min-h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-xs font-bold text-brand shadow-xs transition hover:bg-pink-50" onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(member.inviteCode);
                      toast.success('کد دعوت کپی شد');
                    } catch {
                      toast.error('کد دعوت را انتخاب و کپی کنید.');
                    }
                  }}><Copy size={14} />کپی</button>
                </div>
                {!member.invitedBy && (
                  <div className="mt-3 text-xs">
                    <button
                      type="button"
                      onClick={() => setInviteOpen((prev) => !prev)}
                      aria-expanded={inviteOpen}
                      className="inline-flex cursor-pointer items-center gap-1 font-bold text-stone-600 transition-colors hover:text-brand"
                    >
                      <span>کد معرف دارید؟</span>
                      <ChevronDown
                        size={15}
                        className={`transition-transform duration-300 ease-out ${inviteOpen ? 'rotate-180 text-brand' : ''}`}
                      />
                    </button>
                    <AnimatePresence initial={false}>
                      {inviteOpen && (
                        <motion.form
                          key="invite-form"
                          initial={{ opacity: 0, height: 0, y: -4 }}
                          animate={{ opacity: 1, height: 'auto', y: 0 }}
                          exit={{ opacity: 0, height: 0, y: -4 }}
                          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                          className="overflow-hidden"
                          onSubmit={register}
                        >
                          <div className="mt-3 flex flex-wrap gap-2 pb-1">
                            <input
                              required
                              name="code"
                              dir="auto"
                              aria-label="کد معرف"
                              placeholder="کد معرف را وارد کنید"
                              className="h-11 min-w-0 flex-[1_1_10rem] rounded-xl border border-stone-200 px-3 outline-none transition focus:border-brand focus:ring-2 focus:ring-pink-100"
                            />
                            <button
                              disabled={saving}
                              className="h-11 grow cursor-pointer rounded-xl bg-brand px-4 font-bold text-white transition hover:bg-brand-hover disabled:opacity-60"
                            >
                              {saving ? 'در حال ثبت…' : 'ثبت معرف'}
                            </button>
                            <p className="w-full text-stone-500">کد معرف را پیش از اولین سفارش ثبت کنید.</p>
                          </div>
                        </motion.form>
                      )}
                    </AnimatePresence>
                  </div>
                )}
              </motion.div>
            ) : (
              <motion.div
                key="tiers"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              >
                <h3 className="flex items-center gap-2 text-sm font-black"><Crown size={17} className="text-amber-500" />سطوح باشگاه مشتریان</h3>
                <p className="mt-1.5 text-xs leading-6 text-stone-500">با هر خرید امتیاز جمع کنید و به سطوح بالاتر باشگاه چارقد ارتقا پیدا کنید.</p>
                <div className="mt-3.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {[
                    { name: 'برنزی', range: '۰ تا ۹۹', active: tier === 'برنزی' },
                    { name: 'نقره‌ای', range: '۱۰۰ تا ۴۹۹', active: tier === 'نقره‌ای' },
                    { name: 'طلایی', range: '۵۰۰ به بالا', active: tier === 'طلایی' },
                  ].map((level) => (
                    <div
                      key={level.name}
                      className={`rounded-2xl border px-3 py-2.5 text-center transition ${
                        level.active
                          ? 'border-pink-200 bg-pink-50/70 text-brand shadow-2xs'
                          : 'border-stone-100 bg-stone-50/70 text-stone-600'
                      }`}
                    >
                      <p className="text-xs font-black">{level.name}</p>
                      <p className="mt-0.5 text-[11px] opacity-80">{level.range} امتیاز</p>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}

export function CartReminder() {
  const {token}=useAuth();
  const {items}=useCart();
  const [enabled,setEnabled]=useState(false);
  useEffect(()=>{
    if(token) fetch(api,{headers:{Authorization:'Bearer '+token}}).then(response=>response.json()).then(data=>setEnabled(!!data.reminderAt)).catch(()=>{});
  },[token]);
  if(!token) return null;
  return <button type="button" className="mb-3 inline-flex min-h-9 items-center text-xs font-bold text-brand" onClick={async ()=>{
    const count=enabled?0:items.length;
    const response=await fetch(api+'/reminder',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({count})});
    if(response.ok) setEnabled(!enabled);
    else toast.error('یادآوری ثبت نشد');
  }}>{enabled?'لغو یادآوری پیامکی':'دو ساعت دیگر با پیامک یادآوری کن'}</button>;
}

export function Offer() {
  const [offer,setOffer]=useState<{code:string;expiresAt:string;value:number;type:string;minOrderAmount?:number}>();
  const [now,setNow]=useState(Date.now);
  useEffect(()=>{
    fetch(api+'/offer').then(response=>response.json()).then(setOffer).catch(()=>{});
    if('serviceWorker' in navigator && process.env.NODE_ENV==='production') navigator.serviceWorker.register('/store-worker.js').catch(()=>{});
  },[]);
  useEffect(()=>{
    if(!offer) return;
    const timer=setInterval(()=>setNow(Date.now()),1000);
    return ()=>clearInterval(timer);
  },[offer]);
  if(!offer?.expiresAt) return null;
  const seconds=Math.floor((Date.parse(offer.expiresAt)-now)/1000);
  if(seconds<=0) return null;
  return <div className="bg-stone-900 p-2 text-center text-xs leading-6 text-white">
    {offer.value.toLocaleString('fa-IR')}{offer.type==='PERCENT'?'٪':' تومان'} تخفیف با کد <b className="select-all">{offer.code}</b>
    {offer.minOrderAmount?' از خرید '+offer.minOrderAmount.toLocaleString('fa-IR')+' تومان':''} ·
    <b dir="ltr" className="mx-2 tabular-nums">{[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(part=>String(part).padStart(2,'0')).join(':')}</b>
  </div>;
}
