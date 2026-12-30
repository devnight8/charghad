export type FitPreference = 'STANDARD' | 'LOOSE' | 'TALL_HEELS' | string;

/**
 * Unified chador height/size recommendation formula shared across storefront,
 * account profile, welcome card, and size comparison modal.
 */
export function recommendChadorSize(heightCm: number, fitPreference?: FitPreference | null): string {
  const numericHeight = Number.isFinite(heightCm) ? heightCm : 160;
  let eff = numericHeight;
  if (fitPreference === 'TALL_HEELS') eff += 5;
  else if (fitPreference === 'LOOSE') eff += 3;

  if (eff <= 152) return '150';
  if (eff <= 158) return '155';
  if (eff <= 163) return '160';
  if (eff <= 168) return '165';
  if (eff <= 173) return '170';
  return '175';
}
