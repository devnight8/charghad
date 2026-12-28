export interface LocalBusinessSettings {
  enabled: boolean;
  storeName: string;
  description: string;
  telephone: string;
  priceRange: string;
  streetAddress: string;
  city: string;
  region: string;
  postalCode: string;
  country: string;
  latitude: string;
  longitude: string;
  openingHours: string;
  mapUrl: string;
}

export const DEFAULT_LOCAL_BUSINESS: LocalBusinessSettings = {
  enabled: false,
  storeName: 'حجاب‌سرای چارقد',
  description: 'فروشگاه تخصصی چادر مشکی، عبا جده، مانتو عبایی، شال و روسری با دوخت مزونی.',
  telephone: '',
  priceRange: '$$',
  streetAddress: '',
  city: '',
  region: '',
  postalCode: '',
  country: 'IR',
  latitude: '',
  longitude: '',
  openingHours: 'Sa-Th 09:00-22:00',
  mapUrl: '',
};

export function resolveLocalBusiness(raw: unknown): LocalBusinessSettings {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_LOCAL_BUSINESS };
  const s = raw as Record<string, unknown>;
  const str = (key: keyof LocalBusinessSettings, fallback = '') =>
    typeof s[key] === 'string' ? (s[key] as string) : fallback;

  return {
    enabled: s.enabled === true,
    storeName: str('storeName', DEFAULT_LOCAL_BUSINESS.storeName),
    description: str('description', DEFAULT_LOCAL_BUSINESS.description),
    telephone: str('telephone'),
    priceRange: str('priceRange', '$$'),
    streetAddress: str('streetAddress'),
    city: str('city'),
    region: str('region'),
    postalCode: str('postalCode'),
    country: str('country', 'IR') || 'IR',
    latitude: str('latitude'),
    longitude: str('longitude'),
    openingHours: str('openingHours', DEFAULT_LOCAL_BUSINESS.openingHours),
    mapUrl: str('mapUrl'),
  };
}

export function buildLocalBusinessJsonLd({
  local,
  siteUrl,
  logoUrl,
  fallbackPhone,
  sameAs = [],
}: {
  local: LocalBusinessSettings;
  siteUrl: string;
  logoUrl: string;
  fallbackPhone?: string;
  sameAs?: string[];
}): Record<string, unknown> | null {
  if (!local.enabled) return null;
  const name = local.storeName.trim() || 'حجاب‌سرای چارقد';
  const phone = local.telephone.trim() || fallbackPhone?.trim() || '';
  const lat = Number(local.latitude);
  const lng = Number(local.longitude);
  const hasGeo =
    local.latitude.trim() !== '' &&
    local.longitude.trim() !== '' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180;

  const hasAddress = Boolean(local.streetAddress.trim() || local.city.trim() || local.region.trim());
  const mapUrl = local.mapUrl.trim();

  return {
    '@context': 'https://schema.org',
    '@type': 'ClothingStore',
    name,
    description: local.description.trim() || undefined,
    url: `${siteUrl}/`,
    image: logoUrl,
    logo: logoUrl,
    ...(phone ? { telephone: phone } : {}),
    ...(local.priceRange.trim() ? { priceRange: local.priceRange.trim() } : {}),
    ...(local.openingHours.trim() ? { openingHours: local.openingHours.trim() } : {}),
    ...(hasAddress
      ? {
          address: {
            '@type': 'PostalAddress',
            ...(local.streetAddress.trim() ? { streetAddress: local.streetAddress.trim() } : {}),
            ...(local.city.trim() ? { addressLocality: local.city.trim() } : {}),
            ...(local.region.trim() ? { addressRegion: local.region.trim() } : {}),
            ...(local.postalCode.trim() ? { postalCode: local.postalCode.trim() } : {}),
            addressCountry: local.country.trim() || 'IR',
          },
        }
      : {}),
    ...(hasGeo
      ? {
          geo: {
            '@type': 'GeoCoordinates',
            latitude: lat,
            longitude: lng,
          },
        }
      : {}),
    ...(mapUrl && /^https?:\/\//i.test(mapUrl) ? { hasMap: mapUrl } : {}),
    ...(sameAs.length > 0 ? { sameAs } : {}),
  };
}
