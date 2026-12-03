import { describe, expect, it } from 'vitest';
import { DEFAULT_GOLD_PRICES, DEFAULT_SETTINGS, DEFAULT_SILVER_PRICES } from '../db/defaults';
import { normalizeDigits, solveLocalAiQuery, type AiQueryContext } from './aiAssistant';

function makeContext(): AiQueryContext {
  const goldPrices = DEFAULT_GOLD_PRICES.map((g) =>
    g.id === '22K'
      ? { ...g, pricePerGram: 17370, pricePerBhori: 202603.68, updatedAt: '2026-12-03T00:00:00Z' }
      : g
  );
  const silverPrices = DEFAULT_SILVER_PRICES.map((s) =>
    s.id === 'silver-22k'
      ? { ...s, pricePerGram: 275, pricePerBhori: 3207.6, updatedAt: '2026-12-03T00:00:00Z' }
      : s
  );
  return {
    lang: 'bn',
    goldPrices,
    silverPrices,
    stock: [{ gradeId: '22K', metal: 'gold', weightGrams: 23.328, updatedAt: null }],
    history: [],
    expenses: [{ id: 'e1', title: 'Rent', amount: 5000, date: '2026-12-03', note: '' }],
    settings: {
      ...DEFAULT_SETTINGS,
      usdToBdtRate: 125,
      goldOzUsd: 3679.4,
      silverOzUsd: 45.59,
      crudeOilBarrelUsd: 86.17,
    },
    bajusRateDate: '2-Dec-2026',
  };
}

describe('AURIX AI Assistant local solver', () => {
  it('normalizes Bengali digits to ASCII digits', () => {
    expect(normalizeDigits('২ ভরি ৪ আনা ২২K')).toBe('2 ভরি 4 আনা 22K');
  });

  it('answers live 22K gold price queries and calculates weight prices accurately', () => {
    const ctx = makeContext();
    const rateRes = solveLocalAiQuery('আজকের সোনার দাম কত?', ctx);
    expect(rateRes.handledLocally).toBe(true);
    expect(rateRes.reply).toContain('2-Dec-2026');

    const calcRes = solveLocalAiQuery('২ ভরি ২২ ক্যারেট সোনার দাম কত?', { ...ctx, lang: 'en' });
    expect(calcRes.handledLocally).toBe(true);
    expect(calcRes.reply).toContain('405,207.36');
    expect(calcRes.actions[0]?.type).toBe('create-receipt');
  });

  it('creates a pre-filled receipt draft from natural language customer + item details', () => {
    const ctx = makeContext();
    const res = solveLocalAiQuery(
      'করিম উদ্দিন, 01711223344, ১ ভরি ২২ ক্যারেট সোনা, মজুরি ৩০০০ টাকা স্লিপ বানাও',
      ctx
    );
    expect(res.handledLocally).toBe(true);
    const receiptAction = res.actions.find((a) => a.type === 'create-receipt');
    expect(receiptAction).toBeDefined();
    if (receiptAction && receiptAction.type === 'create-receipt') {
      expect(receiptAction.draft.customer?.name).toBe('করিম উদ্দিন');
      expect(receiptAction.draft.customer?.phone).toBe('01711223344');
      expect(receiptAction.draft.item?.makingCharge).toBe(3000);
      expect(receiptAction.draft.item?.weightGrams).toBeCloseTo(11.664, 3);
    }
  });

  it('converts USD to BDT and summarizes stock', () => {
    const ctx = makeContext();
    const usdRes = solveLocalAiQuery('100 dollar koto taka?', { ...ctx, lang: 'en' });
    expect(usdRes.reply).toContain('12,500');

    const stockRes = solveLocalAiQuery('আমার মোট স্টক কত?', ctx);
    expect(stockRes.handledLocally).toBe(true);
    expect(stockRes.actions[0]?.type).toBe('navigate');
  });
});
