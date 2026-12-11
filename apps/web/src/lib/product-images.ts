export function productImageUrls(images?: { url: string; isPrimary?: boolean }[]) {
  const entries = images ?? [];
  const primary = entries.findIndex((image) => image.isPrimary);
  if (primary <= 0) return entries.map(({ url }) => url);
  return [entries[primary].url, ...entries.filter((_, index) => index !== primary).map(({ url }) => url)];
}
