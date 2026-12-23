'use client';

import Link from 'next/link';
import { Phone, MapPin, ShieldCheck } from 'lucide-react';
import { SITE_ASSETS } from '@/lib/catalog';
import { useSiteConfig } from '@/context/SiteConfigContext';
import type { LiveFooterLink } from '@/context/SiteConfigContext';
import { FooterSocialIcon } from '@/components/shared/FooterSocialIcon';

function FooterLinkItem({ link }: { link: LiveFooterLink }) {
  const className = 'transition hover:opacity-75';
  if (link.href.startsWith('/')) {
    return <Link href={link.href} className={className}>{link.label}</Link>;
  }
  return (
    <a href={link.href} target="_blank" rel="noreferrer" className={className}>
      {link.label}
    </a>
  );
}

export function Footer() {
  const { general, footer } = useSiteConfig();
  const brandText = (text: string) => text.split('{brandName}').join(general.brandName);

  return (
    <footer className="mt-16 pb-14 lg:pb-0">
      {/* Elevated White Contact & Social Bar */}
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
              style={{ height: `${Math.min(120, Math.max(24, Number(footer.logoHeight) || 48))}px` }}
              className="w-auto object-contain"
            />
          </Link>

          <div className="flex flex-wrap items-center justify-center gap-1">
            {footer.socialLinks
              .filter((social) => social.isActive && social.url.trim())
              .map((social) => (
                <a
                  key={social.id}
                  href={social.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={social.name}
                  aria-label={social.name}
                  style={{ color: social.color }}
                  className="flex h-9 w-9 items-center justify-center rounded-full transition hover:bg-black/5 hover:opacity-75"
                >
                  <FooterSocialIcon icon={social.icon} className="h-[18px] w-[18px]" />
                </a>
              ))}
          </div>
        </div>
      </div>

      <div
        style={{
          backgroundColor: footer.footerBackgroundColor,
          color: footer.footerTextColor,
          paddingTop: `${Math.min(200, Math.max(16, Number(footer.footerPaddingTop) || 64))}px`,
          paddingBottom: `${Math.min(200, Math.max(16, Number(footer.footerPaddingBottom) || 40))}px`,
          minHeight: Number(footer.footerMinHeight) > 0 ? `${Math.min(600, Number(footer.footerMinHeight))}px` : undefined,
        }}
      >
        <div className="store-container grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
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
                  <FooterLinkItem link={link} />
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
                <span dir="ltr">{general.phonePrimary}</span>
              </li>
              {footer.supportHours && <li>{footer.supportHours}</li>}
            </ul>
          </div>

          {/* Column 4: Trust Seal (eNamad HTML / Image / Default) */}
          <div>
            <h3 className="mb-3 text-base font-bold" style={{ color: footer.footerHeadingColor }}>
              {footer.trustTitle}
            </h3>
            {((footer as unknown as { trustHtml?: string }).trustHtml || '').trim() ? (
              <div
                style={{
                  backgroundColor: footer.trustBadgeBackgroundColor,
                  borderColor: footer.trustBadgeBorderColor,
                }}
                className="flex min-h-28 w-full max-w-56 flex-wrap items-center justify-center gap-2 rounded-xl border p-3 text-center text-xs"
                dangerouslySetInnerHTML={{
                  __html: (footer as unknown as { trustHtml?: string }).trustHtml || '',
                }}
              />
            ) : ((footer as unknown as { trustImageUrl?: string }).trustImageUrl || '').trim() ? (
              <a
                href={((footer as unknown as { trustLinkUrl?: string }).trustLinkUrl || '#').trim()}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  backgroundColor: footer.trustBadgeBackgroundColor,
                  borderColor: footer.trustBadgeBorderColor,
                }}
                className="flex min-h-28 w-full max-w-56 items-center justify-center rounded-xl border p-3 transition hover:opacity-90"
              >
                <img
                  src={(footer as unknown as { trustImageUrl?: string }).trustImageUrl}
                  alt={footer.trustLabel || footer.trustTitle}
                  className="max-h-24 w-auto object-contain"
                />
              </a>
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

      <div
        style={{
          backgroundColor: footer.copyrightBackgroundColor,
          color: footer.copyrightTextColor,
        }}
        className="py-3 text-center text-xs font-medium"
      >
        {brandText(footer.copyrightText)}
      </div>
    </footer>
  );
}
