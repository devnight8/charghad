import {
  AtSign,
  Globe,
  createLucideIcon,
  Link2,
  MessageCircle,
  Phone,
  Send,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

const Instagram = createLucideIcon('Instagram', [
  ['rect', { x: '2', y: '2', width: '20', height: '20', rx: '5', key: 'frame' }],
  ['circle', { cx: '12', cy: '12', r: '4', key: 'lens' }],
  ['path', { d: 'M17.5 6.5h.01', key: 'flash' }],
]);
const Youtube = createLucideIcon('Youtube', [
  ['rect', { x: '2', y: '5', width: '20', height: '14', rx: '4', key: 'frame' }],
  ['path', { d: 'M10 9l5 3-5 3z', key: 'play' }],
]);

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
