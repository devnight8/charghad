export interface MediaSettings {
  enabled: boolean;
  quality: number;
  maxUploadWidth: number;
  cardThumbWidth: number;
}

export const DEFAULT_MEDIA_SETTINGS: MediaSettings = {
  enabled: false,
  quality: 82,
  maxUploadWidth: 1200,
  cardThumbWidth: 480,
};

const ALLOWED_THUMB_WIDTHS = new Set([320, 480, 640, 960, 1200]);

export function resolveMediaSettings(raw: unknown): MediaSettings {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_MEDIA_SETTINGS };
  const obj = raw as Record<string, unknown>;
  const quality = Number(obj.quality);
  const maxUploadWidth = Number(obj.maxUploadWidth);
  const cardThumbWidth = Number(obj.cardThumbWidth);

  return {
    enabled: obj.enabled === true,
    quality: Number.isFinite(quality) ? Math.max(50, Math.min(95, Math.round(quality))) : 82,
    maxUploadWidth: Number.isFinite(maxUploadWidth)
      ? Math.max(480, Math.min(2400, Math.round(maxUploadWidth)))
      : 1200,
    cardThumbWidth: ALLOWED_THUMB_WIDTHS.has(cardThumbWidth) ? cardThumbWidth : 480,
  };
}

/**
 * Appends ?w=<width> to Laravel /api/v1/media/<uuid> URLs only when optional
 * thumbnail optimization is enabled. Leaves static /images/* and external URLs untouched.
 */
export function optimizedMediaUrl(url: string, width: number, enabled: boolean): string {
  if (!url || !enabled) return url;
  const safeWidth = ALLOWED_THUMB_WIDTHS.has(width) ? width : 480;
  if (!/\/api\/v1\/media\/[A-Za-z0-9-]+$/.test(url)) return url;
  return `${url}?w=${safeWidth}`;
}
