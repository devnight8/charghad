'use client';

import Link from 'next/link';
import { Phone, MapPin, ShieldCheck, Truck, RefreshCw, Sparkles, Clock } from 'lucide-react';
import { SITE_ASSETS } from '@/lib/catalog';
import { useSiteConfig } from '@/context/SiteConfigContext';
import type { FooterLayoutStyle, LiveFooterLink, LiveFooterSettings } from '@/context/SiteConfigContext';
import { FooterSocialIcon } from '@/components/shared/FooterSocialIcon';

function FooterLinkItem({ link, className = 'transition hover:opacity-75' }: { link: LiveFooterLink; className?: string }) {
  if (link.href.startsWith('/')) {
    return <Link href={link.href} className={className}>{link.label}</Link>;
  }
  return (
    <a href={link.href} target="_blank" rel="noreferrer" className={className}>
      {link.label}
    </a>
  );
}

function TrustBadge({ footer, lightCard = true }: { footer: LiveFooterSettings; lightCard?: boolean }) {
  const html = (footer.trustHtml || '').trim();
  const img = (footer.trustImageUrl || '').trim();
  const href = (footer.trustLinkUrl || '#').trim();

  if (html) {
    return (
      <div
        className="inline-flex min-h-28 min-w-28 max-w-full flex-wrap items-center justify-center gap-3 rounded-2xl border border-stone-200/80 bg-white p-3 text-center text-xs shadow-lg shadow-black/15"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }
  if (img) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex h-32 w-32 items-center justify-center rounded-2xl border border-stone-200/80 bg-white p-3 shadow-lg shadow-black/15 transition hover:scale-[1.03] hover:shadow-xl"
      >
        <img
          src={img}
          alt={footer.trustLabel || footer.trustTitle}
          className="max-h-26 max-w-26 w-auto object-contain"
        />
      </a>
    );
  }
  return (
    <div
      style={
        lightCard
          ? undefined
          : { backgroundColor: footer.trustBadgeBackgroundColor, borderColor: footer.trustBadgeBorderColor }
      }
      className={`flex min-h-28 w-full max-w-52 flex-col items-center justify-center rounded-2xl border p-4 text-center text-xs ${
        lightCard ? 'border-stone-200 bg-stone-50 text-stone-700' : ''
      }`}
    >
      <ShieldCheck className="mb-1.5 h-8 w-8" style={{ color: footer.accentColor }} />
      <span className="font-bold">{footer.trustLabel}</span>
      {footer.trustDescription && (
        <span className="mt-1 text-[10px] leading-5 opacity-80">{footer.trustDescription}</span>
      )}
    </div>
  );
}

function SocialIcons({
  footer,
  variant = 'plain',
}: {
  footer: LiveFooterSettings;
  variant?: 'plain' | 'circle' | 'dark-circle';
}) {
  const active = footer.socialLinks.filter((social) => social.isActive && social.url.trim());
  const cls =
    variant === 'dark-circle'
      ? 'flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white transition hover:border-white/40 hover:bg-white/15'
      : variant === 'circle'
        ? 'flex h-10 w-10 items-center justify-center rounded-full border border-stone-200 bg-white shadow-2xs transition hover:-translate-y-0.5 hover:border-stone-300 hover:shadow-sm'
        : 'flex h-10 w-10 items-center justify-center rounded-full transition hover:bg-black/5 hover:opacity-75';

  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      {active.map((social) => (
        <a
          key={social.id}
          href={social.url}
          target="_blank"
          rel="noopener noreferrer"
          title={social.name}
          aria-label={social.name}
          style={variant === 'dark-circle' ? undefined : { color: social.color }}
          className={cls}
        >
          <FooterSocialIcon icon={social.icon} className="h-[18px] w-[18px]" />
        </a>
      ))}
    </div>
  );
}

const SERVICE_BADGES = [
  { icon: ShieldCheck, title: 'ضمانت اصالت پارچه', desc: 'تأیید کیفیت قبل از ارسال' },
  { icon: RefreshCw, title: '۷ روز تعویض سایز', desc: 'تعویض قد بدون دردسر' },
  { icon: Truck, title: 'ارسال سریع سراسری', desc: 'بسته‌بندی شیک و مطمئن' },
  { icon: Sparkles, title: 'دوخت مزونی دقیق', desc: 'کنترل کیفیت تک‌به‌تک' },
];

export function Footer() {
  const { general, footer } = useSiteConfig();
  const layout: FooterLayoutStyle = footer.footerLayout || 'classic';
  const brandText = (text: string) => text.split('{brandName}').join(general.brandName);
  const logoH = Math.min(120, Math.max(24, Number(footer.logoHeight) || 48));
  const padT = Math.min(200, Math.max(16, Number(footer.footerPaddingTop) || 64));
  const padB = Math.min(200, Math.max(16, Number(footer.footerPaddingBottom) || 40));
  const minH = Number(footer.footerMinHeight) > 0 ? Math.min(600, Number(footer.footerMinHeight)) : undefined;

  // 2. Editorial Light Minimal
  if (layout === 'editorial') {
    return (
      <footer className="mt-16 border-t border-stone-200 bg-[#FAFAF9] pb-14 text-stone-700 lg:pb-0">
        <div
          className="store-container"
          style={{ paddingTop: `${padT}px`, paddingBottom: `${padB}px`, minHeight: minH ? `${minH}px` : undefined }}
        >
          <div className="mb-12 flex flex-col items-start justify-between gap-6 border-b border-stone-200 pb-10 md:flex-row md:items-end">
            <div className="max-w-md">
              <Link href="/" aria-label={general.brandName} className="inline-flex items-center">
                <img
                  src={footer.logoUrl || SITE_ASSETS.logoUrl}
                  alt={general.brandName}
                  style={{ height: `${logoH}px` }}
                  className="w-auto object-contain"
                />
              </Link>
              <p className="mt-4 text-sm leading-7 text-stone-500">{footer.aboutDescription}</p>
            </div>
            <div className="flex flex-col items-start gap-3 md:items-end">
              <span className="text-xs font-bold text-stone-400">مشاوره و ثبت سفارش تلفنی</span>
              <a
                href={`tel:${general.phonePrimary}`}
                dir="ltr"
                className="font-mono text-2xl font-black tracking-tight text-stone-900 transition hover:opacity-75"
              >
                {general.phonePrimary}
              </a>
              <SocialIcons footer={footer} variant="circle" />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
            <div>
              <h3 className="mb-4 text-xs font-black tracking-wide text-stone-900">{footer.guideTitle}</h3>
              <ul className="space-y-2.5 text-sm text-stone-600">
                {footer.guideLinks.map((link, i) => (
                  <li key={`${link.href}-${i}`}>
                    <FooterLinkItem link={link} className="transition hover:text-[#e4097f]" />
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="mb-4 text-xs font-black tracking-wide text-stone-900">{footer.contactTitle}</h3>
              <ul className="space-y-3 text-sm text-stone-600">
                <li className="flex items-start gap-2">
                  <MapPin className="mt-1 h-4 w-4 shrink-0" style={{ color: footer.accentColor }} />
                  <span>{footer.contactAddress}</span>
                </li>
                <li className="flex items-center gap-2">
                  <Phone className="h-4 w-4 shrink-0" style={{ color: footer.accentColor }} />
                  <span dir="ltr">{general.phoneSecondary}</span>
                </li>
                {footer.supportHours && (
                  <li className="flex items-center gap-2">
                    <Clock className="h-4 w-4 shrink-0" style={{ color: footer.accentColor }} />
                    <span>{footer.supportHours}</span>
                  </li>
                )}
              </ul>
            </div>
            <div className="space-y-2 md:col-span-1">
              <h3 className="mb-4 text-xs font-black tracking-wide text-stone-900">مزایای خرید از {general.brandName}</h3>
              {SERVICE_BADGES.map((b) => (
                <div key={b.title} className="flex items-center gap-2 text-xs text-stone-600">
                  <b.icon className="h-4 w-4 shrink-0" style={{ color: footer.accentColor }} />
                  <span className="font-semibold">{b.title}</span>
                </div>
              ))}
            </div>
            <div className="flex flex-col items-start lg:items-end">
              <h3 className="mb-4 text-xs font-black tracking-wide text-stone-900">{footer.trustTitle}</h3>
              <TrustBadge footer={footer} lightCard />
            </div>
          </div>
        </div>
        <div className="border-t border-stone-200 bg-white px-4 py-4 text-center text-xs font-semibold text-stone-500">
          {brandText(footer.copyrightText)}
        </div>
      </footer>
    );
  }

  // 3. Luxury Dark with Service Strip
  if (layout === 'luxury-dark') {
    return (
      <footer className="mt-16 pb-14 lg:pb-0">
        <div
          style={{
            backgroundColor: footer.footerBackgroundColor,
            color: footer.footerTextColor,
          }}
        >
          <div className="border-b border-white/10">
            <div className="store-container grid grid-cols-2 gap-4 py-7 lg:grid-cols-4">
              {SERVICE_BADGES.map((b) => (
                <div key={b.title} className="flex items-center gap-3 rounded-2xl bg-white/[0.04] px-4 py-3">
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                    style={{ backgroundColor: `${footer.accentColor}26`, color: footer.accentColor }}
                  >
                    <b.icon className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-xs font-black" style={{ color: footer.footerHeadingColor }}>{b.title}</div>
                    <div className="text-[10px] opacity-75">{b.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div
            className="store-container grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-12"
            style={{ paddingTop: `${padT}px`, paddingBottom: `${padB}px`, minHeight: minH ? `${minH}px` : undefined }}
          >
            <div className="space-y-4 lg:col-span-4">
              <Link href="/" aria-label={general.brandName} className="inline-flex rounded-xl bg-white/95 px-3 py-2">
                <img
                  src={footer.logoUrl || SITE_ASSETS.logoUrl}
                  alt={general.brandName}
                  style={{ height: `${Math.min(64, logoH)}px` }}
                  className="w-auto object-contain"
                />
              </Link>
              <p className="text-sm leading-7 opacity-85">{footer.aboutDescription}</p>
              <div className="flex justify-start">
                <SocialIcons footer={footer} variant="dark-circle" />
              </div>
            </div>

            <div className="lg:col-span-2">
              <h3 className="mb-4 text-sm font-black" style={{ color: footer.footerHeadingColor }}>
                {footer.guideTitle}
              </h3>
              <ul className="space-y-2.5 text-sm">
                {footer.guideLinks.map((link, i) => (
                  <li key={`${link.href}-${i}`}>
                    <FooterLinkItem link={link} className="opacity-85 transition hover:opacity-100" />
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-3">
              <h3 className="mb-4 text-sm font-black" style={{ color: footer.footerHeadingColor }}>
                {footer.contactTitle}
              </h3>
              <ul className="space-y-3 text-sm">
                <li className="flex items-start gap-2">
                  <MapPin className="mt-1 h-4 w-4 shrink-0" style={{ color: footer.accentColor }} />
                  <span className="opacity-85">{footer.contactAddress}</span>
                </li>
                <li className="flex items-center gap-2">
                  <Phone className="h-4 w-4 shrink-0" style={{ color: footer.accentColor }} />
                  <span dir="ltr" className="font-mono font-bold">{general.phonePrimary}</span>
                </li>
                {footer.supportHours && (
                  <li className="flex items-center gap-2 opacity-80">
                    <Clock className="h-4 w-4 shrink-0" style={{ color: footer.accentColor }} />
                    <span>{footer.supportHours}</span>
                  </li>
                )}
              </ul>
            </div>

            <div className="flex flex-col items-start lg:col-span-3 lg:items-end">
              <h3 className="mb-4 text-sm font-black" style={{ color: footer.footerHeadingColor }}>
                {footer.trustTitle}
              </h3>
              <TrustBadge footer={footer} lightCard={false} />
            </div>
          </div>
        </div>
        <div
          style={{ backgroundColor: footer.copyrightBackgroundColor, color: footer.copyrightTextColor }}
          className="px-4 py-3.5 text-center text-xs font-bold"
        >
          {brandText(footer.copyrightText)}
        </div>
      </footer>
    );
  }

  // 4. Bento Card Modern
  if (layout === 'bento') {
    return (
      <footer className="mt-16 bg-stone-100/90 pb-14 pt-12 lg:pb-6">
        <div className="store-container space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Brand Card */}
            <div className="flex flex-col justify-between gap-5 rounded-3xl border border-stone-200/80 bg-white p-6 shadow-2xs lg:col-span-5">
              <div>
                <Link href="/" aria-label={general.brandName} className="inline-flex items-center">
                  <img
                    src={footer.logoUrl || SITE_ASSETS.logoUrl}
                    alt={general.brandName}
                    style={{ height: `${logoH}px` }}
                    className="w-auto object-contain"
                  />
                </Link>
                <p className="mt-4 text-sm leading-7 text-stone-600">{footer.aboutDescription}</p>
              </div>
              <div className="flex justify-start">
                <SocialIcons footer={footer} variant="circle" />
              </div>
            </div>

            {/* Links + Contact Card */}
            <div className="grid grid-cols-1 gap-6 rounded-3xl border border-stone-200/80 bg-white p-6 shadow-2xs sm:grid-cols-2 lg:col-span-4">
              <div>
                <h3 className="mb-3 text-sm font-black text-stone-900">{footer.guideTitle}</h3>
                <ul className="space-y-2.5 text-sm text-stone-600">
                  {footer.guideLinks.map((link, i) => (
                    <li key={`${link.href}-${i}`}>
                      <FooterLinkItem link={link} className="transition hover:text-[#e4097f]" />
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="mb-3 text-sm font-black text-stone-900">{footer.contactTitle}</h3>
                <ul className="space-y-2.5 text-xs leading-6 text-stone-600">
                  <li>{footer.contactAddress}</li>
                  <li dir="ltr" className="font-mono text-sm font-black text-stone-900">{general.phonePrimary}</li>
                  {footer.supportHours && <li className="text-stone-500">{footer.supportHours}</li>}
                </ul>
              </div>
            </div>

            {/* Trust Seal Card */}
            <div
              className="flex flex-col items-center justify-center gap-3 rounded-3xl p-6 text-center shadow-sm lg:col-span-3"
              style={{ backgroundColor: footer.footerBackgroundColor, color: footer.footerHeadingColor }}
            >
              <h3 className="text-sm font-black">{footer.trustTitle}</h3>
              <TrustBadge footer={footer} lightCard={false} />
            </div>
          </div>

          <div
            style={{ backgroundColor: footer.copyrightBackgroundColor, color: footer.copyrightTextColor }}
            className="rounded-2xl px-5 py-3.5 text-center text-xs font-bold shadow-sm"
          >
            {brandText(footer.copyrightText)}
          </div>
        </div>
      </footer>
    );
  }

  // 5. Centered Magazine / Atelier
  if (layout === 'magazine') {
    return (
      <footer className="mt-16 pb-14 lg:pb-0">
        <div
          style={{
            backgroundColor: footer.footerBackgroundColor,
            color: footer.footerTextColor,
            paddingTop: `${padT}px`,
            paddingBottom: `${padB}px`,
            minHeight: minH ? `${minH}px` : undefined,
          }}
        >
          <div className="store-container text-center">
            <Link href="/" aria-label={general.brandName} className="inline-flex rounded-2xl bg-white px-5 py-3 shadow-md">
              <img
                src={footer.logoUrl || SITE_ASSETS.logoUrl}
                alt={general.brandName}
                style={{ height: `${logoH}px` }}
                className="w-auto object-contain"
              />
            </Link>
            <p className="mx-auto mt-5 max-w-xl text-sm leading-7 opacity-85">{footer.aboutDescription}</p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm font-bold">
              {footer.guideLinks.map((link, i) => (
                <FooterLinkItem
                  key={`${link.href}-${i}`}
                  link={link}
                  className="opacity-90 transition hover:opacity-100 hover:underline underline-offset-8"
                />
              ))}
            </div>

            <div className="my-8 h-px w-full bg-white/10" />

            <div className="flex flex-col items-center justify-between gap-6 md:flex-row">
              <div className="text-center md:text-right">
                <div className="text-xs font-bold opacity-70">{footer.contactTitle}</div>
                <div className="mt-1 flex flex-wrap items-center justify-center gap-3 text-sm font-bold md:justify-start">
                  <span dir="ltr" className="font-mono">{general.phonePrimary}</span>
                  <span className="opacity-30">|</span>
                  <span className="text-xs font-normal opacity-85">{footer.supportHours}</span>
                </div>
                <p className="mt-1 text-xs opacity-70">{footer.contactAddress}</p>
              </div>
              <SocialIcons footer={footer} variant="dark-circle" />
              <div className="flex flex-col items-center gap-2 md:items-end">
                <TrustBadge footer={footer} lightCard={false} />
              </div>
            </div>
          </div>
        </div>
        <div
          style={{ backgroundColor: footer.copyrightBackgroundColor, color: footer.copyrightTextColor }}
          className="px-4 py-3.5 text-center text-xs font-bold"
        >
          {brandText(footer.copyrightText)}
        </div>
      </footer>
    );
  }

  // 1. Classic Floating Bar (Default)
  return (
    <footer className="mt-16 pb-14 lg:pb-0">
      <div className="store-container relative z-10 -mb-8">
        <div
          style={{
            backgroundColor: footer.contactBarBackgroundColor,
            color: footer.contactBarTextColor,
            borderColor: footer.contactBarBorderColor,
          }}
          className="flex flex-col items-center justify-between gap-4 rounded-2xl border px-6 py-5 shadow-md md:flex-row"
        >
          <div className="flex flex-wrap items-center justify-center gap-4 text-sm font-semibold">
            <a href={`tel:${general.phonePrimary}`} dir="ltr" className="flex items-center gap-1.5 transition hover:opacity-70">
              <Phone className="h-4 w-4" style={{ color: footer.accentColor }} />
              {general.phonePrimary}
            </a>
            <span style={{ color: footer.contactBarBorderColor }}>|</span>
            <a href={`tel:${general.phoneSecondary}`} dir="ltr" className="flex items-center gap-1.5 transition hover:opacity-70">
              <Phone className="h-4 w-4" style={{ color: footer.accentColor }} />
              {general.phoneSecondary}
            </a>
          </div>

          <Link href="/" aria-label={general.brandName} className="flex items-center">
            <img
              src={footer.logoUrl || SITE_ASSETS.logoUrl}
              alt={general.brandName}
              style={{ height: `${logoH}px` }}
              className="w-auto object-contain"
            />
          </Link>

          <SocialIcons footer={footer} variant="plain" />
        </div>
      </div>

      <div
        style={{
          backgroundColor: footer.footerBackgroundColor,
          color: footer.footerTextColor,
          paddingTop: `${padT}px`,
          paddingBottom: `${padB}px`,
          minHeight: minH ? `${minH}px` : undefined,
        }}
      >
        <div className="store-container grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <h3 className="mb-3 text-base font-bold" style={{ color: footer.footerHeadingColor }}>
              {brandText(footer.aboutTitle)}
            </h3>
            <p className="text-sm leading-7">{footer.aboutDescription}</p>
          </div>
          <div>
            <h3 className="mb-3 text-base font-bold" style={{ color: footer.footerHeadingColor }}>
              {footer.guideTitle}
            </h3>
            <ul className="space-y-2 text-sm">
              {footer.guideLinks.map((link, index) => (
                <li key={`${link.href}-${index}`}>
                  <FooterLinkItem link={link} />
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="mb-3 text-base font-bold" style={{ color: footer.footerHeadingColor }}>
              {footer.contactTitle}
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li className="flex items-start gap-2">
                <MapPin className="mt-1 h-4 w-4 shrink-0" style={{ color: footer.accentColor }} />
                <span>{footer.contactAddress}</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 shrink-0" style={{ color: footer.accentColor }} />
                <span dir="ltr">{general.phonePrimary}</span>
              </li>
              {footer.supportHours && <li>{footer.supportHours}</li>}
            </ul>
          </div>
          <div>
            <h3 className="mb-3 text-base font-bold" style={{ color: footer.footerHeadingColor }}>
              {footer.trustTitle}
            </h3>
            <TrustBadge footer={footer} lightCard={false} />
          </div>
        </div>
      </div>

      <div
        style={{
          backgroundColor: footer.copyrightBackgroundColor,
          color: footer.copyrightTextColor,
        }}
        className="px-4 py-3 text-center text-xs font-semibold"
      >
        {brandText(footer.copyrightText)}
      </div>
    </footer>
  );
}
