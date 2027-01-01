export type MaintenanceMode = 'maintenance' | 'coming_soon';
export type MaintenanceTheme = 'dark' | 'light';

export interface MaintenanceSettings {
  enabled: boolean;
  mode: MaintenanceMode;
  theme: MaintenanceTheme;
  title: string;
  message: string;
  badgeText: string;
  launchAt: string;
  retryAfterSeconds: number;
  showTimer: boolean;
  timerHeading: string;
  showSocial: boolean;
  showPhone: boolean;
  hiddenSocialNames: string[];
  showNewsletter: boolean;
  newsletterPlaceholder: string;
  newsletterButtonText: string;
  newsletterSuccessText: string;
  allowTrackOrder: boolean;
  trackOrderLabel: string;
  showAdminLink: boolean;
  previewKeyHash: string;
  previewRevision?: string;
}

export const DEFAULT_MAINTENANCE_SETTINGS: MaintenanceSettings = {
  enabled: false,
  mode: 'maintenance',
  theme: 'dark',
  title: 'در حال به‌روزرسانی حجاب‌سرای چارقد هستیم',
  message: 'در حال اعمال تغییرات و آماده‌سازی تجربه بهتر برای شما هستیم. لطفاً کمی صبر کنید، خیلی زود برمی‌گردیم.',
  badgeText: '',
  launchAt: '',
  retryAfterSeconds: 3600,
  showTimer: false,
  timerHeading: 'زمان باقی‌مانده تا بازگشایی',
  showSocial: true,
  showPhone: true,
  hiddenSocialNames: [],
  showNewsletter: true,
  newsletterPlaceholder: 'شماره موبایل یا ایمیل برای اطلاع‌رسانی بازگشایی…',
  newsletterButtonText: 'خبرم کن',
  newsletterSuccessText: 'اطلاعات شما با موفقیت ثبت شد! به‌محض بازگشایی اطلاع می‌دهیم.',
  allowTrackOrder: true,
  trackOrderLabel: 'پیگیری سفارش قبلی',
  showAdminLink: true,
  previewKeyHash: '',
};

export function resolveMaintenanceSettings(raw: unknown): MaintenanceSettings {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_MAINTENANCE_SETTINGS };
  const s = raw as Record<string, unknown>;
  const str = (key: keyof MaintenanceSettings, fallback = '') =>
    typeof s[key] === 'string' ? (s[key] as string) : fallback;
  const retry = Number(s.retryAfterSeconds);

  return {
    enabled: s.enabled === true,
    mode: s.mode === 'coming_soon' ? 'coming_soon' : 'maintenance',
    theme: s.theme === 'light' ? 'light' : 'dark',
    title: str('title', DEFAULT_MAINTENANCE_SETTINGS.title) || DEFAULT_MAINTENANCE_SETTINGS.title,
    message: str('message', DEFAULT_MAINTENANCE_SETTINGS.message) || DEFAULT_MAINTENANCE_SETTINGS.message,
    badgeText: str('badgeText', ''),
    launchAt: str('launchAt', ''),
    retryAfterSeconds: Number.isFinite(retry) ? Math.max(60, Math.min(86400, Math.round(retry))) : 3600,
    showTimer: s.showTimer === true,
    timerHeading: str('timerHeading', DEFAULT_MAINTENANCE_SETTINGS.timerHeading),
    showSocial: s.showSocial !== false,
    showPhone: s.showPhone !== false,
    hiddenSocialNames: Array.isArray(s.hiddenSocialNames)
      ? s.hiddenSocialNames.filter((x): x is string => typeof x === 'string')
      : [],
    showNewsletter: s.showNewsletter !== false,
    newsletterPlaceholder: str('newsletterPlaceholder', DEFAULT_MAINTENANCE_SETTINGS.newsletterPlaceholder),
    newsletterButtonText: str('newsletterButtonText', DEFAULT_MAINTENANCE_SETTINGS.newsletterButtonText),
    newsletterSuccessText: str('newsletterSuccessText', DEFAULT_MAINTENANCE_SETTINGS.newsletterSuccessText),
    allowTrackOrder: s.allowTrackOrder !== false,
    trackOrderLabel: str('trackOrderLabel', DEFAULT_MAINTENANCE_SETTINGS.trackOrderLabel),
    showAdminLink: s.showAdminLink !== false,
    previewKeyHash: str('previewKeyHash', ''),
    previewRevision: str('previewRevision', ''),
  };
}

export async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  const enc = new TextEncoder();
  return crypto.subtle.importKey(
    'raw',
    enc.encode(secret || 'charghad-preview-fallback'),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  );
}

export async function signPreviewToken(secret: string, expiresAtMs: number): Promise<string> {
  const payload = String(Math.floor(expiresAtMs));
  const key = await importHmacKey(secret);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
  const hex = Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `${payload}.${hex}`;
}

export async function verifyPreviewToken(secret: string, token: string): Promise<boolean> {
  const dot = token.indexOf('.');
  if (dot <= 0) return false;
  const payload = token.slice(0, dot);
  const providedHex = token.slice(dot + 1);
  if (!/^\d{10,16}$/.test(payload) || !/^[0-9a-f]{64}$/i.test(providedHex)) return false;
  const exp = Number(payload);
  if (!Number.isFinite(exp) || exp < Date.now()) return false;
  const expected = await signPreviewToken(secret, exp);
  const expectedHex = expected.slice(expected.indexOf('.') + 1);
  if (providedHex.length !== expectedHex.length) return false;
  let diff = 0;
  for (let i = 0; i < expectedHex.length; i++) {
    diff |= expectedHex.charCodeAt(i) ^ providedHex.toLowerCase().charCodeAt(i);
  }
  return diff === 0;
}

function escHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface MaintenanceContactLink {
  label: string;
  href: string;
}

export function renderMaintenanceHtml({
  settings,
  brandName = 'حجاب‌سرای چارقد',
  phone = '',
  socials = [],
  apiBase = 'https://api-v2.charghadhejab.com/api/v1',
  assetBase = '',
  isPreview = false,
}: {
  settings: MaintenanceSettings;
  brandName?: string;
  phone?: string;
  socials?: MaintenanceContactLink[];
  apiBase?: string;
  assetBase?: string;
  isPreview?: boolean;
}): string {
  const origin = assetBase.replace(/\/+$/, '');
  const dark = settings.theme === 'dark';
  const bg = dark
    ? 'radial-gradient(circle at 20% 20%, rgba(228,9,127,0.22), transparent 45%), radial-gradient(circle at 80% 80%, rgba(245,158,11,0.12), transparent 45%), linear-gradient(135deg,#0f0d0c 0%,#1c1618 55%,#120f0e 100%)'
    : 'radial-gradient(circle at 15% 15%, rgba(228,9,127,0.09), transparent 45%), radial-gradient(circle at 85% 85%, rgba(245,158,11,0.08), transparent 45%), #fafaf9';
  const cardBg = dark ? 'rgba(28,25,23,0.84)' : 'rgba(255,255,255,0.95)';
  const cardBorder = dark ? 'rgba(255,255,255,0.12)' : 'rgba(231,229,228,0.95)';
  const textMain = dark ? '#fafaf9' : '#1c1917';
  const textMuted = dark ? '#d6d3d1' : '#57534e';
  const tileBg = dark ? 'rgba(255,255,255,0.06)' : '#f5f5f4';
  const tileBorder = dark ? 'rgba(255,255,255,0.12)' : '#e7e5e4';
  const defaultBadge = settings.mode === 'coming_soon' ? 'به‌زودی رونمایی می‌شود' : 'در حال تعمیر و به‌روزرسانی';
  const badgeText = escHtml(settings.badgeText.trim() || defaultBadge);
  const safeBrand = escHtml(brandName);
  const safeTitle = escHtml(settings.title);
  const safeMsg = escHtml(settings.message).replace(/\n/g, '<br/>');
  const safeApi = escHtml(apiBase.replace(/\/+$/, ''));
  const parsedLaunchMs = settings.launchAt ? Date.parse(settings.launchAt) : Number.NaN;
  const targetIso = Number.isFinite(parsedLaunchMs) ? new Date(parsedLaunchMs).toISOString() : '';
  const hasTimer = Boolean(settings.showTimer && targetIso);

  const hidden = new Set(settings.hiddenSocialNames.map((n) => n.trim().toLowerCase()));
  const socialItems: MaintenanceContactLink[] = [];
  if (settings.showPhone && phone.trim()) {
    const cleanTel = phone.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[^\d+]/g, '');
    if (cleanTel) socialItems.push({ label: `تماس: ${phone.trim()}`, href: `tel:${cleanTel}` });
  }
  if (settings.showSocial) {
    for (const s of socials) {
      if (hidden.has(s.label.trim().toLowerCase())) continue;
      if (s.href && /^(https?:\/\/|tel:|mailto:)/i.test(s.href)) {
        socialItems.push(s);
      }
    }
  }

  const socialHtml =
    socialItems.length > 0
      ? `<div class="socials">${socialItems
          .slice(0, 8)
          .map(
            (s) =>
              `<a class="social-btn" href="${escHtml(s.href)}" target="_blank" rel="noopener noreferrer">${escHtml(s.label)}</a>`,
          )
          .join('')}</div>`
      : '';

  const timerHeading = escHtml(settings.timerHeading.trim() || 'زمان باقی‌مانده تا بازگشایی');
  const timerHtml = hasTimer
    ? `<div class="timer-wrap">
        <div class="timer-head">${timerHeading}</div>
        <div class="timer" id="cd" data-target="${escHtml(targetIso)}">
          <div class="tbox"><b id="cd-d">۰۰</b><span>روز</span></div>
          <div class="tbox"><b id="cd-h">۰۰</b><span>ساعت</span></div>
          <div class="tbox"><b id="cd-m">۰۰</b><span>دقیقه</span></div>
          <div class="tbox"><b id="cd-s">۰۰</b><span>ثانیه</span></div>
        </div>
      </div>`
    : settings.showTimer && isPreview
      ? `<div class="timer-wrap">
          <div class="timer-head">${timerHeading}</div>
          <div class="timer">
            <div class="tbox"><b>۰۲</b><span>روز</span></div>
            <div class="tbox"><b>۱۴</b><span>ساعت</span></div>
            <div class="tbox"><b>۳۵</b><span>دقیقه</span></div>
            <div class="tbox"><b>۲۰</b><span>ثانیه</span></div>
          </div>
        </div>`
      : '';

  const newsletterHtml = settings.showNewsletter
    ? `<form class="notify" id="notify-form">
        <input type="text" id="notify-input" placeholder="${escHtml(settings.newsletterPlaceholder || 'شماره موبایل یا ایمیل…')}" required />
        <button type="submit" id="notify-btn">${escHtml(settings.newsletterButtonText || 'خبرم کن')}</button>
      </form>
      <div class="notify-msg" id="notify-msg"></div>`
    : '';

  const previewDisabled = isPreview ? 'return false;' : '';
  const trackHtml =
    settings.allowTrackOrder && settings.trackOrderLabel.trim()
      ? `<a href="/track-order" class="footer-link" onclick="${previewDisabled}">${escHtml(settings.trackOrderLabel)}</a>`
      : '';
  const adminHtml = settings.showAdminLink
    ? `<a href="/admin" class="footer-link" onclick="${previewDisabled}">ورود مدیر فروشگاه</a>`
    : '';
  const footerLinks =
    trackHtml || adminHtml
      ? `<div class="footer-links">${trackHtml}${trackHtml && adminHtml ? '<span>·</span>' : ''}${adminHtml}</div>`
      : '';

  return `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<meta name="robots" content="noindex, nofollow"/>
<title>${safeTitle} | ${safeBrand}</title>
<link rel="preload" href="${origin}/fonts/iransansx/IRANSansXFaNum-Regular.woff2" as="font" type="font/woff2" crossorigin="anonymous"/>
<link rel="preload" href="${origin}/fonts/iransansx/IRANSansXFaNum-Bold.woff2" as="font" type="font/woff2" crossorigin="anonymous"/>
<link rel="preload" href="${origin}/fonts/iransansx/IRANSansXFaNum-ExtraBold.woff2" as="font" type="font/woff2" crossorigin="anonymous"/>
<style>
@font-face{font-family:'IRANSansX';src:url('${origin}/fonts/iransansx/IRANSansXFaNum-Regular.woff2') format('woff2');font-weight:400;font-style:normal;font-display:swap}
@font-face{font-family:'IRANSansX';src:url('${origin}/fonts/iransansx/IRANSansXFaNum-Medium.woff2') format('woff2');font-weight:500;font-style:normal;font-display:swap}
@font-face{font-family:'IRANSansX';src:url('${origin}/fonts/iransansx/IRANSansXFaNum-Bold.woff2') format('woff2');font-weight:700;font-style:normal;font-display:swap}
@font-face{font-family:'IRANSansX';src:url('${origin}/fonts/iransansx/IRANSansXFaNum-ExtraBold.woff2') format('woff2');font-weight:800;font-style:normal;font-display:swap}
@font-face{font-family:'IRANSansX';src:url('${origin}/fonts/iransansx/IRANSansXFaNum-Black.woff2') format('woff2');font-weight:900;font-style:normal;font-display:swap}
*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;background:${bg};color:${textMain};font-family:'IRANSansX',Tahoma,sans-serif;text-align:center;-webkit-font-smoothing:antialiased}
.card{width:100%;max-width:560px;background:${cardBg};border:1px solid ${cardBorder};border-radius:28px;padding:38px 28px;backdrop-filter:blur(18px);box-shadow:0 24px 60px rgba(0,0,0,${dark ? '0.45' : '0.08'})}
.logo{height:44px;width:auto;object-fit:contain;margin:0 auto 18px;display:block;${dark ? 'filter:brightness(0) invert(1);opacity:.95' : ''}}
.badge{display:inline-flex;align-items:center;gap:8px;padding:6px 14px;border-radius:999px;font-size:12px;font-weight:700;background:${dark ? 'rgba(228,9,127,0.18)' : '#fdf2f8'};color:${dark ? '#f9a8d4' : '#be185d'};border:1px solid ${dark ? 'rgba(244,114,182,0.35)' : '#fbcfe8'}}
.dot{width:8px;height:8px;border-radius:50%;background:#e4097f;box-shadow:0 0 0 4px rgba(228,9,127,0.2)}
h1{font-size:clamp(21px,3.8vw,27px);line-height:1.5;margin:18px 0 12px;font-weight:800}
p{font-size:13.5px;line-height:1.95;color:${textMuted};margin:0 auto 24px;max-width:460px;font-weight:400}
.timer-wrap{margin:0 auto 24px;max-width:390px}
.timer-head{font-size:11.5px;font-weight:700;color:${textMuted};margin-bottom:8px}
.timer{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}
.tbox{background:${tileBg};border:1px solid ${tileBorder};border-radius:16px;padding:12px 6px}
.tbox b{display:block;font-size:22px;font-weight:800;color:${textMain};font-variant-numeric:tabular-nums}
.tbox span{display:block;font-size:11px;color:${textMuted};margin-top:2px}
.notify{display:flex;gap:8px;max-width:440px;margin:0 auto 8px;flex-wrap:wrap}
.notify input{flex:1;min-width:190px;height:44px;border-radius:14px;border:1px solid ${tileBorder};background:${tileBg};color:${textMain};padding:0 14px;font-family:'IRANSansX',Tahoma,sans-serif;font-size:12.5px;outline:none}
.notify input:focus{border-color:#e4097f}
.notify button{height:44px;padding:0 22px;border:0;border-radius:14px;background:#e4097f;color:#fff;font-family:'IRANSansX',Tahoma,sans-serif;font-size:13px;font-weight:700;cursor:pointer;white-space:nowrap}
.notify button:hover{background:#c5076d}
.notify-msg{font-size:12px;min-height:18px;color:${dark ? '#86efac' : '#047857'};margin-bottom:14px;font-weight:600}
.socials{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-top:18px}
.social-btn{display:inline-flex;align-items:center;padding:8px 14px;border-radius:12px;border:1px solid ${tileBorder};background:${tileBg};color:${textMain};text-decoration:none;font-size:12px;font-weight:600}
.social-btn:hover{border-color:#e4097f;color:#e4097f}
.footer-links{display:flex;align-items:center;justify-content:center;gap:10px;margin-top:22px;font-size:11.5px;color:${textMuted}}
.footer-link{color:${textMuted};text-decoration:none;opacity:.75;font-weight:500}
.footer-link:hover{opacity:1;text-decoration:underline}
</style>
</head>
<body>
<main class="card">
  <img src="${origin}/images/logo.png" alt="${safeBrand}" class="logo" width="144" height="44"/>
  <div class="badge"><span class="dot"></span><span>${badgeText}</span></div>
  <h1>${safeTitle}</h1>
  <p>${safeMsg}</p>
  ${timerHtml}
  ${newsletterHtml}
  ${socialHtml}
  ${footerLinks}
</main>
<script>
(function(){
  var fa=function(n){return String(n).padStart(2,'0').replace(/\\d/g,function(d){return '۰۱۲۳۴۵۶۷۸۹'[d]})};
  var cd=document.getElementById('cd');
  if(cd){
    var target=Date.parse(cd.getAttribute('data-target')||'');
    var tick=function(){
      var diff=Math.max(0,target-Date.now());
      var s=Math.floor(diff/1000);
      document.getElementById('cd-d').textContent=fa(Math.floor(s/86400));
      document.getElementById('cd-h').textContent=fa(Math.floor((s%86400)/3600));
      document.getElementById('cd-m').textContent=fa(Math.floor((s%3600)/60));
      document.getElementById('cd-s').textContent=fa(s%60);
    };
    tick();setInterval(tick,1000);
  }
  var form=document.getElementById('notify-form');
  if(form){
    form.addEventListener('submit',function(e){
      e.preventDefault();
      var inp=document.getElementById('notify-input');
      var msg=document.getElementById('notify-msg');
      var btn=document.getElementById('notify-btn');
      var val=(inp.value||'').trim();
      if(!val)return;
      ${isPreview ? "msg.textContent='(حالت پیش‌نمایش) ثبت شد!';return;" : ''}
      btn.disabled=true;
      fetch('${safeApi}/newsletter/subscribe',{
        method:'POST',
        headers:{'Content-Type':'application/json','Accept':'application/json'},
        body:JSON.stringify({email:val,phone:val,contact:val})
      }).then(function(r){
        msg.textContent=r.ok?${JSON.stringify(settings.newsletterSuccessText || 'ثبت شد!').replace(/</g, '\\u003c')}:'ثبت انجام نشد؛ لطفاً ایمیل یا شماره معتبر وارد کنید.';
        if(r.ok)inp.value='';
      }).catch(function(){
        msg.textContent='خطا در ارتباط با سرور. کمی بعد دوباره تلاش کنید.';
      }).finally(function(){btn.disabled=false;});
    });
  }
})();
</script>
</body>
</html>`;
}
