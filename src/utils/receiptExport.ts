import type { Language, ReceiptData, ReceiptLineItem } from '../types/jewellery';
import {
  bhoriPriceToGramPrice,
  calculateMetalPrice,
  formatBDT,
  formatDateTime,
  formatDecomposedWeight,
  formatNumberLocale,
  roundTo,
} from './weight';

export interface ComputedReceiptLine {
  item: ReceiptLineItem;
  metalAmount: number;
  chargesAmount: number;
  lineTotal: number;
}

export interface ReceiptTotals {
  lines: ComputedReceiptLine[];
  subtotal: number;
  vatAmount: number;
  discount: number;
  grandTotal: number;
  paidAmount: number;
  dueAmount: number;
  changeAmount: number;
  status: 'paid' | 'partial' | 'due';
}

export function generateMemoNumber(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = String(Math.floor(1000 + Math.random() * 9000));
  return `INV-${y}${m}${d}-${rand}`;
}

export function calculateReceiptTotals(data: ReceiptData): ReceiptTotals {
  const lines: ComputedReceiptLine[] = data.items.map((item) => {
    const safeGrams = Number.isFinite(item.weightGrams) && item.weightGrams > 0 ? item.weightGrams : 0;
    const safeRateBhori =
      Number.isFinite(item.ratePerBhori) && item.ratePerBhori > 0 ? item.ratePerBhori : 0;
    const rateGram = bhoriPriceToGramPrice(safeRateBhori);
    const metalAmount = calculateMetalPrice(safeGrams, rateGram);
    const making = Number.isFinite(item.makingCharge) && item.makingCharge > 0 ? item.makingCharge : 0;
    const other = Number.isFinite(item.otherCharge) && item.otherCharge > 0 ? item.otherCharge : 0;
    const chargesAmount = roundTo(making + other, 2);
    const lineTotal = roundTo(metalAmount + chargesAmount, 2);
    return {
      item,
      metalAmount,
      chargesAmount,
      lineTotal,
    };
  });

  const subtotal = roundTo(lines.reduce((sum, l) => sum + l.lineTotal, 0), 2);
  const safeVatPct = Number.isFinite(data.vatPercent) && data.vatPercent > 0 ? data.vatPercent : 0;
  const vatAmount = roundTo((subtotal * safeVatPct) / 100, 2);
  const discount = Number.isFinite(data.discount) && data.discount > 0 ? roundTo(data.discount, 2) : 0;
  const grandTotal = Math.max(0, roundTo(subtotal + vatAmount - discount, 2));
  const paidAmount =
    Number.isFinite(data.paidAmount) && data.paidAmount > 0 ? roundTo(data.paidAmount, 2) : 0;
  const dueAmount = Math.max(0, roundTo(grandTotal - paidAmount, 2));
  const changeAmount = paidAmount > grandTotal ? roundTo(paidAmount - grandTotal, 2) : 0;

  let status: 'paid' | 'partial' | 'due' = 'due';
  if (grandTotal > 0 && dueAmount === 0) {
    status = 'paid';
  } else if (paidAmount > 0 && dueAmount > 0) {
    status = 'partial';
  } else if (grandTotal === 0 && paidAmount === 0) {
    status = 'paid';
  }

  return {
    lines,
    subtotal,
    vatAmount,
    discount,
    grandTotal,
    paidAmount,
    dueAmount,
    changeAmount,
    status,
  };
}

export function getPaymentMethodLabel(method: ReceiptData['paymentMethod'], lang: Language): string {
  if (lang === 'bn') {
    switch (method) {
      case 'bkash':
        return 'বিকাশ (bKash)';
      case 'nagad':
        return 'নগদ (Nagad)';
      case 'bank':
        return 'ব্যাংক / কার্ড';
      default:
        return 'নগদ ক্যাশ';
    }
  }
  switch (method) {
    case 'bkash':
      return 'bKash';
    case 'nagad':
      return 'Nagad';
    case 'bank':
      return 'Bank / Card';
    default:
      return 'Cash';
  }
}

export function buildReceiptTextSummary(data: ReceiptData, lang: Language): string {
  const totals = calculateReceiptTotals(data);
  const shopName = data.shop.name.trim() || 'AURIX Commodity Calculator';
  const lines: string[] = [
    `=== ${shopName} ===`,
    ...(data.shop.phone.trim() ? [`${lang === 'bn' ? 'ফোন' : 'Phone'}: ${data.shop.phone.trim()}`] : []),
    ...(data.shop.address.trim()
      ? [`${lang === 'bn' ? 'ঠিকানা' : 'Address'}: ${data.shop.address.trim()}`]
      : []),
    `--------------------------------`,
    `${lang === 'bn' ? 'মেমো নং' : 'Memo No'}: ${data.memoNo}`,
    `${lang === 'bn' ? 'তারিখ' : 'Date'}: ${formatDateTime(data.issuedAt, lang)}`,
    `${lang === 'bn' ? 'ক্রেতা' : 'Customer'}: ${data.customer.name.trim() || (lang === 'bn' ? 'নগদ ক্রেতা' : 'Walk-in Customer')}`,
    ...(data.customer.phone.trim()
      ? [`${lang === 'bn' ? 'মোবাইল' : 'Mobile'}: ${data.customer.phone.trim()}`]
      : []),
    `--------------------------------`,
  ];

  totals.lines.forEach((line, idx) => {
    const label = line.item.description.trim() || line.item.gradeLabel || `#${idx + 1}`;
    const weightText =
      line.item.weightGrams > 0
        ? `${formatDecomposedWeight(line.item.weightGrams, lang)} (${formatNumberLocale(
            line.item.weightGrams,
            lang,
            3
          )} ${lang === 'bn' ? 'গ্রাম' : 'g'})`
        : '—';
    lines.push(`${idx + 1}. ${label}`);
    lines.push(
      `   ${lang === 'bn' ? 'ওজন' : 'Weight'}: ${weightText} | ${lang === 'bn' ? 'দর/ভরি' : 'Rate'}: ${formatBDT(
        line.item.ratePerBhori,
        lang
      )}`
    );
    if (line.chargesAmount > 0) {
      lines.push(
        `   ${lang === 'bn' ? 'মজুরি ও অন্যান্য' : 'Making & Extra'}: ${formatBDT(
          line.chargesAmount,
          lang
        )}`
      );
    }
    lines.push(`   ${lang === 'bn' ? 'মোট' : 'Amount'}: ${formatBDT(line.lineTotal, lang)}`);
  });

  lines.push(`--------------------------------`);
  lines.push(`${lang === 'bn' ? 'সাবটোটাল' : 'Subtotal'}: ${formatBDT(totals.subtotal, lang)}`);
  if (totals.vatAmount > 0) {
    lines.push(
      `${lang === 'bn' ? 'ভ্যাট' : 'VAT'} (${data.vatPercent}%): ${formatBDT(totals.vatAmount, lang)}`
    );
  }
  if (totals.discount > 0) {
    lines.push(`${lang === 'bn' ? 'ছাড়' : 'Discount'}: -${formatBDT(totals.discount, lang)}`);
  }
  lines.push(`${lang === 'bn' ? 'সর্বমোট' : 'Grand Total'}: ${formatBDT(totals.grandTotal, lang)}`);
  lines.push(`${lang === 'bn' ? 'জমা' : 'Paid'}: ${formatBDT(totals.paidAmount, lang)}`);
  if (totals.dueAmount > 0) {
    lines.push(`${lang === 'bn' ? 'বাকি' : 'Due'}: ${formatBDT(totals.dueAmount, lang)}`);
  }
  if (totals.changeAmount > 0) {
    lines.push(`${lang === 'bn' ? 'ফেরত' : 'Change'}: ${formatBDT(totals.changeAmount, lang)}`);
  }
  lines.push(
    `${lang === 'bn' ? 'পেমেন্ট মাধ্যম' : 'Payment'}: ${getPaymentMethodLabel(
      data.paymentMethod,
      lang
    )}`
  );
  if (data.note.trim()) {
    lines.push(`${lang === 'bn' ? 'নোট' : 'Note'}: ${data.note.trim()}`);
  }
  return lines.join('\n');
}

/**
 * Builds a valid single-page PDF 1.4 document embedding a baseline JPEG image.
 * Works 100% offline with zero external libraries while preserving browser-shaped Bengali typography.
 */
export function buildPdfFromJpegBytes(
  jpegBytes: Uint8Array,
  imgWidthPx: number,
  imgHeightPx: number
): Uint8Array {
  const pageWidthPt = 595.28; // A4 width in points
  const marginPt = 24;
  const drawWidthPt = pageWidthPt - marginPt * 2;
  const aspect = imgWidthPx > 0 ? imgHeightPx / imgWidthPx : 1.414;
  const drawHeightPt = roundTo(drawWidthPt * aspect, 2);
  const pageHeightPt = Math.max(841.89, roundTo(drawHeightPt + marginPt * 2, 2));
  const yBottomPt = roundTo(pageHeightPt - marginPt - drawHeightPt, 2);

  const enc = new TextEncoder();
  const chunks: Uint8Array[] = [];
  let byteLen = 0;

  const pushStr = (s: string) => {
    const b = enc.encode(s);
    chunks.push(b);
    byteLen += b.length;
  };
  const pushBytes = (b: Uint8Array) => {
    chunks.push(b);
    byteLen += b.length;
  };

  pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

  const offsets: number[] = [0];

  offsets.push(byteLen);
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  offsets.push(byteLen);
  pushStr('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

  offsets.push(byteLen);
  pushStr(
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidthPt} ${pageHeightPt}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`
  );

  offsets.push(byteLen);
  pushStr(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${Math.round(imgWidthPx)} /Height ${Math.round(
      imgHeightPx
    )} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${
      jpegBytes.length
    } >>\nstream\n`
  );
  pushBytes(jpegBytes);
  pushStr('\nendstream\nendobj\n');

  const contentStream = `q\n${drawWidthPt} 0 0 ${drawHeightPt} ${marginPt} ${yBottomPt} cm\n/Im0 Do\nQ\n`;
  offsets.push(byteLen);
  pushStr(`5 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`);

  const xrefOffset = byteLen;
  pushStr(`xref\n0 ${offsets.length}\n`);
  pushStr('0000000000 65535 f \n');
  for (let i = 1; i < offsets.length; i++) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);

  const out = new Uint8Array(byteLen);
  let cursor = 0;
  for (const chunk of chunks) {
    out.set(chunk, cursor);
    cursor += chunk.length;
  }
  return out;
}

function wrapCanvasText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const cleaned = text.trim();
  if (!cleaned) return ['—'];
  const paragraphs = cleaned.split(/\r?\n/);
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push('');
      continue;
    }
    let current = words[0];
    for (let i = 1; i < words.length; i++) {
      const candidate = `${current} ${words[i]}`;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
  }
  return lines;
}

function loadLogoImage(): Promise<HTMLImageElement | null> {
  if (typeof Image === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = '/icons/aurix-logo.jpg';
  });
}

export async function renderReceiptToCanvas(
  data: ReceiptData,
  lang: Language
): Promise<HTMLCanvasElement> {
  const width = 1240;
  const padX = 64;
  const contentW = width - padX * 2;
  const fontFamily =
    '"Noto Sans Bengali", "Hind Siliguri", "Inter", system-ui, -apple-system, sans-serif';

  const measureCanvas = document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d');
  if (!mCtx) {
    throw new Error('Canvas 2D context is not available');
  }

  const totals = calculateReceiptTotals(data);
  const logoImg = await loadLogoImage();

  // Compute dynamic row heights
  mCtx.font = `600 22px ${fontFamily}`;
  const colDescW = 360;
  const rowMetrics = totals.lines.map((line, idx) => {
    const title = line.item.description.trim() || line.item.gradeLabel || `#${idx + 1}`;
    const descLines = wrapCanvasText(mCtx, title, colDescW - 20);
    const weightMain =
      line.item.weightGrams > 0 ? formatDecomposedWeight(line.item.weightGrams, lang) : '—';
    const weightSub =
      line.item.weightGrams > 0
        ? `${formatNumberLocale(line.item.weightGrams, lang, 3)} ${lang === 'bn' ? 'গ্রাম' : 'g'}`
        : '';
    const subCount = line.item.gradeLabel && line.item.description.trim() ? 1 : 0;
    const h = Math.max(88, 28 + descLines.length * 28 + subCount * 24 + 16);
    return { line, descLines, weightMain, weightSub, height: h };
  });

  mCtx.font = `400 21px ${fontFamily}`;
  const noteLines = data.note.trim() ? wrapCanvasText(mCtx, data.note.trim(), contentW - 48) : [];

  const headerH = 210;
  const infoCardH = 188;
  const tableHeaderH = 54;
  const tableBodyH = Math.max(88, rowMetrics.reduce((s, r) => s + r.height, 0));
  const summaryRowsCount =
    3 + (totals.vatAmount > 0 ? 1 : 0) + (totals.discount > 0 ? 1 : 0) + (totals.dueAmount > 0 ? 1 : 0) + (totals.changeAmount > 0 ? 1 : 0);
  const totalsH = summaryRowsCount * 42 + 64;
  const noteH = noteLines.length > 0 ? 52 + noteLines.length * 28 + 24 : 0;
  const footerH = 170;
  const totalHeight =
    56 + headerH + 28 + infoCardH + 32 + tableHeaderH + tableBodyH + 32 + totalsH + (noteH ? noteH + 24 : 0) + footerH;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = totalHeight;
  const ctx = canvas.getContext('2d')!;

  // White paper background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, totalHeight);

  // Subtle outer frame
  ctx.strokeStyle = '#D4AF37';
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, width - 40, totalHeight - 40);

  // Top gold accent strip
  ctx.fillStyle = '#111116';
  ctx.fillRect(20, 20, width - 40, headerH);
  ctx.fillStyle = '#D4AF37';
  ctx.fillRect(20, 20 + headerH - 6, width - 40, 6);

  // Logo
  let textStartX = padX;
  if (logoImg) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(padX, 58, 108, 108, 18);
    ctx.clip();
    ctx.drawImage(logoImg, padX, 58, 108, 108);
    ctx.restore();
    ctx.strokeStyle = '#D4AF37';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(padX, 58, 108, 108, 18);
    ctx.stroke();
    textStartX = padX + 132;
  }

  const shopName = data.shop.name.trim() || 'AURIX Commodity Calculator';
  ctx.fillStyle = '#F8E7A6';
  ctx.font = `700 38px ${fontFamily}`;
  ctx.fillText(shopName, textStartX, 98);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = `500 21px ${fontFamily}`;
  if (data.shop.address.trim()) {
    ctx.fillText(data.shop.address.trim(), textStartX, 134);
  }
  if (data.shop.phone.trim()) {
    ctx.fillText(
      `${lang === 'bn' ? 'ফোন:' : 'Phone:'} ${data.shop.phone.trim()}`,
      textStartX,
      data.shop.address.trim() ? 166 : 136
    );
  }

  // Right side Receipt Badge
  ctx.textAlign = 'right';
  ctx.fillStyle = '#D4AF37';
  ctx.font = `700 30px ${fontFamily}`;
  ctx.fillText(lang === 'bn' ? 'বিক্রয় রিসিট / মেমো' : 'SALES RECEIPT / SLIP', width - padX, 92);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `600 22px ${fontFamily}`;
  ctx.fillText(
    `${lang === 'bn' ? 'মেমো নং:' : 'Memo:'} ${data.memoNo}`,
    width - padX,
    130
  );
  ctx.fillStyle = '#94A3B8';
  ctx.font = `500 19px ${fontFamily}`;
  ctx.fillText(formatDateTime(data.issuedAt, lang), width - padX, 162);
  ctx.textAlign = 'left';

  // Customer & Payment Info Cards
  let y = 20 + headerH + 28;
  const leftCardW = contentW * 0.58;
  const rightCardW = contentW - leftCardW - 24;

  ctx.fillStyle = '#F8FAFC';
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(padX, y, leftCardW, infoCardH, 16);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.roundRect(padX + leftCardW + 24, y, rightCardW, infoCardH, 16);
  ctx.fill();
  ctx.stroke();

  // Customer info
  ctx.fillStyle = '#8A6612';
  ctx.font = `700 20px ${fontFamily}`;
  ctx.fillText(lang === 'bn' ? 'ক্রেতার তথ্য' : 'CUSTOMER DETAILS', padX + 24, y + 38);

  ctx.fillStyle = '#0F172A';
  ctx.font = `700 25px ${fontFamily}`;
  ctx.fillText(
    data.customer.name.trim() || (lang === 'bn' ? 'নগদ ক্রেতা' : 'Walk-in Customer'),
    padX + 24,
    y + 78
  );

  ctx.fillStyle = '#334155';
  ctx.font = `500 21px ${fontFamily}`;
  ctx.fillText(
    `${lang === 'bn' ? 'মোবাইল:' : 'Phone:'} ${data.customer.phone.trim() || '—'}`,
    padX + 24,
    y + 116
  );
  ctx.fillText(
    `${lang === 'bn' ? 'ঠিকানা:' : 'Address:'} ${data.customer.address.trim() || '—'}`,
    padX + 24,
    y + 152
  );

  // Payment status box
  const rx = padX + leftCardW + 48;
  ctx.fillStyle = '#8A6612';
  ctx.font = `700 20px ${fontFamily}`;
  ctx.fillText(lang === 'bn' ? 'পেমেন্ট তথ্য' : 'PAYMENT INFO', rx, y + 38);

  ctx.fillStyle = '#334155';
  ctx.font = `500 21px ${fontFamily}`;
  ctx.fillText(
    `${lang === 'bn' ? 'মাধ্যম:' : 'Method:'} ${getPaymentMethodLabel(data.paymentMethod, lang)}`,
    rx,
    y + 82
  );

  const statusText =
    totals.status === 'paid'
      ? lang === 'bn'
        ? 'পরিশোধিত (PAID)'
        : 'PAID'
      : totals.status === 'partial'
        ? lang === 'bn'
          ? 'আংশিক পরিশোধ'
          : 'PARTIAL'
        : lang === 'bn'
          ? 'বাকি (DUE)'
          : 'DUE';
  const statusBg =
    totals.status === 'paid' ? '#DCFCE7' : totals.status === 'partial' ? '#FEF3C7' : '#FEE2E2';
  const statusFg =
    totals.status === 'paid' ? '#166534' : totals.status === 'partial' ? '#92400E' : '#991B1B';

  ctx.fillStyle = statusBg;
  ctx.beginPath();
  ctx.roundRect(rx, y + 106, 220, 44, 10);
  ctx.fill();
  ctx.fillStyle = statusFg;
  ctx.font = `700 21px ${fontFamily}`;
  ctx.fillText(statusText, rx + 18, y + 135);

  // Items Table
  y += infoCardH + 32;
  const colNoX = padX;
  const colNoW = 60;
  const colDescX = colNoX + colNoW;
  const colWeightX = colDescX + colDescW;
  const colWeightW = 240;
  const colRateX = colWeightX + colWeightW;
  const colRateW = 160;
  const colExtraX = colRateX + colRateW;
  const colExtraW = 140;
  const colTotalX = colExtraX + colExtraW;
  const colTotalW = contentW - (colNoW + colDescW + colWeightW + colRateW + colExtraW);

  ctx.fillStyle = '#18181F';
  ctx.beginPath();
  ctx.roundRect(padX, y, contentW, tableHeaderH, [12, 12, 0, 0]);
  ctx.fill();

  ctx.fillStyle = '#F8E7A6';
  ctx.font = `700 20px ${fontFamily}`;
  ctx.fillText('#', colNoX + 20, y + 34);
  ctx.fillText(lang === 'bn' ? 'বিবরণ' : 'Item', colDescX + 12, y + 34);
  ctx.fillText(lang === 'bn' ? 'ওজন' : 'Weight', colWeightX + 12, y + 34);
  ctx.textAlign = 'right';
  ctx.fillText(lang === 'bn' ? 'দর / ভরি' : 'Rate/Bhori', colRateX + colRateW - 12, y + 34);
  ctx.fillText(lang === 'bn' ? 'মজুরি' : 'Charges', colExtraX + colExtraW - 12, y + 34);
  ctx.fillText(lang === 'bn' ? 'মোট (৳)' : 'Amount', colTotalX + colTotalW - 16, y + 34);
  ctx.textAlign = 'left';

  y += tableHeaderH;

  if (rowMetrics.length === 0) {
    ctx.strokeStyle = '#CBD5E1';
    ctx.strokeRect(padX, y, contentW, 88);
    ctx.fillStyle = '#64748B';
    ctx.font = `500 21px ${fontFamily}`;
    ctx.fillText(lang === 'bn' ? 'কোনো আইটেম যোগ করা হয়নি' : 'No items added', padX + 24, y + 52);
    y += 88;
  } else {
    rowMetrics.forEach((rm, idx) => {
      ctx.fillStyle = idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC';
      ctx.fillRect(padX, y, contentW, rm.height);
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(padX, y, contentW, rm.height);

      ctx.fillStyle = '#475569';
      ctx.font = `600 21px ${fontFamily}`;
      ctx.fillText(String(idx + 1), colNoX + 20, y + 38);

      ctx.fillStyle = '#0F172A';
      ctx.font = `600 22px ${fontFamily}`;
      rm.descLines.forEach((dl, lIdx) => {
        ctx.fillText(dl, colDescX + 12, y + 38 + lIdx * 28);
      });
      if (rm.line.item.gradeLabel && rm.line.item.description.trim()) {
        ctx.fillStyle = '#64748B';
        ctx.font = `500 18px ${fontFamily}`;
        ctx.fillText(
          rm.line.item.gradeLabel,
          colDescX + 12,
          y + 38 + rm.descLines.length * 28
        );
      }

      ctx.fillStyle = '#0F172A';
      ctx.font = `600 20px ${fontFamily}`;
      ctx.fillText(rm.weightMain, colWeightX + 12, y + 38);
      if (rm.weightSub) {
        ctx.fillStyle = '#64748B';
        ctx.font = `500 18px ${fontFamily}`;
        ctx.fillText(rm.weightSub, colWeightX + 12, y + 66);
      }

      ctx.textAlign = 'right';
      ctx.fillStyle = '#334155';
      ctx.font = `500 20px ${fontFamily}`;
      ctx.fillText(formatBDT(rm.line.item.ratePerBhori, lang), colRateX + colRateW - 12, y + 38);
      ctx.fillText(formatBDT(rm.line.chargesAmount, lang), colExtraX + colExtraW - 12, y + 38);

      ctx.fillStyle = '#0F172A';
      ctx.font = `700 22px ${fontFamily}`;
      ctx.fillText(formatBDT(rm.line.lineTotal, lang), colTotalX + colTotalW - 16, y + 38);
      ctx.textAlign = 'left';

      y += rm.height;
    });
  }

  // Totals Summary Box (right aligned)
  y += 32;
  const sumW = 470;
  const sumX = width - padX - sumW;
  ctx.fillStyle = '#F8FAFC';
  ctx.strokeStyle = '#D4AF37';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(sumX, y, sumW, totalsH, 16);
  ctx.fill();
  ctx.stroke();

  let sy = y + 40;
  const drawSumRow = (label: string, value: string, bold = false, color = '#0F172A') => {
    ctx.fillStyle = bold ? color : '#475569';
    ctx.font = `${bold ? 700 : 500} ${bold ? 24 : 21}px ${fontFamily}`;
    ctx.fillText(label, sumX + 24, sy);
    ctx.textAlign = 'right';
    ctx.fillStyle = color;
    ctx.font = `700 ${bold ? 25 : 21}px ${fontFamily}`;
    ctx.fillText(value, sumX + sumW - 24, sy);
    ctx.textAlign = 'left';
    sy += 42;
  };

  drawSumRow(lang === 'bn' ? 'সাবটোটাল' : 'Subtotal', formatBDT(totals.subtotal, lang));
  if (totals.vatAmount > 0) {
    drawSumRow(
      `${lang === 'bn' ? 'ভ্যাট' : 'VAT'} (${data.vatPercent}%)`,
      formatBDT(totals.vatAmount, lang)
    );
  }
  if (totals.discount > 0) {
    drawSumRow(
      lang === 'bn' ? 'ছাড়' : 'Discount',
      `-${formatBDT(totals.discount, lang)}`,
      false,
      '#B45309'
    );
  }
  ctx.strokeStyle = '#CBD5E1';
  ctx.beginPath();
  ctx.moveTo(sumX + 20, sy - 22);
  ctx.lineTo(sumX + sumW - 20, sy - 22);
  ctx.stroke();

  drawSumRow(
    lang === 'bn' ? 'সর্বমোট' : 'Grand Total',
    formatBDT(totals.grandTotal, lang),
    true,
    '#0F172A'
  );
  drawSumRow(
    lang === 'bn' ? 'জমা / পরিশোধ' : 'Paid Amount',
    formatBDT(totals.paidAmount, lang),
    false,
    '#166534'
  );
  if (totals.dueAmount > 0) {
    drawSumRow(
      lang === 'bn' ? 'বাকি' : 'Balance Due',
      formatBDT(totals.dueAmount, lang),
      true,
      '#B91C1C'
    );
  }
  if (totals.changeAmount > 0) {
    drawSumRow(
      lang === 'bn' ? 'ফেরত' : 'Change',
      formatBDT(totals.changeAmount, lang),
      false,
      '#0369A1'
    );
  }

  y += totalsH;

  // Note / Warranty Box
  if (noteLines.length > 0) {
    y += 24;
    ctx.fillStyle = '#FFFBEB';
    ctx.strokeStyle = '#FDE68A';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(padX, y, contentW, noteH, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#92400E';
    ctx.font = `700 20px ${fontFamily}`;
    ctx.fillText(lang === 'bn' ? 'নোট / ওয়ারেন্টি:' : 'Notes / Warranty:', padX + 24, y + 36);

    ctx.fillStyle = '#334155';
    ctx.font = `400 21px ${fontFamily}`;
    noteLines.forEach((nl, i) => {
      ctx.fillText(nl, padX + 24, y + 68 + i * 28);
    });
    y += noteH;
  }

  // Signature Footer
  const sigY = y + 96;
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padX, sigY);
  ctx.lineTo(padX + 260, sigY);
  ctx.moveTo(width - padX - 260, sigY);
  ctx.lineTo(width - padX, sigY);
  ctx.stroke();

  ctx.fillStyle = '#475569';
  ctx.font = `600 20px ${fontFamily}`;
  ctx.fillText(lang === 'bn' ? 'ক্রেতার স্বাক্ষর' : 'Customer Signature', padX + 45, sigY + 30);
  ctx.textAlign = 'right';
  ctx.fillText(
    lang === 'bn' ? 'বিক্রেতার স্বাক্ষর' : 'Authorized Signature',
    width - padX - 35,
    sigY + 30
  );
  ctx.textAlign = 'left';

  ctx.fillStyle = '#94A3B8';
  ctx.font = `500 17px ${fontFamily}`;
  ctx.textAlign = 'center';
  ctx.fillText(
    lang === 'bn'
      ? 'AURIX Commodity Calculator দ্বারা তৈরি ডিজিটাল মেমো'
      : 'Generated with AURIX Commodity Calculator',
    width / 2,
    totalHeight - 36
  );
  ctx.textAlign = 'left';

  return canvas;
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadReceiptPng(data: ReceiptData, lang: Language): Promise<void> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }
  const canvas = await renderReceiptToCanvas(data, lang);
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG export failed'))), 'image/png');
  });
  const safeMemo = data.memoNo.replace(/[^a-zA-Z0-9_-]/g, '_');
  triggerBlobDownload(blob, `AURIX-Slip-${safeMemo}.png`);
}

export async function downloadReceiptPdf(data: ReceiptData, lang: Language): Promise<void> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }
  const canvas = await renderReceiptToCanvas(data, lang);
  const jpegBlob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('PDF canvas export failed'))),
      'image/jpeg',
      0.95
    );
  });
  const jpegBytes = new Uint8Array(await jpegBlob.arrayBuffer());
  const pdfBytes = buildPdfFromJpegBytes(jpegBytes, canvas.width, canvas.height);
  const pdfCopy = new Uint8Array(pdfBytes.length);
  pdfCopy.set(pdfBytes);
  const pdfBlob = new Blob([pdfCopy.buffer], { type: 'application/pdf' });
  const safeMemo = data.memoNo.replace(/[^a-zA-Z0-9_-]/g, '_');
  triggerBlobDownload(pdfBlob, `AURIX-Receipt-${safeMemo}.pdf`);
}
