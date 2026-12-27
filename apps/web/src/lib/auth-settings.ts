export type DefaultAuthMethod = 'otp' | 'password';

export interface AuthSettings {
  // 1. Methods & Default
  otpEnabled: boolean;
  passwordEnabled: boolean;
  defaultMethod: DefaultAuthMethod;
  showForgotPasswordLink: boolean;

  // 2. OTP & Security
  otpResendSeconds: number;
  otpExpiresSeconds: number;
  webOtpEnabled: boolean;
  minPasswordLength: number;
  showPasswordStrength: boolean;

  // 3. Copy, Branding & Legal
  formTitle: string;
  formSubtitle: string;
  phonePlaceholder: string;
  trustNote: string;
  termsLabel: string;
  termsHref: string;
  showBrandPanelOnMobile: boolean;
  brandBadge: string;
  brandTitle: string;
  brandDescription: string;
  brandBullet1: string;
  brandBullet2: string;

  // 4. First-Login Welcome Card
  welcomeCardEnabled: boolean;
  welcomeAskName: boolean;
  welcomeAskHeight: boolean;
  welcomeTitle: string;
  welcomeDescription: string;
  welcomeHeightPresets: number[];
}

export const DEFAULT_AUTH_SETTINGS: AuthSettings = {
  otpEnabled: true,
  passwordEnabled: true,
  defaultMethod: 'otp',
  showForgotPasswordLink: true,

  otpResendSeconds: 60,
  otpExpiresSeconds: 120,
  webOtpEnabled: true,
  minPasswordLength: 8,
  showPasswordStrength: true,

  formTitle: 'ورود یا ثبت‌نام سریع',
  formSubtitle: 'شماره موبایل خود را وارد کنید تا کد تأیید پیامکی ارسال شود.',
  phonePlaceholder: '09123456789',
  trustNote: 'شماره شما فقط برای ارسال سفارش و پیگیری استفاده می‌شود. ورود به منزله پذیرش',
  termsLabel: 'شرایط و قوانین فروشگاه',
  termsHref: '/refund-returns',
  showBrandPanelOnMobile: true,
  brandBadge: 'باشگاه مشتریان حجاب‌سرای چارقد',
  brandTitle: 'تجربه خریدی اصیل، هوشمند و اختصاصی',
  brandDescription:
    'با ورود به حساب کاربری، از پروفایل سایز اختصاصی، پیگیری لحظه‌ای سفارش‌ها، کیف پول و امتیاز باشگاه مشتریان بهره‌مند شوید.',
  brandBullet1: 'پیشنهاد هوشمند قد چادر و عبا در تمام محصولات',
  brandBullet2: 'ضمانت تعویض سایز آنلاین و بازگشت وجه آنی به کیف پول',

  welcomeCardEnabled: true,
  welcomeAskName: true,
  welcomeAskHeight: true,
  welcomeTitle: 'پروفایل خود را در ۱۰ ثانیه کامل کنید',
  welcomeDescription:
    'با ثبت قد، روی تمام چادرها و عباها به‌صورت خودکار سایز پیشنهادی مناسب شما نمایش داده می‌شود.',
  welcomeHeightPresets: [155, 160, 165, 170],
};

function clampInt(val: unknown, min: number, max: number, fallback: number): number {
  const n = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

function strOr(val: unknown, fallback: string): string {
  return typeof val === 'string' && val.trim().length > 0 ? val : fallback;
}

function strKeepEmpty(val: unknown, fallback: string): string {
  return typeof val === 'string' ? val : fallback;
}

function normalizePresets(val: unknown): number[] {
  if (!Array.isArray(val)) return DEFAULT_AUTH_SETTINGS.welcomeHeightPresets;
  const cleaned = val
    .map((item) => Number(item))
    .filter((n) => Number.isFinite(n) && n >= 135 && n <= 205)
    .map((n) => Math.round(n));
  const unique = Array.from(new Set(cleaned)).sort((a, b) => a - b).slice(0, 6);
  return unique.length > 0 ? unique : DEFAULT_AUTH_SETTINGS.welcomeHeightPresets;
}

function safeHref(val: unknown, fallback: string): string {
  if (typeof val !== 'string') return fallback;
  const trimmed = val.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('/') || trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed;
  }
  return fallback;
}

export function resolveAuthSettings(raw: unknown): AuthSettings {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};

  let otpEnabled = typeof src.otpEnabled === 'boolean' ? src.otpEnabled : DEFAULT_AUTH_SETTINGS.otpEnabled;
  const passwordEnabled =
    typeof src.passwordEnabled === 'boolean' ? src.passwordEnabled : DEFAULT_AUTH_SETTINGS.passwordEnabled;

  // Safety guard: never allow both methods disabled simultaneously
  if (!otpEnabled && !passwordEnabled) {
    otpEnabled = true;
  }

  let defaultMethod: DefaultAuthMethod = src.defaultMethod === 'password' ? 'password' : 'otp';
  if (defaultMethod === 'otp' && !otpEnabled) defaultMethod = 'password';
  if (defaultMethod === 'password' && !passwordEnabled) defaultMethod = 'otp';

  return {
    otpEnabled,
    passwordEnabled,
    defaultMethod,
    showForgotPasswordLink:
      typeof src.showForgotPasswordLink === 'boolean'
        ? src.showForgotPasswordLink
        : DEFAULT_AUTH_SETTINGS.showForgotPasswordLink,

    otpResendSeconds: clampInt(src.otpResendSeconds, 30, 180, DEFAULT_AUTH_SETTINGS.otpResendSeconds),
    otpExpiresSeconds: clampInt(src.otpExpiresSeconds, 60, 600, DEFAULT_AUTH_SETTINGS.otpExpiresSeconds),
    webOtpEnabled: typeof src.webOtpEnabled === 'boolean' ? src.webOtpEnabled : DEFAULT_AUTH_SETTINGS.webOtpEnabled,
    minPasswordLength: clampInt(src.minPasswordLength, 6, 16, DEFAULT_AUTH_SETTINGS.minPasswordLength),
    showPasswordStrength:
      typeof src.showPasswordStrength === 'boolean'
        ? src.showPasswordStrength
        : DEFAULT_AUTH_SETTINGS.showPasswordStrength,

    formTitle: strOr(src.formTitle, DEFAULT_AUTH_SETTINGS.formTitle),
    formSubtitle: strOr(src.formSubtitle, DEFAULT_AUTH_SETTINGS.formSubtitle),
    phonePlaceholder: strOr(src.phonePlaceholder, DEFAULT_AUTH_SETTINGS.phonePlaceholder),
    trustNote: strKeepEmpty(src.trustNote, DEFAULT_AUTH_SETTINGS.trustNote),
    termsLabel: strKeepEmpty(src.termsLabel, DEFAULT_AUTH_SETTINGS.termsLabel),
    termsHref: safeHref(src.termsHref, DEFAULT_AUTH_SETTINGS.termsHref),
    showBrandPanelOnMobile:
      typeof src.showBrandPanelOnMobile === 'boolean'
        ? src.showBrandPanelOnMobile
        : DEFAULT_AUTH_SETTINGS.showBrandPanelOnMobile,
    brandBadge: strKeepEmpty(src.brandBadge, DEFAULT_AUTH_SETTINGS.brandBadge),
    brandTitle: strOr(src.brandTitle, DEFAULT_AUTH_SETTINGS.brandTitle),
    brandDescription: strKeepEmpty(src.brandDescription, DEFAULT_AUTH_SETTINGS.brandDescription),
    brandBullet1: strKeepEmpty(src.brandBullet1, DEFAULT_AUTH_SETTINGS.brandBullet1),
    brandBullet2: strKeepEmpty(src.brandBullet2, DEFAULT_AUTH_SETTINGS.brandBullet2),

    welcomeCardEnabled:
      typeof src.welcomeCardEnabled === 'boolean'
        ? src.welcomeCardEnabled
        : DEFAULT_AUTH_SETTINGS.welcomeCardEnabled,
    welcomeAskName:
      typeof src.welcomeAskName === 'boolean' ? src.welcomeAskName : DEFAULT_AUTH_SETTINGS.welcomeAskName,
    welcomeAskHeight:
      typeof src.welcomeAskHeight === 'boolean' ? src.welcomeAskHeight : DEFAULT_AUTH_SETTINGS.welcomeAskHeight,
    welcomeTitle: strOr(src.welcomeTitle, DEFAULT_AUTH_SETTINGS.welcomeTitle),
    welcomeDescription: strKeepEmpty(src.welcomeDescription, DEFAULT_AUTH_SETTINGS.welcomeDescription),
    welcomeHeightPresets: normalizePresets(src.welcomeHeightPresets),
  };
}
