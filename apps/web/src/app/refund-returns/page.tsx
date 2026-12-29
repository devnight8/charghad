import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRightLeft, CheckCircle2, Clock, PackageCheck, ShieldCheck, Wallet } from 'lucide-react';
import { StorefrontEditLink } from '@/components/admin/StorefrontEditLink';
import { fetchPageContent } from '@/lib/page-content-api';

export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'شرایط سفارش، پشتیبانی و ضمانت اصالت | حجاب‌سرای چارقد',
  description:
    'قوانین شفاف سفارش، راهنمای انتخاب دقیق قد و سایز چادر و عبا و ضمانت اصالت پارچه و دوخت مزونی در فروشگاه اینترنتی حجاب‌سرای چارقد.',
  alternates: { canonical: '/refund-returns' },
};

const STEPS = [
  { step: '۰۱', title: 'requestTitle', text: 'requestText' },
  { step: '۰۲', title: 'approvalTitle', text: 'approvalText' },
  { step: '۰۳', title: 'sendTitle', text: 'sendText' },
  { step: '۰۴', title: 'refundTitle', text: 'refundText' },
] as const;

export default async function RefundReturnsPage() {
  const content = await fetchPageContent('refund-returns');
  return (
    <div className="min-h-screen bg-[#FAFAF9] pb-20 pt-10">
      <StorefrontEditLink kind="page" slug="refund-returns" />
      <div className="store-container max-w-5xl space-y-10">
        <div className="rounded-3xl bg-gradient-to-l from-[#1C1917] to-[#2c1d24] p-8 text-white shadow-xl sm:p-10">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3.5 py-1 text-xs font-bold text-amber-300">
            <ShieldCheck className="h-4 w-4" /> {content.eyebrow}
          </span>
          <h1 className="mt-3 text-2xl font-black sm:text-3xl">{content.title}</h1>
          <p className="mt-2 max-w-2xl whitespace-pre-line text-xs leading-7 text-stone-300 sm:text-sm">
            {content.intro}
          </p>
        </div>

        {/* 4 Steps */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s) => (
            <div key={s.step} className="rounded-3xl border border-stone-200/80 bg-white p-5 shadow-2xs">
              <span className="font-mono text-2xl font-black text-pink-200">{s.step}</span>
              <h2 className="mt-2 text-sm font-black text-stone-900">{content[s.title]}</h2>
              <p className="mt-1.5 whitespace-pre-line text-xs leading-6 text-stone-500">{content[s.text]}</p>
            </div>
          ))}
        </div>

        {/* Conditions */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-3xl border border-stone-200/80 bg-white p-6 shadow-2xs">
            <h2 className="mb-4 flex items-center gap-2 text-base font-black text-stone-900">
              <PackageCheck className="h-5 w-5 text-emerald-600" />
              {content.conditionsTitle}
            </h2>
            <ul className="space-y-3 text-xs leading-6 text-stone-600">
              {content.conditions.split('\n').filter((line) => line.trim()).map((line, index) => (
                <li key={index} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-emerald-500" />
                  {line}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-3xl border border-stone-200/80 bg-white p-6 shadow-2xs">
            <h2 className="mb-4 flex items-center gap-2 text-base font-black text-stone-900">
              <Wallet className="h-5 w-5 text-[var(--brand-primary)]" />
              {content.costsTitle}
            </h2>
            <ul className="space-y-3 text-xs leading-6 text-stone-600">
              <li className="flex items-start gap-2">
                <Clock className="mt-1 h-4 w-4 shrink-0 text-[var(--brand-primary)]" />
                <span className="whitespace-pre-line">{content.deliveryCost}</span>
              </li>
              <li className="flex items-start gap-2">
                <ArrowRightLeft className="mt-1 h-4 w-4 shrink-0 text-[var(--brand-primary)]" />
                <span className="whitespace-pre-line">{content.refundMethod}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="text-center">
          <Link
            href="/my-account"
            className="inline-flex items-center gap-2 rounded-2xl bg-[var(--brand-primary)] px-7 py-3.5 text-xs font-bold text-white shadow-md transition hover:bg-[var(--brand-primary-hover)]"
          >
            <ArrowRightLeft className="h-4 w-4" />
            {content.accountLabel}
          </Link>
        </div>
      </div>
    </div>
  );
}
