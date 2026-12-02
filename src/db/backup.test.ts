import { describe, expect, it } from 'vitest';
import { createBackupPayload, validateBackupJson } from './backup';
import {
  DEFAULT_GOLD_PRICES,
  DEFAULT_SETTINGS,
  DEFAULT_SILVER_PRICES,
  buildDefaultStockEntries,
} from './defaults';

describe('JSON Backup & Validation', () => {
  it('validates a legitimate AURIX Commodity Calculator backup payload including custom silver grades & history', () => {
    const payload = createBackupPayload({
      goldPrices: DEFAULT_GOLD_PRICES,
      silverPrices: [
        ...DEFAULT_SILVER_PRICES,
        {
          id: 'silver-custom-1',
          nameEn: '18K Silver',
          nameBn: '১৮ ক্যারেট রুপা',
          isCustom: true,
          pricePerBhori: 2100,
          pricePerGram: 180.0412,
          updatedAt: '2026-12-01T10:00:00.000Z',
        },
      ],
      stock: buildDefaultStockEntries(),
      expenses: [
        {
          id: 'exp_1',
          title: 'Electricity',
          amount: 1200,
          date: '2026-12-01',
          note: '',
        },
      ],
      history: [
        {
          id: 'calc_1',
          fingerprint: 'gold|22K|11.664|10000|116640|',
          createdAt: '2026-12-01T10:00:00.000Z',
          metal: 'gold',
          gradeId: '22K',
          gradeLabelEn: '22K Gold',
          gradeLabelBn: '২২ ক্যারেট সোনা',
          inputWeightText: '1 Bhori',
          weightGrams: 11.664,
          ratePerGram: 10000,
          ratePerBhori: 116640,
          totalAmount: 116640,
        },
      ],
      settings: { ...DEFAULT_SETTINGS, language: 'en' },
    });

    const result = validateBackupJson(JSON.stringify(payload));
    expect(result.valid).toBe(true);
    expect(result.payload?.appName).toBe('AURIX Commodity Calculator');
    expect(result.payload?.data.goldPrices).toHaveLength(5);
    expect(result.payload?.data.silverPrices).toHaveLength(5);
    expect(result.payload?.data.history).toHaveLength(1);
    expect(result.payload?.data.expenses).toHaveLength(1);
    expect(result.payload?.data.settings.language).toBe('en');
  });

  it('rejects malformed JSON and wrong application payloads', () => {
    expect(validateBackupJson('{not-json').valid).toBe(false);
    expect(validateBackupJson(JSON.stringify({ appName: 'Other App', schemaVersion: 1 })).valid).toBe(
      false
    );
  });

  it('rejects negative prices or corrupted stock arrays', () => {
    const payload = createBackupPayload({
      goldPrices: [{ ...DEFAULT_GOLD_PRICES[0], pricePerBhori: -50 }],
      silverPrices: DEFAULT_SILVER_PRICES,
      stock: buildDefaultStockEntries(),
      expenses: [],
      history: [],
      settings: DEFAULT_SETTINGS,
    });
    expect(validateBackupJson(JSON.stringify(payload)).valid).toBe(false);
  });
});
