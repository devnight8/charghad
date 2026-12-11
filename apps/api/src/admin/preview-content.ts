import { BadRequestException } from '@nestjs/common';
import sanitizeHtml = require('sanitize-html');

export function sanitizePreviewHtml(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: [...sanitizeHtml.defaults.allowedTags, 'img', 'u', 's'],
    allowedAttributes: {
      a: ['href', 'title'],
      img: ['src', 'alt', 'title', 'width', 'height'],
      '*': ['dir', 'style'],
    },
    allowedStyles: {
      '*': {
        'text-align': [/^(left|right|center|justify|start|end)$/],
        color: [/^#[\da-f]{3,8}$/i, /^rgb\(\d{1,3},\s*\d{1,3},\s*\d{1,3}\)$/],
        'background-color': [/^#[\da-f]{3,8}$/i, /^rgb\(\d{1,3},\s*\d{1,3},\s*\d{1,3}\)$/],
      },
    },
    allowedSchemes: ['https', 'http', 'mailto', 'tel'],
    allowProtocolRelative: false,
  });
}

export function validatePreviewUrls(...urls: (string | null | undefined)[]) {
  for (const raw of urls) {
    if (!raw) continue;
    const url = raw.trim();
    if (/\\|[\x00-\x1f\x7f]/.test(url)) {
      throw new BadRequestException('نشانی تصویر یا پیوند معتبر نیست.');
    }
    if (url.startsWith('/') && !url.startsWith('//')) continue;
    try {
      const parsed = new URL(url);
      if (['https:', 'http:'].includes(parsed.protocol) && !parsed.username && !parsed.password) continue;
    } catch {
      // Report malformed addresses with the same validation message.
    }
    throw new BadRequestException('نشانی باید با /، https:// یا http:// شروع شود.');
  }
}

export function validatePreviewSlug(slug?: string) {
  if (slug === undefined) return;
  const valid = /^[\p{L}\p{N}][\p{L}\p{N}\p{M}_-]*$/u;
  try {
    if (valid.test(decodeURIComponent(slug.trim()))) return;
  } catch {
    // Report invalid percent-encoding as an invalid slug.
  }
  throw new BadRequestException('نامک فقط می‌تواند شامل حروف، ارقام، خط تیره و زیرخط باشد.');
}
