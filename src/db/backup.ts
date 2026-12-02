import type {
  AppSettings,
  BackupDataBundle,
  BackupPayload,
  CalculationHistoryRecord,
  GoldPriceItem,
  ManualExpense,
  SilverGradeItem,
  StockEntry,
} from '../types/jewellery';
import { DEFAULT_GOLD_PRICES, DEFAULT_SETTINGS, DEFAULT_SILVER_PRICES } from './defaults';

export interface BackupValidationResult {
  valid: boolean;
  error?: string;
  payload?: BackupPayload;
}

export function createBackupPayload(bundle: BackupDataBundle): BackupPayload {
  return {
    appName: 'AURIX Commodity Calculator',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    data: bundle,
  };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteNonNeg(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function validateGoldPrices(items: unknown): items is GoldPriceItem[] {
  if (!Array.isArray(items) || items.length === 0) return false;
  return items.every(
    (item) =>
      isObject(item) &&
      typeof item.id === 'string' &&
      typeof item.nameEn === 'string' &&
      typeof item.nameBn === 'string' &&
      isFiniteNonNeg(item.pricePerBhori) &&
      isFiniteNonNeg(item.pricePerGram) &&
      (item.updatedAt === null || typeof item.updatedAt === 'string')
  );
}

function validateSilverPrices(items: unknown): items is SilverGradeItem[] {
  if (!Array.isArray(items)) return false;
  return items.every(
    (item) =>
      isObject(item) &&
      typeof item.id === 'string' &&
      typeof item.nameEn === 'string' &&
      typeof item.nameBn === 'string' &&
      typeof item.isCustom === 'boolean' &&
      isFiniteNonNeg(item.pricePerBhori) &&
      isFiniteNonNeg(item.pricePerGram) &&
      (item.updatedAt === null || typeof item.updatedAt === 'string')
  );
}

function validateStock(items: unknown): items is StockEntry[] {
  if (!Array.isArray(items)) return false;
  return items.every(
    (item) =>
      isObject(item) &&
      typeof item.gradeId === 'string' &&
      (item.metal === 'gold' || item.metal === 'silver') &&
      isFiniteNonNeg(item.weightGrams) &&
      (item.updatedAt === null || typeof item.updatedAt === 'string')
  );
}

function validateExpenses(items: unknown): items is ManualExpense[] {
  if (!Array.isArray(items)) return false;
  return items.every(
    (item) =>
      isObject(item) &&
      typeof item.id === 'string' &&
      typeof item.title === 'string' &&
      isFiniteNonNeg(item.amount) &&
      typeof item.date === 'string'
  );
}

function validateHistory(items: unknown): items is CalculationHistoryRecord[] {
  if (!Array.isArray(items)) return false;
  return items.every(
    (item) =>
      isObject(item) &&
      typeof item.id === 'string' &&
      typeof item.createdAt === 'string' &&
      (item.metal === 'gold' || item.metal === 'silver') &&
      typeof item.gradeId === 'string' &&
      isFiniteNonNeg(item.weightGrams) &&
      isFiniteNonNeg(item.totalAmount)
  );
}

function normalizeSettings(raw: unknown): AppSettings {
  if (!isObject(raw)) return { ...DEFAULT_SETTINGS };
  return {
    language: raw.language === 'en' ? 'en' : 'bn',
    defaultWeightUnit:
      raw.defaultWeightUnit === 'bhori' ||
      raw.defaultWeightUnit === 'ana' ||
      raw.defaultWeightUnit === 'roti' ||
      raw.defaultWeightUnit === 'point' ||
      raw.defaultWeightUnit === 'gram'
        ? raw.defaultWeightUnit
        : 'bhori',
    accentTheme: raw.accentTheme === 'champagne-gold' ? 'champagne-gold' : 'royal-gold',
    currencyCode: 'BDT',
    currencySymbol: '৳',
    financialNotes: typeof raw.financialNotes === 'string' ? raw.financialNotes : '',
    usdToBdtRate: isFiniteNonNeg(raw.usdToBdtRate) ? raw.usdToBdtRate : 0,
    usdRateUpdatedAt: typeof raw.usdRateUpdatedAt === 'string' ? raw.usdRateUpdatedAt : null,
    goldOzUsd: isFiniteNonNeg(raw.goldOzUsd) ? raw.goldOzUsd : 0,
    silverOzUsd: isFiniteNonNeg(raw.silverOzUsd) ? raw.silverOzUsd : 0,
    ozUpdatedAt: typeof raw.ozUpdatedAt === 'string' ? raw.ozUpdatedAt : null,
    crudeOilBarrelUsd: isFiniteNonNeg(raw.crudeOilBarrelUsd) ? raw.crudeOilBarrelUsd : 0,
    crudeOilUpdatedAt: typeof raw.crudeOilUpdatedAt === 'string' ? raw.crudeOilUpdatedAt : null,
  };
}

export function validateBackupJson(rawText: string): BackupValidationResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { valid: false, error: 'INVALID_JSON' };
  }

  if (!isObject(parsed)) {
    return { valid: false, error: 'INVALID_STRUCTURE' };
  }

  if (parsed.appName !== 'AURIX Commodity Calculator' && parsed.appName !== 'Fahad Jewellery') {
    return { valid: false, error: 'WRONG_APP' };
  }

  if (parsed.schemaVersion !== 1 || !isObject(parsed.data)) {
    return { valid: false, error: 'UNSUPPORTED_VERSION' };
  }

  const data = parsed.data;
  if (!validateGoldPrices(data.goldPrices)) {
    return { valid: false, error: 'INVALID_GOLD_PRICES' };
  }
  if (!validateSilverPrices(data.silverPrices)) {
    return { valid: false, error: 'INVALID_SILVER_PRICES' };
  }
  if (!validateStock(data.stock)) {
    return { valid: false, error: 'INVALID_STOCK' };
  }
  if (!validateHistory(data.history)) {
    return { valid: false, error: 'INVALID_HISTORY' };
  }
  const expensesValid = data.expenses === undefined ? true : validateExpenses(data.expenses);
  if (!expensesValid) {
    return { valid: false, error: 'INVALID_EXPENSES' };
  }

  // Ensure all required default gold grades are present if backup came from older build
  const mergedGold = DEFAULT_GOLD_PRICES.map((def) => {
    const found = (data.goldPrices as GoldPriceItem[]).find((g) => g.id === def.id);
    return found ? { ...def, ...found } : def;
  });

  const payload: BackupPayload = {
    appName: 'AURIX Commodity Calculator',
    schemaVersion: 1,
    exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : new Date().toISOString(),
    data: {
      goldPrices: mergedGold,
      silverPrices:
        (data.silverPrices as SilverGradeItem[]).length > 0
          ? (data.silverPrices as SilverGradeItem[])
          : [...DEFAULT_SILVER_PRICES],
      stock: data.stock as StockEntry[],
      expenses: Array.isArray(data.expenses) ? (data.expenses as ManualExpense[]) : [],
      history: (data.history as CalculationHistoryRecord[]).map((h) => ({
        ...h,
        fingerprint: h.fingerprint || `${h.metal}|${h.gradeId}|${h.weightGrams}|${h.totalAmount}`,
        gradeLabelEn: h.gradeLabelEn || h.gradeId,
        gradeLabelBn: h.gradeLabelBn || h.gradeId,
        inputWeightText: h.inputWeightText || `${h.weightGrams} g`,
        ratePerGram: typeof h.ratePerGram === 'number' ? h.ratePerGram : 0,
        ratePerBhori: typeof h.ratePerBhori === 'number' ? h.ratePerBhori : 0,
      })),
      settings: normalizeSettings(data.settings),
    },
  };

  return { valid: true, payload };
}
