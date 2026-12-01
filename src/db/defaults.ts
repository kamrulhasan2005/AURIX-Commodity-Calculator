import type { AppSettings, GoldPriceItem, SilverGradeItem, StockEntry } from '../types/jewellery';

export const DEFAULT_GOLD_PRICES: GoldPriceItem[] = [
  {
    id: '24K',
    nameEn: '24K Gold',
    nameBn: '২৪ ক্যারেট সোনা',
    purityLabel: '99.9%',
    pricePerBhori: 0,
    pricePerGram: 0,
    updatedAt: null,
  },
  {
    id: '22K',
    nameEn: '22K Gold',
    nameBn: '২২ ক্যারেট সোনা',
    purityLabel: '91.6%',
    pricePerBhori: 0,
    pricePerGram: 0,
    updatedAt: null,
  },
  {
    id: '21K',
    nameEn: '21K Gold',
    nameBn: '২১ ক্যারেট সোনা',
    purityLabel: '87.5%',
    pricePerBhori: 0,
    pricePerGram: 0,
    updatedAt: null,
  },
  {
    id: '18K',
    nameEn: '18K Gold',
    nameBn: '১৮ ক্যারেট সোনা',
    purityLabel: '75.0%',
    pricePerBhori: 0,
    pricePerGram: 0,
    updatedAt: null,
  },
  {
    id: 'sanatan',
    nameEn: 'Sanatan Gold',
    nameBn: 'সনাতন সোনা',
    purityLabel: 'Traditional',
    pricePerBhori: 0,
    pricePerGram: 0,
    updatedAt: null,
  },
];

export const DEFAULT_SILVER_PRICES: SilverGradeItem[] = [
  {
    id: 'silver-22k',
    nameEn: '22K Silver',
    nameBn: '২২ ক্যারেট রুপা',
    isCustom: false,
    pricePerBhori: 0,
    pricePerGram: 0,
    updatedAt: null,
  },
  {
    id: 'silver-21k',
    nameEn: '21K Silver',
    nameBn: '২১ ক্যারেট রুপা',
    isCustom: false,
    pricePerBhori: 0,
    pricePerGram: 0,
    updatedAt: null,
  },
  {
    id: 'silver-18k',
    nameEn: '18K Silver',
    nameBn: '১৮ ক্যারেট রুপা',
    isCustom: false,
    pricePerBhori: 0,
    pricePerGram: 0,
    updatedAt: null,
  },
  {
    id: 'silver-sanatan',
    nameEn: 'Sanatan Silver',
    nameBn: 'সনাতন রুপা',
    isCustom: false,
    pricePerBhori: 0,
    pricePerGram: 0,
    updatedAt: null,
  },
];

export const DEFAULT_SETTINGS: AppSettings = {
  language: 'bn',
  defaultWeightUnit: 'bhori',
  accentTheme: 'royal-gold',
  currencyCode: 'BDT',
  currencySymbol: '৳',
  financialNotes: '',
  usdToBdtRate: 0,
  usdRateUpdatedAt: null,
  goldOzUsd: 0,
  silverOzUsd: 0,
  ozUpdatedAt: null,
  crudeOilBarrelUsd: 0,
  crudeOilUpdatedAt: null,
};

export function buildDefaultStockEntries(
  goldPrices: GoldPriceItem[] = DEFAULT_GOLD_PRICES,
  silverPrices: SilverGradeItem[] = DEFAULT_SILVER_PRICES
): StockEntry[] {
  return [
    ...goldPrices.map((g) => ({
      gradeId: g.id,
      metal: 'gold' as const,
      weightGrams: 0,
      updatedAt: null,
    })),
    ...silverPrices.map((s) => ({
      gradeId: s.id,
      metal: 'silver' as const,
      weightGrams: 0,
      updatedAt: null,
    })),
  ];
}
