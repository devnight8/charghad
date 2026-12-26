'use client';

import React, { useState } from 'react';
import { Clock, MapPin, MessageCircle, Phone, Send } from 'lucide-react';
import { toast } from 'sonner';
import { BRAND_CONFIG } from '@charghad/shared';
import type { PageContent } from '@/lib/page-content';
import { useAuth } from '@/context/AuthContext';
import { CustomSelect } from '@/components/admin/CustomSelect';

import { clientApiUrl as API_BASE } from '@/lib/client-api-url';

export function ContactUsClient({ content }: { content: PageContent<'contact-us'> }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('مشاوره انتخاب سایز و پارچه');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { token } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const contactPhone = phone.trim().replace(/[۰-۹٠-٩]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩'.indexOf(digit) % 10));
    if (!name.trim() || !/^09\d{9}$/.test(contactPhone) || !message.trim()) {
      toast.error('نام، شماره موبایل معتبر و متن پیام رو وارد کنید.');
      return;
    }
    if (submitting) return;
    setSubmitting(true);
    try {
      const signedIn = Boolean(token && !token.startsWith('dev-jwt-'));
      const response = await fetch(`${API_BASE}${signedIn ? '/account/tickets' : '/contact'}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(signedIn ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(signedIn
          ? {
              subject,
              category: 'فرم تماس سایت',
              body: `${message.trim()}\n\nنام تماس: ${name.trim()}\nشماره تماس: ${contactPhone}`,
            }
          : { name: name.trim(), phone: contactPhone, subject, message: message.trim() }),
      });
      if (!response.ok) {
        toast.error('ثبت پیام انجام نشد. دوباره تلاش کنید.');
        return;
      }
      setName('');
      setPhone('');
      setMessage('');
      toast.success(signedIn ? 'پیام ثبت شد. پاسخ رو در تیکت‌های حساب کاربری ببینید.' : 'پیام برای پیگیری پشتیبانی ثبت شد.');
    } catch {
      toast.error('ارتباط با سرور برقرار نشد. دوباره تلاش کنید.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAF9] pb-20 pt-10">
      <div className="store-container max-w-6xl space-y-10">
        {/* Header */}
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-pink-50 px-4 py-1.5 text-xs font-bold text-[var(--brand-primary)]">
            <MessageCircle className="h-3.5 w-3.5" /> {content.eyebrow}
          </span>
          <h1 className="mt-3 text-3xl font-black text-[#1C1917]">{content.title}</h1>
          <p className="mt-2 whitespace-pre-line text-xs leading-7 text-stone-500 sm:text-sm">
            {content.intro}
          </p>
        </div>

        {/* Contact Info Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-3xl border border-stone-200/80 bg-white p-6 shadow-2xs">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-pink-50 text-[var(--brand-primary)]">
              <Phone className="h-5 w-5" />
            </div>
            <h2 className="text-sm font-black text-stone-900">{content.phoneTitle}</h2>
            <div className="mt-2 space-y-1 text-xs font-bold text-stone-600" dir="ltr">
              <a href={`tel:${BRAND_CONFIG.phonePrimary}`} className="block hover:text-[var(--brand-primary)]">
                {BRAND_CONFIG.phonePrimary}
              </a>
              <a href={`tel:${BRAND_CONFIG.phoneSecondary}`} className="block hover:text-[var(--brand-primary)]">
                {BRAND_CONFIG.phoneSecondary}
              </a>
            </div>
          </div>

          <div className="rounded-3xl border border-stone-200/80 bg-white p-6 shadow-2xs">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
              <Clock className="h-5 w-5" />
            </div>
            <h2 className="text-sm font-black text-stone-900">{content.hoursTitle}</h2>
            <p className="mt-2 whitespace-pre-line text-xs leading-6 text-stone-600">
              {content.hours}
            </p>
          </div>

          <div className="rounded-3xl border border-stone-200/80 bg-white p-6 shadow-2xs">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <MapPin className="h-5 w-5" />
            </div>
            <h2 className="text-sm font-black text-stone-900">{content.addressTitle}</h2>
            <p className="mt-2 whitespace-pre-line text-xs leading-6 text-stone-600">
              {content.address}
            </p>
          </div>
        </div>

        {/* Contact Form */}
        <div className="grid grid-cols-1 gap-8 rounded-3xl border border-stone-200/80 bg-white p-6 shadow-2xs sm:p-10 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <h2 className="text-xl font-black text-[#1C1917]">{content.formTitle}</h2>
            <p className="whitespace-pre-line text-xs leading-7 text-stone-500">
              {content.formIntro}
            </p>
            <div className="whitespace-pre-line rounded-2xl bg-stone-50 p-4 text-xs leading-7 text-stone-600">
              <b>{content.noteTitle}</b>{' '}{content.note}{' '}
              <a href="/my-account" className="font-bold text-[var(--brand-primary)] underline">
                {content.accountLabel}
              </a>{' '}
              {content.noteEnd}
            </div>
          </div>

          <form noValidate onSubmit={handleSubmit} className="space-y-4 lg:col-span-7">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-stone-700">نام و نام خانوادگی</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="مثلاً زهرا محمدی"
                  maxLength={100}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold text-stone-700">شماره موبایل</label>
                <input
                  type="tel"
                  dir="ltr"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="09123456789"
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-stone-700">موضوع پیام</label>
              <CustomSelect
                value={subject}
                onChange={setSubject}
                aria-label="موضوع پیام"
                options={[
                  { value: 'مشاوره انتخاب سایز و پارچه', label: 'مشاوره انتخاب سایز و پارچه' },
                  { value: 'پیگیری سفارش', label: 'پیگیری سفارش' },
                  { value: 'تعویض سایز و مرجوعی', label: 'تعویض سایز و مرجوعی' },
                  { value: 'سفارش عمده و همکاری', label: 'سفارش عمده و همکاری' },
                ]}
                buttonClassName="!rounded-xl !bg-stone-50 !px-3.5 !py-2.5 !text-xs !font-bold"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-stone-700">متن پیام</label>
              <textarea
                rows={4}
                maxLength={3000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="پیام یا سوال خود را بنویسید..."
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-l from-[var(--brand-primary)] to-[var(--brand-primary-hover)] px-7 py-3 text-xs font-bold text-white shadow-md transition hover:brightness-110 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              {submitting ? 'در حال ارسال...' : 'ارسال پیام'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
