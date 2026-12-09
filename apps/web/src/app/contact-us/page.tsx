'use client';

import React, { useState } from 'react';
import { Clock, MapPin, MessageCircle, Phone, Send } from 'lucide-react';
import { toast } from 'sonner';
import { BRAND_CONFIG } from '@charghad/shared';

export default function ContactUsPage() {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('مشاوره انتخاب سایز و پارچه');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !message.trim()) {
      toast.error('لطفاً نام، شماره تماس و متن پیام خود را تکمیل کنید.');
      return;
    }
    setSubmitting(true);
    setTimeout(() => {
      setSubmitting(false);
      setName('');
      setPhone('');
      setMessage('');
      toast.success('پیام شما با موفقیت ثبت شد؛ کارشناسان چارقد در اسرع وقت با شما تماس می‌گیرند.');
    }, 450);
  };

  return (
    <div className="min-h-screen bg-[#FAFAF9] pb-20 pt-10">
      <div className="store-container max-w-6xl space-y-10">
        {/* Header */}
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-pink-50 px-4 py-1.5 text-xs font-bold text-[#e4097f]">
            <MessageCircle className="h-3.5 w-3.5" /> ارتباط با {BRAND_CONFIG.name}
          </span>
          <h1 className="mt-3 text-3xl font-black text-[#1C1917]">همراه و پاسخگوی شما هستیم</h1>
          <p className="mt-2 text-xs leading-7 text-stone-500 sm:text-sm">
            برای مشاوره انتخاب قد چادر و عبا، پیگیری سفارش‌ها یا همکاری فروش عمده از طریق راه‌های زیر با ما در ارتباط باشید.
          </p>
        </div>

        {/* Contact Info Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-3xl border border-stone-200/80 bg-white p-6 shadow-2xs">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-pink-50 text-[#e4097f]">
              <Phone className="h-5 w-5" />
            </div>
            <h2 className="text-sm font-black text-stone-900">تلفن پشتیبانی و مشاوره</h2>
            <div className="mt-2 space-y-1 text-xs font-bold text-stone-600" dir="ltr">
              <a href={`tel:${BRAND_CONFIG.phonePrimary}`} className="block hover:text-[#e4097f]">
                {BRAND_CONFIG.phonePrimary}
              </a>
              <a href={`tel:${BRAND_CONFIG.phoneSecondary}`} className="block hover:text-[#e4097f]">
                {BRAND_CONFIG.phoneSecondary}
              </a>
            </div>
          </div>

          <div className="rounded-3xl border border-stone-200/80 bg-white p-6 shadow-2xs">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
              <Clock className="h-5 w-5" />
            </div>
            <h2 className="text-sm font-black text-stone-900">ساعات پاسخگویی</h2>
            <p className="mt-2 text-xs leading-6 text-stone-600">
              شنبه تا پنج‌شنبه: ۹ صبح الی ۲۲ شب
              <br />
              پشتیبانی آنلاین واتساپ و ایتا همه‌روزه
            </p>
          </div>

          <div className="rounded-3xl border border-stone-200/80 bg-white p-6 shadow-2xs">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <MapPin className="h-5 w-5" />
            </div>
            <h2 className="text-sm font-black text-stone-900">مرکز ارسال و دفتر مرکزی</h2>
            <p className="mt-2 text-xs leading-6 text-stone-600">
              اهواز — ارسال مستقیم با پست پیشتاز و تیپاکس به تمامی شهرهای ایران
            </p>
          </div>
        </div>

        {/* Contact Form */}
        <div className="grid grid-cols-1 gap-8 rounded-3xl border border-stone-200/80 bg-white p-6 shadow-2xs sm:p-10 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <h2 className="text-xl font-black text-[#1C1917]">ارسال پیام مستقیم به تیم چارقد</h2>
            <p className="text-xs leading-7 text-stone-500">
              اگر درباره سایز یک مدل، جنس پارچه یا وضعیت سفارش خود سوالی دارید، فرم روبه‌رو را پر کنید تا در کمتر از ۲ ساعت کاری پاسخ شما را ارسال کنیم.
            </p>
            <div className="rounded-2xl bg-stone-50 p-4 text-xs leading-7 text-stone-600">
              <b>نکته سریع:</b> برای پیگیری لحظه‌ای سفارش یا ثبت درخواست تعویض سایز، می‌توانید مستقیم از بخش{' '}
              <a href="/my-account" className="font-bold text-[#e4097f] underline">
                حساب کاربری
              </a>{' '}
              تیکت ثبت کنید.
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
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs outline-none focus:border-[#e4097f] focus:bg-white"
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
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs outline-none focus:border-[#e4097f] focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-stone-700">موضوع پیام</label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs font-bold outline-none focus:border-[#e4097f] focus:bg-white"
              >
                <option value="مشاوره انتخاب سایز و پارچه">مشاوره انتخاب سایز و پارچه</option>
                <option value="پیگیری سفارش">پیگیری سفارش</option>
                <option value="تعویض سایز و مرجوعی">تعویض سایز و مرجوعی</option>
                <option value="سفارش عمده و همکاری">سفارش عمده و همکاری</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-stone-700">متن پیام</label>
              <textarea
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="پیام یا سوال خود را بنویسید..."
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs outline-none focus:border-[#e4097f] focus:bg-white"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-l from-[#e4097f] to-[#c5076d] px-7 py-3 text-xs font-bold text-white shadow-md transition hover:brightness-110 disabled:opacity-50"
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
