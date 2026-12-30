'use client';

import Link from 'next/link';
import { Clock, Phone, MapPin, ShieldCheck } from 'lucide-react';
import { SITE_ASSETS } from '@/lib/catalog';
import type {
  LiveFooterLink,
  LiveFooterSettings,
  LiveGeneralSettings,
} from '@/context/SiteConfigContext';
import sanitizeHtml from 'sanitize-html';
import { FooterSocialIcon } from '@/components/shared/FooterSocialIcon';

function safeHref(raw?: string | null): string {
  const s = (raw || '').trim();
  if (!s) return '#';
  if (/^(\/(?!\/|\\)|#)/u.test(s) && !/[\\\r\n]/.test(s)) return s;
  if (/^(https?:\/\/|mailto:|tel:)/i.test(s) && !/[\r\n]/.test(s)) return s;
  return '#';
}

function sanitizeTrustHtml(raw: string): string {
  if (!raw.trim()) return '';
  return sanitizeHtml(raw, {
    allowedTags: ['a', 'img', 'div', 'span', 'br', 'p', 'strong', 'b'],
    allowedAttributes: {
      a: ['href', 'target', 'rel', 'referrerpolicy', 'title'],
      img: ['src', 'alt', 'width', 'height', 'loading', 'referrerpolicy', 'code', 'style'],
      div: ['class'],
      span: ['class'],
    },
    allowedSchemes: ['https', 'http'],
    allowedStyles: {
      img: {
        cursor: [/^pointer$/i],
        width: [/^\d+(px|%)$/i],
        height: [/^\d+(px|%)$/i],
        'max-width': [/^\d+(px|%)$/i],
      },
    },
    transformTags: {
      a: sanitizeHtml.simpleTransform('a', { rel: 'noopener noreferrer' }, true),
    },
  });
}

function FooterLinkItem({
  link,
  preview,
}: {
  link: LiveFooterLink;
  preview?: boolean;
}) {
  const className = 'transition hover:opacity-75';
  if (preview) return <span className={className}>{link.label}</span>;
  const href = safeHref(link.href);
  if (href.startsWith('/')) {
    return (
      <Link href={href} className={className}>
        {link.label}
      </Link>
    );
  }
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {link.label}
    </a>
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
  const brandText = (text: string) => text.split('{brandName}').join(general.brandName);
  const logoH = Math.min(120, Math.max(24, Number(footer.logoHeight) || 48));
  const padT = Math.min(200, Math.max(16, Number(footer.footerPaddingTop) || 64));
  const padB = Math.min(200, Math.max(16, Number(footer.footerPaddingBottom) || 40));
  const minH = Number(footer.footerMinHeight) > 0 ? Math.min(600, Number(footer.footerMinHeight)) : undefined;
  const scale = preview ? 0.65 : 1;

  const trustHtml = sanitizeTrustHtml((footer.trustHtml || '').trim());
  const trustImgRaw = (footer.trustImageUrl || '').trim();
  const trustImg = safeHref(trustImgRaw) === '#' ? '' : trustImgRaw;
  const trustHref = safeHref(footer.trustLinkUrl || '#');

  const wrapCls = preview ? 'w-full overflow-hidden rounded-xl border border-stone-200' : 'mt-16 pb-[calc(56px+env(safe-area-inset-bottom))] lg:pb-0';
  const containerCls = preview ? 'mx-auto w-full px-5' : 'store-container';

  return (
    <footer className={wrapCls} dir="rtl">
      {/* Elevated White Contact & Social Bar */}
      <div className={`${containerCls} relative z-10 -mb-8`}>
        <div
          style={{
            backgroundColor: footer.contactBarBackgroundColor,
            color: footer.contactBarTextColor,
            borderColor: footer.contactBarBorderColor,
          }}
          className="flex flex-col items-center justify-between gap-4 rounded-2xl border px-6 py-5 shadow-md md:flex-row"
        >
          <div className="flex flex-wrap items-center justify-center gap-4 text-sm font-semibold">
            <a
              href={preview ? undefined : `tel:${general.phonePrimary}`}
              dir="ltr"
              className="flex items-center gap-1.5 transition hover:opacity-70"
            >
              <Phone className="h-4 w-4" style={{ color: footer.accentColor }} />
              {general.phonePrimary}
            </a>
            <span style={{ color: footer.contactBarBorderColor }}>|</span>
            <a
              href={preview ? undefined : `tel:${general.phoneSecondary}`}
              dir="ltr"
              className="flex items-center gap-1.5 transition hover:opacity-70"
            >
              <Phone className="h-4 w-4" style={{ color: footer.accentColor }} />
              {general.phoneSecondary}
            </a>
          </div>

          {preview ? (
            <img
              src={footer.logoUrl || SITE_ASSETS.logoUrl}
              alt={general.brandName}
              style={{ height: `${Math.round(logoH * 0.8)}px` }}
              className="w-auto object-contain"
            />
          ) : (
            <Link href="/" aria-label={general.brandName} className="flex items-center">
              <img
                src={footer.logoUrl || SITE_ASSETS.logoUrl}
                alt={general.brandName}
                width={157}
                height={logoH}
                style={{ height: `${logoH}px` }}
                className="w-auto object-contain"
              />
            </Link>
          )}

          <div className="flex flex-wrap items-center justify-center gap-2">
            {footer.socialLinks
              .filter((social) => social.isActive && social.url.trim())
              .map((social) => {
                const bg = (social.bgColor || footer.socialIconBgColor || '#000000').trim();
                const fg = (footer.socialIconColor || '#ffffff').trim();
                const radiusCls =
                  footer.socialIconRadius === 'circle'
                    ? 'rounded-full'
                    : footer.socialIconRadius === 'square'
                      ? 'rounded-none'
                      : 'rounded-lg';
                const tileStyle = { backgroundColor: bg, color: fg };
                const tileCls = `flex h-10 w-10 items-center justify-center ${radiusCls} shadow-xs transition hover:-translate-y-0.5 hover:opacity-90`;

                return preview ? (
                  <span
                    key={social.id}
                    title={social.name}
                    style={tileStyle}
                    className={tileCls}
                  >
                    <FooterSocialIcon
                      icon={social.icon}
                      name={social.name}
                      url={social.url}
                      customIconUrl={social.customIconUrl}
                      className="h-5 w-5"
                    />
                  </span>
                ) : (
                  <a
                    key={social.id}
                    href={social.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={social.name}
                    aria-label={social.name}
                    style={tileStyle}
                    className={tileCls}
                  >
                    <FooterSocialIcon
                      icon={social.icon}
                      name={social.name}
                      url={social.url}
                      customIconUrl={social.customIconUrl}
                      className="h-5 w-5"
                    />
                  </a>
                );
              })}
          </div>
        </div>
      </div>

      {/* Main Dark Footer Body */}
      <div
        style={{
          backgroundColor: footer.footerBackgroundColor,
          color: footer.footerTextColor,
          paddingTop: `${Math.round(padT * scale)}px`,
          paddingBottom: `${Math.round(padB * scale)}px`,
          minHeight: minH ? `${Math.round(minH * scale)}px` : undefined,
        }}
      >
        <div className={`${containerCls} grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4`}>
          {/* Column 1: About */}
          <div>
            <h3 className="mb-3 text-base font-bold" style={{ color: footer.footerHeadingColor }}>
              {brandText(footer.aboutTitle)}
            </h3>
            <p className="text-sm leading-7">{footer.aboutDescription}</p>
          </div>

          {/* Column 2: Customer Guide */}
          <div>
            <h3 className="mb-3 text-base font-bold" style={{ color: footer.footerHeadingColor }}>
              {footer.guideTitle}
            </h3>
            <ul className="space-y-2 text-sm">
              {footer.guideLinks.map((link, index) => (
                <li key={`${link.href}-${index}`}>
                  <FooterLinkItem link={link} preview={preview} />
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Contact Info */}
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
                <a
                  href={`tel:${String(general.phonePrimary || '').replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[^\d+]/g, '')}`}
                  dir="ltr"
                  className="transition hover:opacity-80"
                >
                  {general.phonePrimary}
                </a>
              </li>
              {footer.supportHours && (
                <li className="flex items-center gap-2">
                  <Clock className="h-4 w-4 shrink-0" style={{ color: footer.accentColor }} />
                  <span>{footer.supportHours}</span>
                </li>
              )}
            </ul>
          </div>

          {/* Column 4: Trust Seal (Crisp White Card for eNamad Image / HTML / Default) */}
          <div>
            <h3 className="mb-3 text-base font-bold" style={{ color: footer.footerHeadingColor }}>
              {footer.trustTitle}
            </h3>
            {trustHtml ? (
              preview ? (
                <div className="inline-flex h-24 w-24 items-center justify-center rounded-2xl border border-white/80 bg-white p-2 text-center text-[10px] font-bold text-stone-700 shadow-md">
                  کد HTML نماد
                </div>
              ) : (
                <div
                  className="inline-flex min-h-28 min-w-28 max-w-full flex-wrap items-center justify-center gap-3 rounded-2xl border border-white/80 bg-white p-3 text-center text-xs shadow-lg shadow-black/20"
                  dangerouslySetInnerHTML={{ __html: trustHtml }}
                />
              )
            ) : trustImg ? (
              preview ? (
                <div className="inline-flex h-24 w-24 items-center justify-center rounded-2xl border border-white/80 bg-white p-2 shadow-md">
                  <img
                    src={trustImg}
                    alt={footer.trustLabel || footer.trustTitle}
                    className="max-h-20 max-w-20 w-auto object-contain"
                  />
                </div>
              ) : (
                <a
                  href={trustHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-32 w-32 items-center justify-center rounded-2xl border border-white/80 bg-white p-3 shadow-lg shadow-black/20 transition hover:scale-[1.03] hover:shadow-xl"
                >
                  <img
                    src={trustImg}
                    alt={footer.trustLabel || footer.trustTitle}
                    width={104}
                    height={104}
                    loading="lazy"
                    className="max-h-26 max-w-26 w-auto object-contain"
                  />
                </a>
              )
            ) : (
              <div
                style={{
                  backgroundColor: footer.trustBadgeBackgroundColor,
                  borderColor: footer.trustBadgeBorderColor,
                }}
                className="flex min-h-28 w-full max-w-56 flex-col items-center justify-center rounded-xl border p-4 text-center text-xs"
              >
                <ShieldCheck className="mb-1.5 h-8 w-8" style={{ color: footer.accentColor }} />
                <span style={{ color: footer.footerHeadingColor }}>{footer.trustLabel}</span>
                {footer.trustDescription && (
                  <span className="mt-1 text-[10px] leading-5">{footer.trustDescription}</span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Copyright Bar */}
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
