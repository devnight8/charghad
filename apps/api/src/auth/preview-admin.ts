import { createHash } from 'crypto';

export const PREVIEW_MANAGER_PHONE = '09162913501';
// The protected admin account has a separate identifier from all public preview accounts.
export const PREVIEW_FULL_ADMIN_PHONE = '00000000000';
export const PREVIEW_BROWSER_COOKIE = 'charghad_preview_client';
export const PREVIEW_BROWSER_TTL_SECONDS = 7 * 24 * 60 * 60;
export const PREVIEW_PAGE_EDITOR = 'preview-page-editor';
export const PREVIEW_PAGE_SETTING_KEYS = ['home', 'about-us', 'contact-us', 'refund-returns'].map((page) => `page-content:${page}`);

export function isPreview() {
  return process.env.PREVIEW_ADMIN_ENABLED === 'true';
}

export function readPreviewClient(cookies?: string) {
  return cookies?.match(/(?:^|;\s*)charghad_preview_client=([a-f0-9]{64})(?=;|$)/)?.[1];
}

export function previewAccountPhone(client: string, phone: string) {
  const identifier = createHash('sha256').update(client).digest('hex');
  return `preview:${identifier}:${phone}`;
}

export function displayAccountPhone(phone: string) {
  if (isPreview() && phone === PREVIEW_FULL_ADMIN_PHONE) return PREVIEW_MANAGER_PHONE;
  return phone.startsWith('preview:') ? phone.slice(-11) : phone;
}
