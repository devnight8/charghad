import Link from 'next/link';
import { MapPin, Phone, ShieldCheck } from 'lucide-react';
import { SITE_ASSETS } from '@/lib/catalog';
import { useSiteConfig } from '@/context/SiteConfigContext';
import { FooterSocialIcon } from '@/components/shared/FooterSocialIcon';

export function V2Footer() {
  const { general, footer } = useSiteConfig();
  const brandText = (text: string) => text.split('{brandName}').join(general.brandName);

  return (
    <footer
      style={{
        borderColor: footer.footerBackgroundColor,
        backgroundColor: footer.footerBackgroundColor,
        color: footer.footerTextColor,
      }}
      className="mt-20 border-t"
    >
      <div className="store-container py-14">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <Link href="/" aria-label={general.brandName} className="inline-flex">
              <img
                src={footer.logoUrl || SITE_ASSETS.logoUrl}
                alt={general.brandName}
                className="h-10 w-auto object-contain"
              />
            </Link>
            <h4 className="text-sm font-bold" style={{ color: footer.footerHeadingColor }}>
              {brandText(footer.aboutTitle)}
            </h4>
            <p className="text-xs leading-7">
              {footer.aboutDescription}
            </p>
            <div className="flex flex-wrap items-center gap-1">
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
                    className="flex h-8 w-8 items-center justify-center rounded-full transition hover:bg-white/10 hover:opacity-75"
                  >
                    <FooterSocialIcon icon={social.icon} className="h-4 w-4" />
                  </a>
                ))}
            </div>
          </div>

          <div>
            <h4 className="mb-4 text-sm font-bold" style={{ color: footer.footerHeadingColor }}>
              {footer.guideTitle}
            </h4>
            <ul className="space-y-2.5 text-xs">
              {footer.guideLinks.map((item, index) => (
                <li key={`${item.href}-${index}`}>
                  {item.href.startsWith('/') ? (
                    <Link href={item.href} className="transition hover:opacity-75">{item.label}</Link>
                  ) : (
                    <a href={item.href} target="_blank" rel="noreferrer" className="transition hover:opacity-75">
                      {item.label}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="mb-4 text-sm font-bold" style={{ color: footer.footerHeadingColor }}>
              {footer.contactTitle}
            </h4>
            <ul className="space-y-3 text-xs">
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4" style={{ color: footer.accentColor }} />
                <a href={`tel:${general.phonePrimary}`} dir="ltr" className="transition hover:opacity-75">
                  {general.phonePrimary}
                </a>
              </li>
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0" style={{ color: footer.accentColor }} />
                <span>{footer.contactAddress}</span>
              </li>
              {footer.supportHours && <li>{footer.supportHours}</li>}
            </ul>
          </div>

          <div>
            <h4 className="mb-4 text-sm font-bold" style={{ color: footer.footerHeadingColor }}>
              {footer.trustTitle}
            </h4>
            <div
              style={{
                borderColor: footer.trustBadgeBorderColor,
                backgroundColor: footer.trustBadgeBackgroundColor,
              }}
              className="flex items-center gap-3 rounded-xl border p-4"
            >
              <ShieldCheck className="h-8 w-8 shrink-0" style={{ color: footer.accentColor }} />
              <div className="text-xs">
                <p className="font-bold" style={{ color: footer.footerHeadingColor }}>{footer.trustLabel}</p>
                {footer.trustDescription && <p className="mt-0.5 text-[11px]">{footer.trustDescription}</p>}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div
        style={{
          borderColor: footer.contactBarBorderColor,
          backgroundColor: footer.copyrightBackgroundColor,
          color: footer.copyrightTextColor,
        }}
        className="border-t py-4 text-center text-[11px]"
      >
        {brandText(footer.copyrightText)}
      </div>
    </footer>
  );
}
