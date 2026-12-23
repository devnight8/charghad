'use client';

import { useSiteConfig } from '@/context/SiteConfigContext';
import { FooterView } from './FooterView';

export function Footer() {
  const { general, footer } = useSiteConfig();
  return <FooterView general={general} footer={footer} />;
}
