'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { BRAND_CONFIG } from '@charghad/shared';

export interface LiveGeneralSettings {
  brandName: string;
  promoText: string;
  phonePrimary: string;
  phoneSecondary: string;
  instagram: string;
  telegram: string;
  eitaa: string;
  rubika: string;
  freeShippingMin: number;
  pishtazCost: number;
}

export interface LiveVideoTestimonial {
  id: string;
  title: string;
  customerName: string;
  city: string;
  quote: string;
  duration?: string | null;
  videoUrl: string;
  posterUrl: string;
  productTitle: string;
  productSlug: string;
  rating: number;
  sortOrder: number;
  isActive: boolean;
}

export interface LiveBanner {
  id: string;
  placement: 'HERO_SLIDER' | 'PROMO_2COL' | 'PROMO_3COL';
  title?: string | null;
  subtitle?: string | null;
  ctaText?: string | null;
  ctaUrl?: string | null;
  imageUrl: string;
  mobileImageUrl?: string | null;
  sortOrder: number;
  isActive: boolean;
}

const DEFAULT_GENERAL: LiveGeneralSettings = {
  brandName: BRAND_CONFIG.name,
  promoText: 'ارسال رایگان برای سفارش‌های بالای ۲ میلیون تومان به سراسر ایران',
  phonePrimary: BRAND_CONFIG.phonePrimary,
  phoneSecondary: BRAND_CONFIG.phoneSecondary,
  instagram: 'https://instagram.com/charghadhejab',
  telegram: 'https://t.me/charghadhejab',
  eitaa: 'https://eitaa.com/charghadhejab',
  rubika: 'https://rubika.ir/charghadhejab',
  freeShippingMin: 2_000_000,
  pishtazCost: 65_000,
};

const SiteConfigContext = createContext<{
  general: LiveGeneralSettings;
  videos: LiveVideoTestimonial[];
  banners: LiveBanner[];
}>({
  general: DEFAULT_GENERAL,
  videos: [],
  banners: [],
});

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export function SiteConfigProvider({ children }: { children: React.ReactNode }) {
  const [general, setGeneral] = useState<LiveGeneralSettings>(DEFAULT_GENERAL);
  const [videos, setVideos] = useState<LiveVideoTestimonial[]>([]);
  const [banners, setBanners] = useState<LiveBanner[]>([]);

  useEffect(() => {
    let active = true;
    const refreshSiteConfig = () => {
      fetch(`${API_BASE}/site-config`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (!active || !data) return;
          if (Array.isArray(data.banners)) setBanners(data.banners as LiveBanner[]);
          if (Array.isArray(data.videos)) setVideos(data.videos as LiveVideoTestimonial[]);
          if (!data.settings?.general) return;
          const g = data.settings.general as Partial<LiveGeneralSettings>;
          setGeneral({
            brandName: g.brandName || DEFAULT_GENERAL.brandName,
            promoText: g.promoText || DEFAULT_GENERAL.promoText,
            phonePrimary: g.phonePrimary || DEFAULT_GENERAL.phonePrimary,
            phoneSecondary: g.phoneSecondary || DEFAULT_GENERAL.phoneSecondary,
            instagram: g.instagram || DEFAULT_GENERAL.instagram,
            telegram: g.telegram || DEFAULT_GENERAL.telegram,
            eitaa: g.eitaa || DEFAULT_GENERAL.eitaa,
            rubika: g.rubika || DEFAULT_GENERAL.rubika,
            freeShippingMin: Number(g.freeShippingMin) || DEFAULT_GENERAL.freeShippingMin,
            pishtazCost: Number(g.pishtazCost) || DEFAULT_GENERAL.pishtazCost,
          });
        })
        .catch(() => {
          // Keep the last loaded configuration when the API is unavailable.
        });
    };

    refreshSiteConfig();
    window.addEventListener('site-config:refresh', refreshSiteConfig);
    return () => {
      active = false;
      window.removeEventListener('site-config:refresh', refreshSiteConfig);
    };
  }, []);

  return (
    <SiteConfigContext.Provider value={{ general, videos, banners }}>
      {children}
    </SiteConfigContext.Provider>
  );
}

export function useSiteConfig() {
  return useContext(SiteConfigContext);
}
