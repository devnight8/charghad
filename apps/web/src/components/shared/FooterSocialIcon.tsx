import React from 'react';
import {
  AtSign,
  Globe,
  Link2,
  MessageCircle,
  Phone,
  Send,
} from 'lucide-react';

type IconProps = { className?: string };

function InstagramSvg({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
      <circle cx="12" cy="12" r="4.2" />
      <circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function TelegramSvg({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M21.94 4.33a1 1 0 0 0-1.08-.14L2.63 11.46a.95.95 0 0 0 .06 1.78l4.55 1.49 1.75 5.44a.8.8 0 0 0 1.33.32l2.63-2.55 4.94 3.63a1 1 0 0 0 1.56-.59l3.08-15.63a1 1 0 0 0-.59-1.02ZM9.45 14.37l8.36-5.27c.23-.14.47.17.27.36l-6.89 6.32-.28 3.24-1.46-4.65Z" />
    </svg>
  );
}

function WhatsappSvg({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12.04 2a9.9 9.9 0 0 0-8.48 15.05L2 22l5.12-1.5A9.9 9.9 0 1 0 12.04 2Zm0 18.1a8.2 8.2 0 0 1-4.18-1.14l-.3-.18-3.04.89.91-2.96-.2-.31a8.2 8.2 0 1 1 6.81 3.7Zm4.5-6.13c-.25-.12-1.46-.72-1.69-.8-.22-.09-.39-.12-.55.12-.16.25-.63.8-.78.96-.14.17-.29.19-.54.06a6.7 6.7 0 0 1-1.98-1.22 7.4 7.4 0 0 1-1.37-1.7c-.14-.25-.01-.38.11-.5.11-.11.25-.29.37-.43.12-.14.16-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.55-1.33-.76-1.82-.2-.48-.4-.41-.55-.42h-.47a.9.9 0 0 0-.65.3c-.23.25-.86.84-.86 2.05s.88 2.38 1 2.54c.12.17 1.73 2.65 4.2 3.71.59.25 1.05.4 1.4.51.59.19 1.13.16 1.55.1.48-.07 1.46-.6 1.67-1.17.2-.58.2-1.07.14-1.17-.06-.1-.22-.16-.47-.29Z" />
    </svg>
  );
}

function EitaaSvg({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12.3 2.2c-4.7 0-8.6 3.7-8.9 8.4-.2 3.1 1.2 5.9 3.6 7.6-.3 1.3-.9 2.6-1.7 3.5a.5.5 0 0 0 .4.8c2 0 3.9-.7 5.3-1.8.4 0 .9.1 1.3.1 4.9 0 8.9-4 8.9-8.9 0-5.4-4-9.7-8.9-9.7Zm2.6 10.6c-.7 2.2-2.7 3.7-5 3.7a4.6 4.6 0 0 1-1.9-.4c-.5-.2-.7-.8-.4-1.3.3-.5.9-.6 1.4-.4.3.1.6.2.9.2 1.3 0 2.5-.9 2.9-2.2.2-.6-.1-1.2-.7-1.4-1.2-.4-2.5.1-3.1 1.2-.3.5-.9.7-1.4.4a1 1 0 0 1-.4-1.4 4.8 4.8 0 0 1 5.6-2.2c1.7.5 2.7 2.2 2.1 3.8Z" />
    </svg>
  );
}

function BaleSvg({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2.4c-5.4 0-9.7 4-9.7 9 0 2.2.8 4.3 2.3 5.9-.2 1.4-.9 2.8-1.8 3.7a.5.5 0 0 0 .35.85c2 0 3.9-.65 5.4-1.7 1.1.3 2.25.45 3.45.45 5.4 0 9.7-4.05 9.7-9.2s-4.3-9.05-9.7-9.05Zm-2.3 11.4c-1 0-1.8-.8-1.8-1.8s.8-1.8 1.8-1.8 1.8.8 1.8 1.8-.8 1.8-1.8 1.8Zm6.1-1.2a3.3 3.3 0 0 1-2.5 2.1c-.6.1-1.1-.3-1.2-.8-.1-.6.3-1.1.8-1.2.6-.1 1-.5 1.1-1.1.1-.6.6-1 1.2-.9.6.1.9.7.8 1.3l-.2.6Z" />
    </svg>
  );
}

function RubikaSvg({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2 4 6.6v10.8L12 22l8-4.6V6.6L12 2Zm0 2.9 5.5 3.2v6.4L12 17.7l-5.5-3.2V8.1L12 4.9Zm-2.2 3.7v6.8h2v-2.4h1.3l1.4 2.4h2.2l-1.6-2.7c.9-.4 1.4-1.2 1.4-2.2 0-1.4-1-2.3-2.6-2.3H9.8Zm2 1.7h1.9c.6 0 1 .3 1 .8s-.4.8-1 .8h-1.9v-1.6Z" />
    </svg>
  );
}

function AparatSvg({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 3.2a8.8 8.8 0 1 0 0 17.6 8.8 8.8 0 0 0 0-17.6Zm0 3a2.1 2.1 0 1 1 0 4.2 2.1 2.1 0 0 1 0-4.2Zm-3.7 3.7a2.1 2.1 0 1 1-4.2 0 2.1 2.1 0 0 1 4.2 0Zm7.4 0a2.1 2.1 0 1 1 4.2 0 2.1 2.1 0 0 1-4.2 0ZM12 13.6a2.1 2.1 0 1 1 0 4.2 2.1 2.1 0 0 1 0-4.2Zm0-2.6a1 1 0 1 1 0 2 1 1 0 0 1 0-2Z" />
    </svg>
  );
}

function SoroushSvg({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2.5C6.75 2.5 2.5 6.45 2.5 11.3c0 2.55 1.18 4.85 3.06 6.46l-.63 3.1a.5.5 0 0 0 .74.53l3.18-1.76c1 .27 2.06.42 3.15.42 5.25 0 9.5-3.95 9.5-8.75S17.25 2.5 12 2.5Zm3.35 12.1a1 1 0 0 1-1.4-.18 2.6 2.6 0 0 0-3.9 0 1 1 0 1 1-1.58-1.22 4.6 4.6 0 0 1 7.06 0 1 1 0 0 1-.18 1.4Zm2.2-3.2a1 1 0 0 1-1.4-.18 5.6 5.6 0 0 0-8.3 0 1 1 0 1 1-1.58-1.22 7.6 7.6 0 0 1 11.46 0 1 1 0 0 1-.18 1.4Z" />
    </svg>
  );
}

function YoutubeSvg({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M21.8 8s-.2-1.4-.8-2c-.8-.8-1.6-.8-2-.9C16.2 4.9 12 4.9 12 4.9s-4.2 0-7 .2c-.4 0-1.2.1-2 .9-.6.6-.8 2-.8 2S2 9.6 2 11.2v1.5C2 14.4 2.2 16 2.2 16s.2 1.4.8 2c.8.8 1.8.8 2.2.9 1.6.1 6.8.2 6.8.2s4.2 0 7-.2c.4-.1 1.2-.1 2-.9.6-.6.8-2 .8-2s.2-1.6.2-3.2v-1.5C22 9.6 21.8 8 21.8 8ZM10 14.6V9.2l5.2 2.7L10 14.6Z" />
    </svg>
  );
}

function XSvg({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.66l-5.21-6.82-5.97 6.82H1.67l7.73-8.84L1.25 2.25h6.83l4.71 6.23 5.45-6.23Zm-1.16 17.52h1.83L7.08 4.13H5.12l11.96 15.64Z" />
    </svg>
  );
}

function LinkedinSvg({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M6.94 8.5H3.56V19.5H6.94V8.5ZM5.25 3.5C4.14 3.5 3.25 4.39 3.25 5.5C3.25 6.6 4.14 7.5 5.25 7.5C6.35 7.5 7.25 6.6 7.25 5.5C7.25 4.39 6.35 3.5 5.25 3.5ZM20.44 13.02C20.44 9.88 18.76 8.22 16.05 8.22C14.37 8.22 13.38 9.15 12.92 9.91V8.5H9.55C9.6 9.39 9.55 19.5 9.55 19.5H12.92V13.36C12.92 13.01 12.95 12.66 13.05 12.41C13.33 11.71 13.97 10.99 15.05 10.99C16.45 10.99 17.06 12.06 17.06 13.63V19.5H20.44V13.02Z" />
    </svg>
  );
}

export const FOOTER_SOCIAL_ICON_OPTIONS: Array<{
  value: string;
  label: string;
  icon: React.ComponentType<IconProps>;
}> = [
  { value: 'Instagram', label: 'اینستاگرام', icon: InstagramSvg },
  { value: 'Telegram', label: 'تلگرام', icon: TelegramSvg },
  { value: 'WhatsApp', label: 'واتساپ', icon: WhatsappSvg },
  { value: 'Eitaa', label: 'ایتا', icon: EitaaSvg },
  { value: 'Bale', label: 'بله', icon: BaleSvg },
  { value: 'Rubika', label: 'روبیکا', icon: RubikaSvg },
  { value: 'Aparat', label: 'آپارات', icon: AparatSvg },
  { value: 'Soroush', label: 'سروش', icon: SoroushSvg },
  { value: 'Youtube', label: 'یوتیوب', icon: YoutubeSvg },
  { value: 'X', label: 'ایکس (توییتر)', icon: XSvg },
  { value: 'LinkedIn', label: 'لینکدین', icon: LinkedinSvg },
  { value: 'Send', label: 'ارسال / پیام‌رسان', icon: Send },
  { value: 'MessageCircle', label: 'گفت‌وگو', icon: MessageCircle },
  { value: 'AtSign', label: 'ایمیل / نام کاربری', icon: AtSign },
  { value: 'Globe', label: 'وب‌سایت', icon: Globe },
  { value: 'Phone', label: 'تلفن', icon: Phone },
  { value: 'Link2', label: 'پیوند عمومی', icon: Link2 },
];

function autoDetectBrandIcon(icon: string, name?: string, url?: string): string {
  // Respect explicit brand selections immediately
  if (
    ['Instagram', 'Telegram', 'WhatsApp', 'Eitaa', 'Bale', 'Rubika', 'Aparat', 'Soroush', 'Youtube', 'X', 'LinkedIn'].includes(
      icon,
    )
  ) {
    return icon;
  }
  const hay = `${name || ''} ${url || ''}`.toLowerCase();
  if (hay.includes('instagram') || hay.includes('اینستا')) return 'Instagram';
  if (hay.includes('t.me') || hay.includes('telegram') || hay.includes('تلگرام')) return 'Telegram';
  if (hay.includes('wa.me') || hay.includes('whatsapp') || hay.includes('واتساپ') || hay.includes('واتس‌اپ')) return 'WhatsApp';
  if (hay.includes('eitaa') || hay.includes('ایتا')) return 'Eitaa';
  if (hay.includes('ble.ir') || hay.includes('bale') || hay.includes('بله')) return 'Bale';
  if (hay.includes('rubika') || hay.includes('روبیکا')) return 'Rubika';
  if (hay.includes('aparat') || hay.includes('آپارات')) return 'Aparat';
  if (hay.includes('splus') || hay.includes('soroush') || hay.includes('سروش')) return 'Soroush';
  if (hay.includes('youtube') || hay.includes('youtu.be') || hay.includes('یوتیوب')) return 'Youtube';
  if (hay.includes('twitter') || hay.includes('x.com') || hay.includes('توییتر')) return 'X';
  if (hay.includes('linkedin') || hay.includes('لینکدین')) return 'LinkedIn';
  return icon;
}

export function FooterSocialIcon({
  icon,
  name,
  url,
  customIconUrl,
  className,
}: {
  icon: string;
  name?: string;
  url?: string;
  customIconUrl?: string;
  className?: string;
}) {
  const custom = (customIconUrl || '').trim();
  if (custom) {
    return (
      <img
        src={custom}
        alt=""
        aria-hidden="true"
        className={`${className || 'h-[18px] w-[18px]'} object-contain`}
      />
    );
  }
  const resolved = autoDetectBrandIcon(icon, name, url);
  const Icon =
    FOOTER_SOCIAL_ICON_OPTIONS.find((option) => option.value === resolved)?.icon || Link2;
  return <Icon className={className} aria-hidden="true" />;
}
