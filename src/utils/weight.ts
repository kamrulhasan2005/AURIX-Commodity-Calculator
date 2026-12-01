import type { Language, WeightComponents, WeightConversionResult, WeightUnit } from '../types/jewellery';

export const GRAMS_PER_BHORI = 11.664;
export const ANA_PER_BHORI = 16;
export const ROTI_PER_ANA = 6;
export const POINT_PER_ROTI = 10;
export const POINTS_PER_BHORI = ANA_PER_BHORI * ROTI_PER_ANA * POINT_PER_ROTI; // 960
export const POINTS_PER_ANA = ROTI_PER_ANA * POINT_PER_ROTI; // 60
export const POINTS_PER_ROTI = POINT_PER_ROTI; // 10

export const GRAMS_PER_ANA = 0.729; // 11.664 / 16
export const GRAMS_PER_ROTI = 0.1215; // 11.664 / 96
export const GRAMS_PER_POINT = 0.01215; // 11.664 / 960

// Scale factor 100,000 makes all traditional units exact integers in scaled grams.
const GRAM_SCALE = 100_000;
const SCALED_GRAMS_PER_UNIT: Record<WeightUnit, number> = {
  bhori: 1_166_400,
  ana: 72_900,
  roti: 12_150,
  point: 1_215,
  gram: 100_000,
};

export function roundTo(value: number, decimals = 6): number {
  if (!Number.isFinite(value)) return 0;
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function sanitizePositiveNumber(value: number | string): number {
  const num = typeof value === 'string' ? Number(value) : value;
  if (!Number.isFinite(num) || num < 0) return 0;
  return num;
}

export function unitToGrams(value: number, unit: WeightUnit): number {
  if (!Number.isFinite(value)) return 0;
  const scaled = value * SCALED_GRAMS_PER_UNIT[unit];
  return roundTo(scaled / GRAM_SCALE, 8);
}

export function gramsToUnit(grams: number, unit: WeightUnit): number {
  if (!Number.isFinite(grams)) return 0;
  const scaled = grams * GRAM_SCALE;
  return roundTo(scaled / SCALED_GRAMS_PER_UNIT[unit], 8);
}

export function componentsToGrams(components: Partial<WeightComponents> & { gram?: number }): number {
  const bhori = sanitizePositiveNumber(components.bhori ?? 0);
  const ana = sanitizePositiveNumber(components.ana ?? 0);
  const roti = sanitizePositiveNumber(components.roti ?? 0);
  const point = sanitizePositiveNumber(components.point ?? 0);
  const gram = sanitizePositiveNumber(components.gram ?? 0);

  const totalScaled =
    bhori * SCALED_GRAMS_PER_UNIT.bhori +
    ana * SCALED_GRAMS_PER_UNIT.ana +
    roti * SCALED_GRAMS_PER_UNIT.roti +
    point * SCALED_GRAMS_PER_UNIT.point +
    gram * SCALED_GRAMS_PER_UNIT.gram;

  return roundTo(totalScaled / GRAM_SCALE, 8);
}

export function gramsToDecomposed(grams: number): WeightComponents & { remainderPoints: number } {
  const safeGrams = Math.max(0, Number.isFinite(grams) ? grams : 0);
  const totalPointsExact = (safeGrams * GRAM_SCALE) / SCALED_GRAMS_PER_UNIT.point;
  // Snap tiny floating-point noise (within 1e-4 point) to nearest integer point
  const snappedTotalPoints =
    Math.abs(totalPointsExact - Math.round(totalPointsExact)) < 1e-4
      ? Math.round(totalPointsExact)
      : totalPointsExact;

  let wholePoints = Math.floor(snappedTotalPoints);
  let remainderPoints = roundTo(snappedTotalPoints - wholePoints, 4);

  // If fractional points round up to 10 (1 full roti), carry over cleanly
  if (roundTo((wholePoints % POINTS_PER_ROTI) + remainderPoints, 2) >= POINTS_PER_ROTI) {
    wholePoints = Math.ceil(snappedTotalPoints);
    remainderPoints = 0;
  }

  const bhori = Math.floor(wholePoints / POINTS_PER_BHORI);
  const afterBhori = wholePoints % POINTS_PER_BHORI;

  const ana = Math.floor(afterBhori / POINTS_PER_ANA);
  const afterAna = afterBhori % POINTS_PER_ANA;

  const roti = Math.floor(afterAna / POINTS_PER_ROTI);
  const point = roundTo((afterAna % POINTS_PER_ROTI) + remainderPoints, 2);

  return { bhori, ana, roti, point, remainderPoints };
}

export function convertAllFromGrams(grams: number): WeightConversionResult {
  const safeGrams = Math.max(0, Number.isFinite(grams) ? grams : 0);
  return {
    grams: roundTo(safeGrams, 6),
    bhori: roundTo(gramsToUnit(safeGrams, 'bhori'), 6),
    ana: roundTo(gramsToUnit(safeGrams, 'ana'), 6),
    roti: roundTo(gramsToUnit(safeGrams, 'roti'), 6),
    point: roundTo(gramsToUnit(safeGrams, 'point'), 4),
    decomposed: gramsToDecomposed(safeGrams),
  };
}

export function convertUnitValue(value: number, fromUnit: WeightUnit): WeightConversionResult {
  const safeValue = Math.max(0, Number.isFinite(value) ? value : 0);
  const grams = unitToGrams(safeValue, fromUnit);
  return convertAllFromGrams(grams);
}

export function bhoriPriceToGramPrice(pricePerBhori: number): number {
  const safe = sanitizePositiveNumber(pricePerBhori);
  return roundTo(safe / GRAMS_PER_BHORI, 4);
}

export function gramPriceToBhoriPrice(pricePerGram: number): number {
  const safe = sanitizePositiveNumber(pricePerGram);
  return roundTo(safe * GRAMS_PER_BHORI, 2);
}

export function calculateMetalPrice(grams: number, pricePerGram: number): number {
  const safeGrams = sanitizePositiveNumber(grams);
  const safeRate = sanitizePositiveNumber(pricePerGram);
  return roundTo(safeGrams * safeRate, 2);
}

export function formatBDT(amount: number, lang: Language = 'bn'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const formatted = new Intl.NumberFormat(lang === 'bn' ? 'bn-BD' : 'en-BD', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(safe);
  return `৳ ${formatted}`;
}

export function formatUSD(amount: number, lang: Language = 'en'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const formatted = new Intl.NumberFormat(lang === 'bn' ? 'bn-BD' : 'en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe);
  return `$${formatted}`;
}

export function formatNumberLocale(value: number, lang: Language = 'bn', maxDecimals = 4): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat(lang === 'bn' ? 'bn-BD' : 'en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
  }).format(safe);
}

export function formatDecomposedWeight(grams: number, lang: Language = 'bn'): string {
  const d = gramsToDecomposed(grams);
  const labels =
    lang === 'bn'
      ? { bhori: 'ভরি', ana: 'আনা', roti: 'রতি', point: 'পয়েন্ট' }
      : { bhori: 'Bhori', ana: 'Ana', roti: 'Roti', point: 'Point' };

  const parts: string[] = [];
  if (d.bhori > 0) parts.push(`${formatNumberLocale(d.bhori, lang, 0)} ${labels.bhori}`);
  if (d.ana > 0) parts.push(`${formatNumberLocale(d.ana, lang, 0)} ${labels.ana}`);
  if (d.roti > 0) parts.push(`${formatNumberLocale(d.roti, lang, 0)} ${labels.roti}`);
  if (d.point > 0 || parts.length === 0) {
    parts.push(`${formatNumberLocale(d.point, lang, 2)} ${labels.point}`);
  }
  return parts.join(' ');
}

export function formatDateTime(isoString: string | null, lang: Language = 'bn'): string {
  if (!isoString) {
    return lang === 'bn' ? 'এখনো আপডেট করা হয়নি' : 'Not updated yet';
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return lang === 'bn' ? 'অজানা সময়' : 'Unknown time';
  }
  return new Intl.DateTimeFormat(lang === 'bn' ? 'bn-BD' : 'en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}
