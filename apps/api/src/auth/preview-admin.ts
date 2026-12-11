// This account identifier cannot pass the Iranian mobile number validation for OTP.
export const PREVIEW_ADMIN_PHONE = '00000000000';

export function getPreviewAdminPassword() {
  const password = process.env.PREVIEW_ADMIN_PASSWORD;
  return process.env.PREVIEW_ADMIN_ENABLED === 'true' && password && password.length >= 32
    ? password
    : undefined;
}
