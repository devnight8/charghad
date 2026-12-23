'use client';

import Link from 'next/link';
import {
  ArrowUp,
  ChevronLeft,
  Clock,
  Headphones,
  MapPin,
  Phone,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Truck,
} from 'lucide-react';
import { SITE_ASSETS } from '@/lib/catalog';
import {
  DEFAULT_FOOTER_SERVICES,
  type FooterLayoutStyle,
  type LiveFooterLink,
  type LiveFooterSettings,
  type LiveGeneralSettings,
} from '@/context/SiteConfigContext';
import { FooterSocialIcon } from '@/components/shared/FooterSocialIcon';

const SERVICE_ICONS = [Truck, Headphones, ShieldCheck, RefreshCw, Sparkles];

function resolveLayout(raw?: FooterLayoutStyle): 'digikala' | 'digistyle' | 'khanoumi' | 'banimo' | 'dark-luxury' {
  if (raw === 'digistyle' || raw === 'editorial') return 'digistyle';
  if (raw === 'khanoumi' || raw === 'bento') return 'khanoumi';
  if (raw === 'banimo' || raw === 'classic') return 'banimo';
  if (raw === 'dark-luxury' || raw === 'luxury-dark' || raw === 'magazine') return 'dark-luxury';
  return 'digikala';
}

function FooterLinkEl({
  link,
  preview,
  className = 'transition hover:opacity-75',
}: {
  link: LiveFooterLink;
  preview?: boolean;
  className?: string;
}) {
  if (preview) return <span className={className}>{link.label}</span>;
  if (link.href.startsWith('/')) return <Link href={link.href} className={className}>{link.label}</Link>;
  return <a href={link.href} target="_blank" rel="noreferrer" className={className}>{link.label}</a>;
}

function TrustSealCard({
  footer,
  preview,
  size = 'md',
}: {
  footer: LiveFooterSettings;
  preview?: boolean;
  size?: 'sm' | 'md';
}) {
  const html = (footer.trustHtml || '').trim();
  const img = (footer.trustImageUrl || '').trim();
  const href = (footer.trustLinkUrl || '#').trim();
  const boxCls = size === 'sm' ? 'h-24 w-24 p-2' : 'h-28 w-28 p-2.5';

  if (html) {
    if (preview) {
      return (
        <div className={`inline-flex ${boxCls} items-center justify-center rounded-2xl border border-stone-200 bg-white text-center text-[10px] font-bold text-stone-600 shadow-sm`}>
          کد HTML نماد اعتماد
        </div>
      );
    }
    return (
      <div
        className="inline-flex min-h-28 min-w-28 max-w-full flex-wrap items-center justify-center gap-2 rounded-2xl border border-stone-200/80 bg-white p-2.5 text-center text-xs shadow-md"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }

  if (img) {
    const inner = (
      <img
        src={img}
        alt={footer.trustLabel || footer.trustTitle}
        className="max-h-full max-w-full object-contain"
      />
    );
    if (preview) {
      return (
        <div className={`inline-flex ${boxCls} items-center justify-center rounded-2xl border border-stone-200 bg-white shadow-sm`}>
          {inner}
        </div>
      );
    }
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={`inline-flex ${boxCls} items-center justify-center rounded-2xl border border-stone-200 bg-white shadow-md transition hover:scale-[1.03] hover:shadow-lg`}
      >
        {inner}
      </a>
    );
  }

  return (
    <div className={`inline-flex ${boxCls} flex-col items-center justify-center rounded-2xl border border-stone-200 bg-white text-center text-[10px] text-stone-600 shadow-sm`}>
      <ShieldCheck className="mb-1 h-7 w-7" style={{ color: footer.accentColor }} />
      <span className="font-bold leading-4 text-stone-800">{footer.trustLabel || 'نماد اعتماد'}</span>
    </div>
  );
}

function SocialRow({
  footer,
  preview,
  style = 'circle',
}: {
  footer: LiveFooterSettings;
  preview?: boolean;
  style?: 'circle' | 'dark-circle' | 'plain' | 'soft';
}) {
  const active = footer.socialLinks.filter((s) => s.isActive && s.url.trim());
  const cls =
    style === 'dark-circle'
      ? 'flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition hover:bg-white/20'
      : style === 'soft'
        ? 'flex h-10 w-10 items-center justify-center rounded-2xl border border-pink-100 bg-white shadow-2xs transition hover:-translate-y-0.5 hover:shadow-sm'
        : style === 'circle'
          ? 'flex h-9 w-9 items-center justify-center rounded-full border border-stone-200 bg-white transition hover:border-stone-400'
          : 'flex h-9 w-9 items-center justify-center rounded-full transition hover:bg-black/5';

  return (
    <div className="flex flex-wrap items-center gap-2">
      {active.map((social) =>
        preview ? (
          <span
            key={social.id}
            title={social.name}
            style={style === 'dark-circle' ? undefined : { color: social.color }}
            className={cls}
          >
            <FooterSocialIcon icon={social.icon} className="h-[17px] w-[17px]" />
          </span>
        ) : (
          <a
            key={social.id}
            href={social.url}
            target="_blank"
            rel="noopener noreferrer"
            title={social.name}
            aria-label={social.name}
            style={style === 'dark-circle' ? undefined : { color: social.color }}
            className={cls}
          >
            <FooterSocialIcon icon={social.icon} className="h-[17px] w-[17px]" />
          </a>
        ),
      )}
    </div>
  );
}

function BackToTopBtn({ preview, dark = false }: { preview?: boolean; dark?: boolean }) {
  const cls = dark
    ? 'inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/20 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-white/10'
    : 'inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-bold text-stone-600 transition hover:border-stone-400 hover:text-stone-900';
  return (
    <button
      type="button"
      onClick={() => {
        if (!preview && typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
      }}
      className={cls}
    >
      <span>بازگشت به بالا</span>
      <ArrowUp className="h-3.5 w-3.5" />
    </button>
  );
}

function NewsletterBox({ footer, dark = false }: { footer: LiveFooterSettings; dark?: boolean }) {
  const title = footer.newsletterTitle || 'از جدیدترین کالکشن‌ها و تخفیف‌ها باخبر شوید';
  const placeholder = footer.newsletterPlaceholder || 'شماره موبایل یا ایمیل شما';
  return (
    <div className="space-y-2.5">
      <p className={`text-xs font-bold leading-6 ${dark ? 'text-stone-200' : 'text-stone-700'}`}>{title}</p>
      <div className="flex gap-2">
        <input
          type="text"
          readOnly
          placeholder={placeholder}
          className={`min-w-0 flex-1 rounded-xl px-3 py-2.5 text-xs outline-none ${
            dark
              ? 'border border-white/15 bg-white/10 text-white placeholder:text-stone-400'
              : 'border border-stone-200 bg-stone-100 text-stone-800 placeholder:text-stone-400'
          }`}
        />
        <button
          type="button"
          style={{ backgroundColor: footer.accentColor }}
          className="shrink-0 cursor-pointer rounded-xl px-4 py-2.5 text-xs font-bold text-white transition hover:brightness-110"
        >
          ثبت
        </button>
      </div>
    </div>
  );
}

export function FooterView({
  general,
  footer,
  preview = false,
}: {
  general: Pick<LiveGeneralSettings, 'brandName' | 'phonePrimary' | 'phoneSecondary'>;
  footer: LiveFooterSettings;
  preview?: boolean;
}) {
  const layout = resolveLayout(footer.footerLayout);
  const brandText = (t: string) => t.split('{brandName}').join(general.brandName);
  const logoH = Math.min(96, Math.max(24, Number(footer.logoHeight) || 44));
  const padT = Math.min(180, Math.max(20, Number(footer.footerPaddingTop) || 48));
  const padB = Math.min(180, Math.max(20, Number(footer.footerPaddingBottom) || 36));
  const minH = Number(footer.footerMinHeight) > 0 ? Math.min(550, Number(footer.footerMinHeight)) : undefined;
  const showBack = footer.showBackToTop !== false;
  const showServices = footer.showServiceBar !== false;
  const showNews = footer.showNewsletter !== false;
  const services =
    Array.isArray(footer.serviceItems) && footer.serviceItems.length > 0
      ? footer.serviceItems
      : DEFAULT_FOOTER_SERVICES;

  const containerCls = preview ? 'mx-auto w-full px-5' : 'store-container';
  const wrapCls = preview ? 'w-full overflow-hidden rounded-xl border border-stone-200' : 'mt-16 pb-14 lg:pb-0';

  // 1. Digikala Style (Comprehensive Iranian Marketplace)
  if (layout === 'digikala') {
    return (
      <footer className={`${wrapCls} border-t border-stone-200 bg-white text-stone-700`} dir="rtl">
        <div
          className={containerCls}
          style={{
            paddingTop: `${preview ? Math.round(padT * 0.65) : padT}px`,
            paddingBottom: `${preview ? Math.round(padB * 0.65) : padB}px`,
            minHeight: minH ? `${preview ? Math.round(minH * 0.65) : minH}px` : undefined,
          }}
        >
          {/* Logo & Back to top */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <img
              src={footer.logoUrl || SITE_ASSETS.logoUrl}
              alt={general.brandName}
              style={{ height: `${preview ? Math.round(logoH * 0.85) : logoH}px` }}
              className="w-auto object-contain"
            />
            {showBack && <BackToTopBtn preview={preview} />}
          </div>

          {/* Support line */}
          <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-stone-600">
            <span className="font-bold">تلفن پشتیبانی: <bdi dir="ltr" className="font-mono text-stone-900">{general.phonePrimary}</bdi></span>
            <span className="text-stone-300">|</span>
            <span><bdi dir="ltr" className="font-mono">{general.phoneSecondary}</bdi></span>
            {footer.supportHours && (
              <>
                <span className="text-stone-300">|</span>
                <span>{footer.supportHours}</span>
              </>
            )}
          </div>

          {/* 5 Service Pillars */}
          {showServices && (
            <div className="mt-8 grid grid-cols-2 gap-4 border-y border-stone-100 py-7 sm:grid-cols-3 lg:grid-cols-5">
              {services.slice(0, 5).map((item, idx) => {
                const Icon = SERVICE_ICONS[idx % SERVICE_ICONS.length];
                return (
                  <div key={`${item.title}-${idx}`} className="flex flex-col items-center gap-2 text-center">
                    <div
                      className="flex h-11 w-11 items-center justify-center rounded-2xl bg-stone-50"
                      style={{ color: footer.accentColor }}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="text-xs font-extrabold text-stone-800">{item.title}</span>
                    {item.subtitle && <span className="text-[10px] text-stone-500">{item.subtitle}</span>}
                  </div>
                );
              })}
            </div>
          )}

          {/* Columns + Newsletter */}
          <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
            <div>
              <h3 className="mb-3.5 text-sm font-black text-stone-900">{footer.guideTitle}</h3>
              <ul className="space-y-2.5 text-xs text-stone-600">
                {footer.guideLinks.map((link, i) => (
                  <li key={`${link.href}-${i}`}>
                    <FooterLinkEl link={link} preview={preview} className="transition hover:text-[#e4097f]" />
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="mb-3.5 text-sm font-black text-stone-900">{footer.contactTitle}</h3>
              <ul className="space-y-2.5 text-xs leading-6 text-stone-600">
                <li className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0" style={{ color: footer.accentColor }} />
                  <span>{footer.contactAddress}</span>
                </li>
                <li className="flex items-center gap-2">
                  <Phone className="h-4 w-4 shrink-0" style={{ color: footer.accentColor }} />
                  <span dir="ltr" className="font-mono font-bold text-stone-800">{general.phonePrimary}</span>
                </li>
              </ul>
            </div>
            <div className="space-y-4 lg:col-span-2">
              <div>
                <h3 className="mb-3 text-sm font-black text-stone-900">همراه ما باشید!</h3>
                <SocialRow footer={footer} preview={preview} style="circle" />
              </div>
              {showNews && <NewsletterBox footer={footer} />}
            </div>
          </div>

          {/* About + Trust Seal */}
          <div className="mt-8 flex flex-col items-start justify-between gap-6 border-t border-stone-100 pt-7 md:flex-row md:items-center">
            <div className="max-w-2xl">
              <h3 className="text-sm font-black text-stone-900">{brandText(footer.aboutTitle)}</h3>
              <p className="mt-2 text-xs leading-7 text-stone-500">{footer.aboutDescription}</p>
            </div>
            <div className="shrink-0">
              <TrustSealCard footer={footer} preview={preview} size={preview ? 'sm' : 'md'} />
            </div>
          </div>
        </div>

        <div className="border-t border-stone-100 bg-stone-50 px-4 py-3.5 text-center text-[11px] font-semibold text-stone-500">
          {brandText(footer.copyrightText)}
        </div>
      </footer>
    );
  }

  // 2. Digistyle Style (Light Fashion Editorial)
  if (layout === 'digistyle') {
    return (
      <footer className={`${wrapCls} border-t-2 border-stone-900 bg-white text-stone-700`} dir="rtl">
        <div
          className={containerCls}
          style={{
            paddingTop: `${preview ? Math.round(padT * 0.65) : padT}px`,
            paddingBottom: `${preview ? Math.round(padB * 0.65) : padB}px`,
            minHeight: minH ? `${preview ? Math.round(minH * 0.65) : minH}px` : undefined,
          }}
        >
          <div className="flex items-center gap-5">
            <img
              src={footer.logoUrl || SITE_ASSETS.logoUrl}
              alt={general.brandName}
              style={{ height: `${preview ? Math.round(logoH * 0.85) : logoH}px` }}
              className="w-auto object-contain"
            />
            <div className="h-px flex-1 bg-stone-200" />
            <SocialRow footer={footer} preview={preview} style="plain" />
          </div>

          <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
            <div>
              <h3 className="mb-3 text-xs font-black text-stone-900">{footer.guideTitle}</h3>
              <ul className="space-y-2 text-xs text-stone-600">
                {footer.guideLinks.map((link, i) => (
                  <li key={`${link.href}-${i}`}>
                    <FooterLinkEl link={link} preview={preview} className="transition hover:text-stone-950" />
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="mb-3 text-xs font-black text-stone-900">{footer.contactTitle}</h3>
              <p className="text-xs leading-6 text-stone-600">{footer.contactAddress}</p>
              <p className="mt-2 font-mono text-sm font-black text-stone-900" dir="ltr">{general.phonePrimary}</p>
              {footer.supportHours && <p className="mt-1 text-[11px] text-stone-500">{footer.supportHours}</p>}
            </div>
            <div>
              {showNews ? (
                <NewsletterBox footer={footer} />
              ) : (
                <>
                  <h3 className="mb-3 text-xs font-black text-stone-900">{brandText(footer.aboutTitle)}</h3>
                  <p className="text-xs leading-6 text-stone-500">{footer.aboutDescription}</p>
                </>
              )}
            </div>
            <div className="flex flex-col items-start lg:items-end">
              <h3 className="mb-3 text-xs font-black text-stone-900">{footer.trustTitle}</h3>
              <TrustSealCard footer={footer} preview={preview} size={preview ? 'sm' : 'md'} />
            </div>
          </div>

          {showServices && (
            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-stone-200 pt-5 text-[11px] font-bold text-stone-600">
              {services.slice(0, 4).map((item, idx) => {
                const Icon = SERVICE_ICONS[idx % SERVICE_ICONS.length];
                return (
                  <span key={`${item.title}-${idx}`} className="inline-flex items-center gap-2">
                    <Icon className="h-4 w-4" style={{ color: footer.accentColor }} />
                    {item.title}
                  </span>
                );
              })}
              {showBack && <BackToTopBtn preview={preview} />}
            </div>
          )}
        </div>
        <div className="border-t border-stone-200 px-4 py-3.5 text-center text-[11px] text-stone-500">
          {brandText(footer.copyrightText)}
        </div>
      </footer>
    );
  }

  // 3. Khanoumi Style (Soft Feminine Modern Store)
  if (layout === 'khanoumi') {
    return (
      <footer className={`${wrapCls} bg-[#FDF6FA] text-stone-700`} dir="rtl">
        <div
          className="h-1 w-full"
          style={{ background: `linear-gradient(to left, ${footer.accentColor}, #f472b6, ${footer.accentColor})` }}
        />
        <div
          className={containerCls}
          style={{
            paddingTop: `${preview ? Math.round(padT * 0.65) : padT}px`,
            paddingBottom: `${preview ? Math.round(padB * 0.65) : padB}px`,
            minHeight: minH ? `${preview ? Math.round(minH * 0.65) : minH}px` : undefined,
          }}
        >
          {showServices && (
            <div className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
              {services.slice(0, 4).map((item, idx) => {
                const Icon = SERVICE_ICONS[idx % SERVICE_ICONS.length];
                return (
                  <div
                    key={`${item.title}-${idx}`}
                    className="flex items-center gap-3 rounded-2xl border border-pink-100 bg-white p-3.5 shadow-2xs"
                  >
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-pink-50"
                      style={{ color: footer.accentColor }}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-black text-stone-900">{item.title}</div>
                      {item.subtitle && <div className="truncate text-[10px] text-stone-500">{item.subtitle}</div>}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-4">
              <img
                src={footer.logoUrl || SITE_ASSETS.logoUrl}
                alt={general.brandName}
                style={{ height: `${preview ? Math.round(logoH * 0.85) : logoH}px` }}
                className="w-auto object-contain"
              />
              <p className="text-xs leading-7 text-stone-600">{footer.aboutDescription}</p>
              <SocialRow footer={footer} preview={preview} style="soft" />
            </div>

            <div className="lg:col-span-2">
              <h3 className="mb-3 text-sm font-black text-stone-900">{footer.guideTitle}</h3>
              <ul className="space-y-2 text-xs text-stone-600">
                {footer.guideLinks.map((link, i) => (
                  <li key={`${link.href}-${i}`}>
                    <FooterLinkEl link={link} preview={preview} className="inline-flex items-center gap-1 transition hover:text-[#e4097f]" />
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-3">
              <div className="rounded-2xl border border-pink-100 bg-white p-4">
                <h3 className="text-xs font-black text-stone-900">{footer.contactTitle}</h3>
                <p className="mt-2 font-mono text-base font-black" style={{ color: footer.accentColor }} dir="ltr">
                  {general.phonePrimary}
                </p>
                <p className="mt-1.5 text-[11px] leading-5 text-stone-500">{footer.contactAddress}</p>
                {footer.supportHours && (
                  <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-pink-50 px-2.5 py-1 text-[10px] font-bold text-stone-700">
                    <Clock className="h-3 w-3" style={{ color: footer.accentColor }} />
                    {footer.supportHours}
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-col items-start lg:col-span-3 lg:items-end">
              <h3 className="mb-3 text-xs font-black text-stone-900">{footer.trustTitle}</h3>
              <TrustSealCard footer={footer} preview={preview} size={preview ? 'sm' : 'md'} />
            </div>
          </div>
        </div>

        <div
          style={{ backgroundColor: footer.copyrightBackgroundColor, color: footer.copyrightTextColor }}
          className="px-4 py-3 text-center text-[11px] font-bold"
        >
          {brandText(footer.copyrightText)}
        </div>
      </footer>
    );
  }

  // 4. Banimo Style (Clean Dark Store + Top Phone CTA Bar)
  if (layout === 'banimo') {
    return (
      <footer className={wrapCls} dir="rtl">
        <div
          style={{
            backgroundColor: footer.contactBarBackgroundColor,
            color: footer.contactBarTextColor,
            borderColor: footer.contactBarBorderColor,
          }}
          className="border-t border-b"
        >
          <div className={`${containerCls} flex flex-wrap items-center justify-between gap-4 py-4`}>
            <div className="flex items-center gap-3">
              <div
                className="flex h-10 w-10 items-center justify-center rounded-full"
                style={{ backgroundColor: `${footer.accentColor}1A`, color: footer.accentColor }}
              >
                <Headphones className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs font-black">نیاز به مشاوره انتخاب سایز یا مدل دارید؟</div>
                <div className="text-[11px] opacity-70">{footer.supportHours || 'پاسخگویی سریع همه روزه'}</div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span dir="ltr" className="font-mono text-base font-black">{general.phonePrimary}</span>
              {showBack && <BackToTopBtn preview={preview} />}
            </div>
          </div>
        </div>

        <div
          style={{
            backgroundColor: footer.footerBackgroundColor,
            color: footer.footerTextColor,
            paddingTop: `${preview ? Math.round(padT * 0.65) : padT}px`,
            paddingBottom: `${preview ? Math.round(padB * 0.65) : padB}px`,
            minHeight: minH ? `${preview ? Math.round(minH * 0.65) : minH}px` : undefined,
          }}
        >
          <div className={`${containerCls} grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4`}>
            <div className="space-y-4">
              <div className="inline-flex rounded-xl bg-white px-3 py-2">
                <img
                  src={footer.logoUrl || SITE_ASSETS.logoUrl}
                  alt={general.brandName}
                  style={{ height: `${Math.min(54, preview ? Math.round(logoH * 0.8) : logoH)}px` }}
                  className="w-auto object-contain"
                />
              </div>
              <p className="text-xs leading-7 opacity-85">{footer.aboutDescription}</p>
              <SocialRow footer={footer} preview={preview} style="dark-circle" />
            </div>

            <div>
              <h3 className="mb-3.5 text-sm font-black" style={{ color: footer.footerHeadingColor }}>
                {footer.guideTitle}
              </h3>
              <ul className="space-y-2.5 text-xs">
                {footer.guideLinks.map((link, i) => (
                  <li key={`${link.href}-${i}`}>
                    <FooterLinkEl
                      link={link}
                      preview={preview}
                      className="inline-flex items-center gap-1 opacity-85 transition hover:opacity-100"
                    />
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="mb-3.5 text-sm font-black" style={{ color: footer.footerHeadingColor }}>
                {footer.contactTitle}
              </h3>
              <ul className="space-y-3 text-xs opacity-90">
                <li className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0" style={{ color: footer.accentColor }} />
                  <span>{footer.contactAddress}</span>
                </li>
                <li className="flex items-center gap-2">
                  <Phone className="h-4 w-4 shrink-0" style={{ color: footer.accentColor }} />
                  <span dir="ltr" className="font-mono font-bold">{general.phoneSecondary}</span>
                </li>
              </ul>
              {showNews && <div className="mt-4"><NewsletterBox footer={footer} dark /></div>}
            </div>

            <div className="flex flex-col items-start lg:items-end">
              <h3 className="mb-3.5 text-sm font-black" style={{ color: footer.footerHeadingColor }}>
                {footer.trustTitle}
              </h3>
              <TrustSealCard footer={footer} preview={preview} size={preview ? 'sm' : 'md'} />
            </div>
          </div>
        </div>

        <div
          style={{ backgroundColor: footer.copyrightBackgroundColor, color: footer.copyrightTextColor }}
          className="px-4 py-3 text-center text-[11px] font-bold"
        >
          {brandText(footer.copyrightText)}
        </div>
      </footer>
    );
  }

  // 5. Dark Luxury Atelier (Refined Obsidian + Subtle Gold/Accent Line)
  return (
    <footer className={wrapCls} dir="rtl">
      <div
        style={{
          backgroundColor: footer.footerBackgroundColor,
          color: footer.footerTextColor,
          borderTopColor: footer.accentColor,
        }}
        className="border-t-2"
      >
        <div
          className={containerCls}
          style={{
            paddingTop: `${preview ? Math.round(padT * 0.65) : padT}px`,
            paddingBottom: `${preview ? Math.round(padB * 0.65) : padB}px`,
            minHeight: minH ? `${preview ? Math.round(minH * 0.65) : minH}px` : undefined,
          }}
        >
          <div className="flex flex-col items-center gap-4 text-center">
            <div className="inline-flex rounded-2xl bg-white px-5 py-2.5 shadow-lg shadow-black/20">
              <img
                src={footer.logoUrl || SITE_ASSETS.logoUrl}
                alt={general.brandName}
                style={{ height: `${preview ? Math.round(logoH * 0.85) : logoH}px` }}
                className="w-auto object-contain"
              />
            </div>
            <p className="max-w-lg text-xs leading-7 opacity-85">{footer.aboutDescription}</p>
            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-bold">
              {footer.guideLinks.map((link, i) => (
                <FooterLinkEl
                  key={`${link.href}-${i}`}
                  link={link}
                  preview={preview}
                  className="inline-flex items-center gap-1 opacity-90 transition hover:opacity-100"
                />
              ))}
            </div>
          </div>

          {showServices && (
            <div className="my-7 grid grid-cols-2 gap-3 border-y border-white/10 py-5 lg:grid-cols-4">
              {services.slice(0, 4).map((item, idx) => {
                const Icon = SERVICE_ICONS[idx % SERVICE_ICONS.length];
                return (
                  <div key={`${item.title}-${idx}`} className="flex items-center justify-center gap-2.5 text-center">
                    <Icon className="h-4 w-4 shrink-0" style={{ color: footer.accentColor }} />
                    <span className="text-xs font-bold" style={{ color: footer.footerHeadingColor }}>{item.title}</span>
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex flex-col items-center justify-between gap-6 md:flex-row">
            <div className="text-center md:text-right">
              <div className="text-xs font-black" style={{ color: footer.footerHeadingColor }}>{footer.contactTitle}</div>
              <div className="mt-1 flex flex-wrap items-center justify-center gap-2 text-xs md:justify-start">
                <span dir="ltr" className="font-mono font-bold">{general.phonePrimary}</span>
                <span className="opacity-30">|</span>
                <span className="opacity-80">{footer.contactAddress}</span>
              </div>
              <div className="mt-3 flex justify-center md:justify-start">
                <SocialRow footer={footer} preview={preview} style="dark-circle" />
              </div>
            </div>
            <div className="flex flex-col items-center gap-3 md:items-end">
              <TrustSealCard footer={footer} preview={preview} size={preview ? 'sm' : 'md'} />
              {showBack && <BackToTopBtn preview={preview} dark />}
            </div>
          </div>
        </div>
      </div>

      <div
        style={{ backgroundColor: footer.copyrightBackgroundColor, color: footer.copyrightTextColor }}
        className="flex flex-wrap items-center justify-center gap-2 px-4 py-3 text-center text-[11px] font-bold"
      >
        <span>{brandText(footer.copyrightText)}</span>
        <ChevronLeft className="h-3 w-3 opacity-50" />
      </div>
    </footer>
  );
}
