// This account identifier cannot pass the Iranian mobile number validation for OTP.
export const PREVIEW_ADMIN_PHONE = '00000000000';
export const PREVIEW_MANAGER_PHONE = '09162913501';
export const PREVIEW_BROWSER_COOKIE = 'charghad_preview_browser';
export const PREVIEW_BROWSER_TTL_SECONDS = 7 * 24 * 60 * 60;

export function getPreviewAdminPassword() {
  const password = process.env.PREVIEW_ADMIN_PASSWORD;
  return process.env.PREVIEW_ADMIN_ENABLED === 'true' && password && password.length >= 32
    ? password
    : undefined;
}
