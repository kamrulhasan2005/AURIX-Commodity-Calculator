import { describe, expect, it } from 'vitest';
import type { ReceiptData } from '../types/jewellery';
import {
  buildPdfFromJpegBytes,
  buildReceiptTextSummary,
  calculateReceiptTotals,
} from './receiptExport';

const SAMPLE_RECEIPT: ReceiptData = {
  memoNo: 'INV-20261203-1001',
  issuedAt: '2026-12-03T10:00:00.000Z',
  shop: {
    name: 'AURIX Jewellery',
    phone: '01700000000',
    address: 'Baitul Mukarram, Dhaka',
  },
  customer: {
    name: 'Rahim Uddin',
    phone: '01811111111',
    address: 'Dhanmondi, Dhaka',
  },
  items: [
    {
      id: 'item-1',
      description: '22K Gold Ring',
      metal: 'gold',
      gradeId: '22K',
      gradeLabel: '22K Gold',
      weightGrams: 11.664, // exactly 1 bhori
      ratePerBhori: 202603.68,
      makingCharge: 3000,
      otherCharge: 500,
    },
  ],
  vatPercent: 5,
  discount: 1000,
  paidAmount: 150000,
  paymentMethod: 'cash',
  note: 'Hallmark verified',
};

describe('Receipt calculations & PDF builder', () => {
  it('calculates line totals, VAT, discount, grand total, and due accurately', () => {
    const totals = calculateReceiptTotals(SAMPLE_RECEIPT);
    expect(totals.lines).toHaveLength(1);
    expect(totals.lines[0].metalAmount).toBeCloseTo(202603.68, 1);
    expect(totals.lines[0].chargesAmount).toBe(3500);
    expect(totals.lines[0].lineTotal).toBeCloseTo(206103.68, 1);
    expect(totals.subtotal).toBeCloseTo(206103.68, 1);
    expect(totals.vatAmount).toBeCloseTo(10305.18, 1);
    expect(totals.grandTotal).toBeCloseTo(215408.86, 1);
    expect(totals.dueAmount).toBeCloseTo(65408.86, 1);
    expect(totals.status).toBe('partial');
  });

  it('builds a valid PDF 1.4 binary with xref table and embedded JPEG stream', () => {
    const fakeJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0xff, 0xd9]);
    const pdf = buildPdfFromJpegBytes(fakeJpeg, 1240, 1754);
    const text = new TextDecoder('latin1').decode(pdf);

    expect(text.startsWith('%PDF-1.4\n')).toBe(true);
    expect(text).toContain('/Subtype /Image');
    expect(text).toContain('/Filter /DCTDecode');
    expect(text).toContain('/Width 1240 /Height 1754');
    expect(text).toContain('xref\n0 6\n');
    expect(text.endsWith('%%EOF')).toBe(true);
  });

  it('formats a readable bilingual text summary for WhatsApp/copy', () => {
    const enSummary = buildReceiptTextSummary(SAMPLE_RECEIPT, 'en');
    expect(enSummary).toContain('AURIX Jewellery');
    expect(enSummary).toContain('INV-20261203-1001');
    expect(enSummary).toContain('Rahim Uddin');
    expect(enSummary).toContain('22K Gold Ring');

    const bnSummary = buildReceiptTextSummary(SAMPLE_RECEIPT, 'bn');
    expect(bnSummary).toContain('মেমো নং: INV-20261203-1001');
    expect(bnSummary).toContain('ক্রেতা: Rahim Uddin');
  });
});
