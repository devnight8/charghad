'use client';

import Link from 'next/link';
import { ArrowUp, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { SITE_ASSETS } from '@/lib/catalog';
import {
  DEFAULT_FOOTER_SERVICES,
  type FooterLayoutStyle,
  type LiveFooterLink,
  type LiveFooterSettings,
  type LiveGeneralSettings,
} from '@/context/SiteConfigContext';
import { FooterSocialIcon } from '@/components/shared/FooterSocialIcon';

type MinimalLayout = 'atelier' | 'obsidian' | 'split' | 'floating' | 'centered';

function resolveLayout(raw?: FooterLayoutStyle | string): MinimalLayout {
  if (raw === 'obsidian' || raw === 'dark-luxury' || raw === 'luxury-dark' || raw === 'banimo') return 'obsidian';
  if (raw === 'split' || raw === 'digistyle' || raw === 'editorial') return 'split';
  if (raw === 'floating' || raw === 'bento' || raw === 'khanoumi' || raw === 'classic') return 'floating';
  if (raw === 'centered' || raw === 'magazine') return 'centered';
  return 'atelier';
}

function FLink({ link, preview, className }: { link: LiveFooterLink; preview?: boolean; className?: string }) {
  if (preview) return <span className={className}>{link.label}</span>;
  if (link.href.startsWith('/')) return <Link href={link.href} className={className}>{link.label}</Link>;
  return <a href={link.href} target="_blank" rel="noreferrer" className={className}>{link.label}</a>;
}

function TrustSeal({ footer, preview, dark = false }: { footer: LiveFooterSettings; preview?: boolean; dark?: boolean }) {
  const html = (footer.trustHtml || '').trim();
  const img = (footer.trustImageUrl || '').trim();
  const href = (footer.trustLinkUrl || '#').trim();
  const sizeCls = preview ? 'h-20 w-20 p-2' : 'h-26 w-26 p-2.5';

  if (html) {
    if (preview) {
      return (
        <div className={`inline-flex ${sizeCls} items-center justify-center rounded-2xl border border-stone-200 bg-white text-center text-[10px] font-bold text-stone-600`}>
          کد اینماد
        </div>
      );
    }
    return (
      <div
        className="inline-flex min-h-24 min-w-24 max-w-full items-center justify-center rounded-2xl border border-stone-200/80 bg-white p-2.5 shadow-sm"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }

  if (img) {
    const inner = (
      <img src={img} alt={footer.trustLabel || footer.trustTitle} className="max-h-full max-w-full object-contain" />
    );
    if (preview) {
      return <div className={`inline-flex ${sizeCls} items-center justify-center rounded-2xl border border-stone-200 bg-white`}>{inner}</div>;
    }
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={`inline-flex ${sizeCls} items-center justify-center rounded-2xl border border-stone-200/90 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md`}
      >
        {inner}
      </a>
    );
  }

  return (
    <div
      className={`inline-flex ${sizeCls} flex-col items-center justify-center rounded-2xl border text-center text-[10px] ${
        dark ? 'border-white/15 bg-white/5 text-stone-200' : 'border-stone-200 bg-stone-50 text-stone-600'
      }`}
    >
      <ShieldCheck className="mb-1 h-6 w-6" style={{ color: footer.accentColor || '#e4097f' }} />
      <span className="font-bold leading-4">{footer.trustLabel || 'نماد اعتماد'}</span>
    </div>
  );
}

function SocialRow({
  footer,
  preview,
  dark = false,
}: {
  footer: LiveFooterSettings;
  preview?: boolean;
  dark?: boolean;
}) {
  const active = footer.socialLinks.filter((s) => s.isActive && s.url.trim());
  const cls = dark
    ? 'flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-stone-300 transition hover:border-white/40 hover:text-white'
    : 'flex h-9 w-9 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-600 transition hover:border-[#e4097f] hover:text-[#e4097f]';

  return (
    <div className="flex flex-wrap items-center gap-2">
      {active.map((social) =>
        preview ? (
          <span key={social.id} title={social.name} className={cls}>
            <FooterSocialIcon icon={social.icon} className="h-4 w-4" />
          </span>
        ) : (
          <a
            key={social.id}
            href={social.url}
            target="_blank"
            rel="noopener noreferrer"
            title={social.name}
            aria-label={social.name}
            className={cls}
          >
            <FooterSocialIcon icon={social.icon} className="h-4 w-4" />
          </a>
        ),
      )}
    </div>
  );
}

function TopBtn({ preview, dark = false }: { preview?: boolean; dark?: boolean }) {
  return (
    <button
      type="button"
      onClick={() => {
        if (!preview && typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
      }}
      aria-label="بازگشت به بالا"
      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[11px] font-bold transition ${
        dark
          ? 'border-white/15 text-stone-300 hover:border-white/40 hover:text-white'
          : 'border-stone-200 bg-white text-stone-600 hover:border-stone-400 hover:text-stone-900'
      }`}
    >
      <span>بالا</span>
      <ArrowUp className="h-3.5 w-3.5" />
    </button>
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
  const accent = footer.accentColor || '#e4097f';
  const brandText = (t: string) => t.split('{brandName}').join(general.brandName);
  const logoH = Math.min(84, Math.max(24, Number(footer.logoHeight) || 40));
  const padT = Math.min(160, Math.max(24, Number(footer.footerPaddingTop) || 56));
  const padB = Math.min(160, Math.max(20, Number(footer.footerPaddingBottom) || 40));
  const minH = Number(footer.footerMinHeight) > 0 ? Math.min(500, Number(footer.footerMinHeight)) : undefined;
  const scale = preview ? 0.6 : 1;
  const showBack = footer.showBackToTop !== false;
  const showServices = footer.showServiceBar === true;
  const services =
    Array.isArray(footer.serviceItems) && footer.serviceItems.length > 0
      ? footer.serviceItems.slice(0, 4)
      : DEFAULT_FOOTER_SERVICES.slice(0, 4);

  const innerPadStyle = {
    paddingTop: `${Math.round(padT * scale)}px`,
    paddingBottom: `${Math.round(padB * scale)}px`,
    minHeight: minH ? `${Math.round(minH * scale)}px` : undefined,
  };
  const wrapCls = preview ? 'w-full overflow-hidden rounded-2xl border border-stone-200/80' : 'mt-20 pb-14 lg:pb-0';
  const containerCls = preview ? 'mx-auto w-full px-6' : 'store-container';

  // Optional understated hairline service row
  const serviceRow = (dark: boolean) =>
    showServices ? (
      <div
        className={`mb-8 flex flex-wrap items-center justify-between gap-4 border-b pb-6 text-xs font-semibold ${
          dark ? 'border-white/10 text-stone-300' : 'border-stone-200/80 text-stone-600'
        }`}
      >
        {services.map((s, i) => (
          <span key={`${s.title}-${i}`} className="inline-flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: accent }} />
            <span>{s.title}</span>
          </span>
        ))}
      </div>
    ) : null;

  // 1. ATELIER — Calm Warm Alabaster Editorial (Signature Charghad Minimal)
  if (layout === 'atelier') {
    return (
      <footer className={`${wrapCls} border-t border-stone-200/90 bg-[#FAFAF9] text-stone-600`} dir="rtl">
        <div className={containerCls} style={innerPadStyle}>
          {serviceRow(false)}
          <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-5">
              <img
                src={footer.logoUrl || SITE_ASSETS.logoUrl}
                alt={general.brandName}
                style={{ height: `${Math.round(logoH * (preview ? 0.85 : 1))}px` }}
                className="w-auto object-contain"
              />
              <p className="max-w-sm text-[13px] leading-7 text-stone-500">{footer.aboutDescription}</p>
            </div>
            <div className="lg:col-span-2">
              <h3 className="mb-3.5 text-xs font-black text-stone-900">{footer.guideTitle}</h3>
              <ul className="space-y-2.5 text-[13px]">
                {footer.guideLinks.map((link, i) => (
                  <li key={`${link.href}-${i}`}>
                    <FLink link={link} preview={preview} className="text-stone-500 transition hover:text-stone-900" />
                  </li>
                ))}
              </ul>
            </div>
            <div className="space-y-2.5 lg:col-span-3">
              <h3 className="mb-3.5 text-xs font-black text-stone-900">{footer.contactTitle}</h3>
              <p className="font-mono text-sm font-black text-stone-900" dir="ltr">{general.phonePrimary}</p>
              <p className="text-[12px] leading-6 text-stone-500">{footer.contactAddress}</p>
              {footer.supportHours && <p className="text-[11px] text-stone-400">{footer.supportHours}</p>}
            </div>
            <div className="flex items-start lg:col-span-2 lg:justify-end">
              <TrustSeal footer={footer} preview={preview} />
            </div>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-stone-200/80 pt-6">
            <SocialRow footer={footer} preview={preview} />
            <p className="text-[11px] text-stone-400">{brandText(footer.copyrightText)}</p>
            {showBack && <TopBtn preview={preview} />}
          </div>
        </div>
      </footer>
    );
  }

  // 2. OBSIDIAN — Refined Dark Charcoal Luxury
  if (layout === 'obsidian') {
    return (
      <footer
        className={`${wrapCls} text-stone-300`}
        style={{ backgroundColor: footer.footerBackgroundColor || '#1C1917' }}
        dir="rtl"
      >
        <div className={containerCls} style={innerPadStyle}>
          {serviceRow(true)}
          <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-5">
              <div className="inline-flex rounded-xl bg-white px-3.5 py-2">
                <img
                  src={footer.logoUrl || SITE_ASSETS.logoUrl}
                  alt={general.brandName}
                  style={{ height: `${Math.min(50, Math.round(logoH * (preview ? 0.8 : 1)))}px` }}
                  className="w-auto object-contain"
                />
              </div>
              <p className="max-w-sm text-[13px] leading-7 text-stone-400">{footer.aboutDescription}</p>
            </div>
            <div className="lg:col-span-2">
              <h3 className="mb-3.5 flex items-center gap-2 text-xs font-black text-white">
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: accent }} />
                {footer.guideTitle}
              </h3>
              <ul className="space-y-2.5 text-[13px]">
                {footer.guideLinks.map((link, i) => (
                  <li key={`${link.href}-${i}`}>
                    <FLink link={link} preview={preview} className="text-stone-400 transition hover:text-white" />
                  </li>
                ))}
              </ul>
            </div>
            <div className="space-y-2.5 lg:col-span-3">
              <h3 className="mb-3.5 flex items-center gap-2 text-xs font-black text-white">
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: accent }} />
                {footer.contactTitle}
              </h3>
              <p className="font-mono text-sm font-black text-white" dir="ltr">{general.phonePrimary}</p>
              <p className="text-[12px] leading-6 text-stone-400">{footer.contactAddress}</p>
              {footer.supportHours && <p className="text-[11px] text-stone-500">{footer.supportHours}</p>}
            </div>
            <div className="flex items-start lg:col-span-2 lg:justify-end">
              <TrustSeal footer={footer} preview={preview} dark />
            </div>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6">
            <SocialRow footer={footer} preview={preview} dark />
            <p className="text-[11px] text-stone-500">{brandText(footer.copyrightText)}</p>
            {showBack && <TopBtn preview={preview} dark />}
          </div>
        </div>
      </footer>
    );
  }

  // 3. SPLIT — Architectural Pure White Two-Column
  if (layout === 'split') {
    return (
      <footer className={`${wrapCls} border-t border-stone-200 bg-white text-stone-600`} dir="rtl">
        <div className={containerCls} style={innerPadStyle}>
          <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-5 lg:border-l lg:border-stone-200/80 lg:pl-10">
              <img
                src={footer.logoUrl || SITE_ASSETS.logoUrl}
                alt={general.brandName}
                style={{ height: `${Math.round(logoH * (preview ? 0.85 : 1))}px` }}
                className="w-auto object-contain"
              />
              <p className="max-w-sm text-[13px] leading-7 text-stone-500">{footer.aboutDescription}</p>
              <a
                href={preview ? undefined : `tel:${general.phonePrimary}`}
                dir="ltr"
                className="inline-flex items-center gap-2 font-mono text-lg font-black text-stone-900"
              >
                <Phone className="h-4 w-4" style={{ color: accent }} />
                {general.phonePrimary}
              </a>
              <SocialRow footer={footer} preview={preview} />
            </div>

            <div className="flex flex-col justify-between gap-8 lg:col-span-7">
              <div className="flex flex-wrap items-center gap-x-7 gap-y-3 border-b border-stone-100 pb-6 text-[13px] font-bold">
                {footer.guideLinks.map((link, i) => (
                  <FLink
                    key={`${link.href}-${i}`}
                    link={link}
                    preview={preview}
                    className="text-stone-700 transition hover:text-[#e4097f]"
                  />
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-6">
                <div className="space-y-1.5 text-[12px] text-stone-500">
                  <div className="flex items-center gap-1.5 font-bold text-stone-800">
                    <MapPin className="h-3.5 w-3.5" style={{ color: accent }} />
                    {footer.contactAddress}
                  </div>
                  {footer.supportHours && <p>{footer.supportHours}</p>}
                  <p className="pt-2 text-[11px] text-stone-400">{brandText(footer.copyrightText)}</p>
                </div>
                <TrustSeal footer={footer} preview={preview} />
              </div>
            </div>
          </div>
        </div>
      </footer>
    );
  }

  // 4. FLOATING — Single Elevated White Card on Soft Stone
  if (layout === 'floating') {
    return (
      <footer className={`${wrapCls} bg-[#F5F5F4] ${preview ? 'p-4' : 'py-12'}`} dir="rtl">
        <div className={containerCls}>
          <div
            className="rounded-[28px] border border-stone-200/80 bg-white px-6 shadow-sm sm:px-10"
            style={innerPadStyle}
          >
            {serviceRow(false)}
            <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-12">
              <div className="space-y-3.5 lg:col-span-4">
                <img
                  src={footer.logoUrl || SITE_ASSETS.logoUrl}
                  alt={general.brandName}
                  style={{ height: `${Math.round(logoH * (preview ? 0.85 : 1))}px` }}
                  className="w-auto object-contain"
                />
                <p className="text-[12px] leading-7 text-stone-500">{footer.aboutDescription}</p>
                <SocialRow footer={footer} preview={preview} />
              </div>
              <div className="lg:col-span-3">
                <h3 className="mb-3 text-xs font-black text-stone-900">{footer.guideTitle}</h3>
                <ul className="space-y-2 text-[13px] text-stone-500">
                  {footer.guideLinks.map((link, i) => (
                    <li key={`${link.href}-${i}`}>
                      <FLink link={link} preview={preview} className="transition hover:text-stone-900" />
                    </li>
                  ))}
                </ul>
              </div>
              <div className="space-y-2 lg:col-span-3">
                <h3 className="mb-3 text-xs font-black text-stone-900">{footer.contactTitle}</h3>
                <p className="font-mono text-sm font-black text-stone-900" dir="ltr">{general.phonePrimary}</p>
                <p className="text-[12px] leading-6 text-stone-500">{footer.contactAddress}</p>
                {footer.supportHours && <p className="text-[11px] text-stone-400">{footer.supportHours}</p>}
              </div>
              <div className="flex items-start lg:col-span-2 lg:justify-end">
                <TrustSeal footer={footer} preview={preview} />
              </div>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 px-2 text-[11px] text-stone-500">
            <span>{brandText(footer.copyrightText)}</span>
            {showBack && <TopBtn preview={preview} />}
          </div>
        </div>
      </footer>
    );
  }

  // 5. CENTERED — Minimalist Maison Composition
  return (
    <footer className={`${wrapCls} border-t border-stone-200 bg-white text-stone-600`} dir="rtl">
      <div className={containerCls} style={innerPadStyle}>
        <div className="flex flex-col items-center text-center">
          <img
            src={footer.logoUrl || SITE_ASSETS.logoUrl}
            alt={general.brandName}
            style={{ height: `${Math.round(logoH * (preview ? 0.9 : 1))}px` }}
            className="w-auto object-contain"
          />
          <p className="mt-4 max-w-md text-[13px] leading-7 text-stone-500">{footer.aboutDescription}</p>

          <nav className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[13px] font-bold text-stone-700">
            {footer.guideLinks.map((link, i) => (
              <FLink
                key={`${link.href}-${i}`}
                link={link}
                preview={preview}
                className="transition hover:text-[#e4097f]"
              />
            ))}
          </nav>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-4 text-xs text-stone-500">
            <span dir="ltr" className="font-mono font-bold text-stone-800">{general.phonePrimary}</span>
            <span className="h-1 w-1 rounded-full" style={{ backgroundColor: accent }} />
            <span>{footer.contactAddress}</span>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-5">
            <SocialRow footer={footer} preview={preview} />
            <TrustSeal footer={footer} preview={preview} />
          </div>

          <div className="mt-8 h-px w-24 bg-stone-200" />
          <p className="mt-4 text-[11px] text-stone-400">{brandText(footer.copyrightText)}</p>
        </div>
      </div>
    </footer>
  );
}
