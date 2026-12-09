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

const SiteConfigContext = createContext<{ general: LiveGeneralSettings }>({
  general: DEFAULT_GENERAL,
});

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export function SiteConfigProvider({ children }: { children: React.ReactNode }) {
  const [general, setGeneral] = useState<LiveGeneralSettings>(DEFAULT_GENERAL);

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE}/site-config`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data?.settings?.general) return;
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
        // Keep defaults on offline
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <SiteConfigContext.Provider value={{ general }}>
      {children}
    </SiteConfigContext.Provider>
  );
}

export function useSiteConfig() {
  return useContext(SiteConfigContext);
}
