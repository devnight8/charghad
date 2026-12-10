import {
  AtSign,
  Globe,
  Instagram,
  Link2,
  MessageCircle,
  Phone,
  Send,
  Youtube,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export const FOOTER_SOCIAL_ICON_OPTIONS: Array<{
  value: string;
  label: string;
  icon: LucideIcon;
}> = [
  { value: 'Instagram', label: 'اینستاگرام', icon: Instagram },
  { value: 'Send', label: 'ارسال / پیام‌رسان', icon: Send },
  { value: 'MessageCircle', label: 'گفت‌وگو', icon: MessageCircle },
  { value: 'AtSign', label: 'ایمیل / نام کاربری', icon: AtSign },
  { value: 'Youtube', label: 'یوتیوب', icon: Youtube },
  { value: 'Globe', label: 'وب‌سایت', icon: Globe },
  { value: 'Phone', label: 'تلفن', icon: Phone },
  { value: 'Link2', label: 'پیوند عمومی', icon: Link2 },
];

export function FooterSocialIcon({
  icon,
  className,
}: {
  icon: string;
  className?: string;
}) {
  const Icon =
    FOOTER_SOCIAL_ICON_OPTIONS.find((option) => option.value === icon)?.icon || Link2;
  return <Icon className={className} aria-hidden="true" />;
}
