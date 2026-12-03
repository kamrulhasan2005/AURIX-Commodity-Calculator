import type {
  AppSettings,
  CalculationHistoryRecord,
  GoldPriceItem,
  Language,
  ManualExpense,
  NavSection,
  ReceiptDraftPayload,
  ReceiptLineItem,
  SilverGradeItem,
  StockEntry,
} from '../types/jewellery';
import {
  calculateMetalPrice,
  componentsToGrams,
  convertAllFromGrams,
  formatBDT,
  formatDecomposedWeight,
  formatNumberLocale,
  formatUSD,
  roundTo,
  unitToGrams,
} from './weight';

const LITERS_PER_BARREL = 158.9873;

export type AiAction =
  | {
      type: 'create-receipt';
      labelBn: string;
      labelEn: string;
      draft: ReceiptDraftPayload;
    }
  | {
      type: 'navigate';
      labelBn: string;
      labelEn: string;
      section: NavSection;
    }
  | {
      type: 'refresh-prices';
      labelBn: string;
      labelEn: string;
    };

export interface AiQueryContext {
  lang: Language;
  goldPrices: GoldPriceItem[];
  silverPrices: SilverGradeItem[];
  stock: StockEntry[];
  history: CalculationHistoryRecord[];
  expenses: ManualExpense[];
  settings: AppSettings;
  bajusRateDate: string | null;
}

export interface AiSolveResult {
  reply: string;
  handledLocally: boolean;
  actions: AiAction[];
}

const BN_DIGIT_MAP: Record<string, string> = {
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
};

export function normalizeDigits(input: string): string {
  return input.replace(/[০-৯]/g, (ch) => BN_DIGIT_MAP[ch] ?? ch);
}

function extractWeightGrams(normalized: string): {
  grams: number;
  hasWeight: boolean;
} {
  const bhoriMatch = normalized.match(/(\d+(?:\.\d+)?)\s*(?:bhori|vori|ভরি)/i);
  const anaMatch = normalized.match(/(\d+(?:\.\d+)?)\s*(?:ana|আনা)/i);
  const rotiMatch = normalized.match(/(\d+(?:\.\d+)?)\s*(?:roti|rati|রতি)/i);
  const pointMatch = normalized.match(/(\d+(?:\.\d+)?)\s*(?:point|পয়েন্ট|পয়েন্ট)/i);
  const gramMatch = normalized.match(/(\d+(?:\.\d+)?)\s*(?:grams?|gm|g|গ্রাম)/i);

  const bhori = bhoriMatch ? Number(bhoriMatch[1]) : 0;
  const ana = anaMatch ? Number(anaMatch[1]) : 0;
  const roti = rotiMatch ? Number(rotiMatch[1]) : 0;
  const point = pointMatch ? Number(pointMatch[1]) : 0;
  const gram = gramMatch ? Number(gramMatch[1]) : 0;

  if (bhori > 0 || ana > 0 || roti > 0 || point > 0 || gram > 0) {
    return {
      grams: componentsToGrams({ bhori, ana, roti, point, gram }),
      hasWeight: true,
    };
  }
  return { grams: 0, hasWeight: false };
}

function detectGoldGradeId(normalized: string): string {
  if (/(?:^|\s)24\s*k|24\s*karat|২৪/i.test(normalized)) return '24K';
  if (/(?:^|\s)21\s*k|21\s*karat|২১/i.test(normalized)) return '21K';
  if (/(?:^|\s)18\s*k|18\s*karat|১৮/i.test(normalized)) return '18K';
  if (/sanatan|traditional|সনাতন/i.test(normalized)) return 'sanatan';
  return '22K';
}

function detectSilverGradeId(normalized: string): string {
  if (/(?:^|\s)21\s*k|21\s*karat|২১/i.test(normalized)) return 'silver-21k';
  if (/(?:^|\s)18\s*k|18\s*karat|১৮/i.test(normalized)) return 'silver-18k';
  if (/sanatan|traditional|সনাতন/i.test(normalized)) return 'silver-sanatan';
  return 'silver-22k';
}

function extractPhone(normalized: string): string {
  const m = normalized.match(/(?:\+?88)?(01[3-9]\d{8})/);
  return m ? m[1] : '';
}

function extractMakingCharge(normalized: string): number {
  const m = normalized.match(
    /(?:making|majuri|mojuri|মজুরি)\s*[:=-]?\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*(?:taka|tk|bdt|৳)?\s*(?:making|majuri|mojuri|মজুরি)/i
  );
  const raw = m?.[1] ?? m?.[2];
  const val = raw ? Number(raw) : 0;
  return Number.isFinite(val) && val > 0 ? val : 0;
}

function extractCustomerName(raw: string): string {
  const named = raw.match(/(?:name|customer|ক্রেতা|নাম)\s*[:=-]\s*([^\n,;]+)/i);
  if (named?.[1]) return named[1].trim();

  // Check first comma-separated segment before phone/weight/receipt keywords
  const firstPart = raw.split(/[,\n]/)[0]?.trim() ?? '';
  if (
    firstPart &&
    firstPart.length <= 36 &&
    !/\d/.test(firstPart) &&
    !/(?:receipt|slip|memo|রিসিট|স্লিপ|মেমো|gold|silver|সোনা|রুপা|বানাও|make)/i.test(firstPart)
  ) {
    return firstPart;
  }
  return '';
}

function buildItemId(): string {
  return `aiItem_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function buildAiContextSnapshot(ctx: AiQueryContext): Record<string, unknown> {
  const goldStockGrams = ctx.stock
    .filter((s) => s.metal === 'gold')
    .reduce((sum, s) => sum + s.weightGrams, 0);
  const silverStockGrams = ctx.stock
    .filter((s) => s.metal === 'silver')
    .reduce((sum, s) => sum + s.weightGrams, 0);

  return {
    bajusRateDate: ctx.bajusRateDate,
    goldRatesBdt: ctx.goldPrices.map((g) => ({
      id: g.id,
      perBhori: g.pricePerBhori,
      perGram: g.pricePerGram,
    })),
    silverRatesBdt: ctx.silverPrices.map((s) => ({
      id: s.id,
      name: s.nameEn,
      perBhori: s.pricePerBhori,
      perGram: s.pricePerGram,
    })),
    usdToBdtRate: ctx.settings.usdToBdtRate,
    spotOzUsd: {
      goldOz: ctx.settings.goldOzUsd,
      silverOz: ctx.settings.silverOzUsd,
    },
    crudeOilBarrelUsd: ctx.settings.crudeOilBarrelUsd,
    stockTotals: {
      goldGrams: roundTo(goldStockGrams, 3),
      silverGrams: roundTo(silverStockGrams, 3),
    },
    historyCount: ctx.history.length,
    expensesTotal: roundTo(
      ctx.expenses.reduce((sum, e) => sum + e.amount, 0),
      2
    ),
  };
}

export function solveLocalAiQuery(rawQuery: string, ctx: AiQueryContext): AiSolveResult {
  const { lang, goldPrices, silverPrices, stock, history, expenses, settings, bajusRateDate } = ctx;
  const trimmed = rawQuery.trim();
  const normalized = normalizeDigits(trimmed);
  const lower = normalized.toLowerCase();

  if (!trimmed) {
    return {
      reply:
        lang === 'bn'
          ? 'দয়া করে কিছু লিখুন—যেমন: "আজকের সোনার দাম কত?" বা "২ ভরি ২২K সোনার দাম কত?"।'
          : 'Please ask a question, e.g. "Today\'s 22K gold price?" or "2 bhori 22K gold price".',
      handledLocally: true,
      actions: [],
    };
  }

  // 1. Refresh prices intent
  if (
    /(?:refresh|update|sync|fetch|আপডেট|রিফ্রেশ|আনুন).*(?:price|rate|dam|দাম|রেট)|(?:dam|দাম).*(?:update|আপডেট)/i.test(
      lower
    )
  ) {
    return {
      reply:
        lang === 'bn'
          ? 'নিচের বাটনে ক্লিক করে এখনই অনলাইন থেকে সর্বশেষ BAJUS দাম, ডলার রেট ও বিশ্ববাজারের দাম রিফ্রেশ করতে পারেন।'
          : 'Click the button below to refresh the latest BAJUS gold/silver rates, USD rate, and global spot prices now.',
      handledLocally: true,
      actions: [
        {
          type: 'refresh-prices',
          labelBn: 'এখনই লাইভ দাম আনুন',
          labelEn: 'Fetch Live Prices Now',
        },
      ],
    };
  }

  // 2. Receipt / Slip creation intent (with optional customer + weight + making charge)
  const wantsReceipt =
    /(?:receipt|slip|memo|invoice|voucher|রিসিট|স্লিপ|মেমো|বিল|ভাউচার)/i.test(lower);
  const weightInfo = extractWeightGrams(normalized);
  const isSilverMentioned = /(?:silver|রুপা|রূপা|rupa|chandi)/i.test(lower);
  const isOilMentioned = /(?:oil|crude|barrel|লিটার|liter|ব্যারেল|ক্রুড|তেল)/i.test(lower);
  const isGoldMentioned = /(?:gold|সোনা|স্বর্ণ|sona|24k|22k|21k|18k|২৪|২২|২১|১৮|sanatan|সনাতন)/i.test(
    lower
  );

  if (wantsReceipt) {
    const phone = extractPhone(normalized);
    const makingCharge = extractMakingCharge(normalized);
    const customerName = extractCustomerName(trimmed);
    const metal = isSilverMentioned ? 'silver' : 'gold';
    const gradeId =
      metal === 'gold' ? detectGoldGradeId(normalized) : detectSilverGradeId(normalized);
    const gradeObj =
      metal === 'gold'
        ? goldPrices.find((g) => g.id === gradeId) ?? goldPrices[0]
        : silverPrices.find((s) => s.id === gradeId) ?? silverPrices[0];

    const rateBhori = gradeObj?.pricePerBhori ?? 0;
    const rateGram = gradeObj?.pricePerGram ?? 0;
    const grams = weightInfo.hasWeight ? weightInfo.grams : unitToGrams(1, 'bhori');
    const metalAmount = calculateMetalPrice(grams, rateGram);
    const totalAmount = roundTo(metalAmount + makingCharge, 2);
    const gradeLabel = gradeObj ? (lang === 'bn' ? gradeObj.nameBn : gradeObj.nameEn) : gradeId;

    const item: ReceiptLineItem = {
      id: buildItemId(),
      description: gradeLabel,
      metal,
      gradeId: gradeObj?.id,
      gradeLabel,
      weightGrams: roundTo(grams, 5),
      ratePerBhori: rateBhori,
      makingCharge,
      otherCharge: 0,
    };

    const replyBn = [
      `আপনার তথ্যে স্লিপ প্রস্তুত করা হয়েছে:`,
      customerName ? `• ক্রেতা: ${customerName}` : null,
      phone ? `• মোবাইল: ${phone}` : null,
      `• আইটেম: ${gradeLabel} (${formatDecomposedWeight(grams, 'bn')} / ${formatNumberLocale(grams, 'bn', 3)} গ্রাম)`,
      `• দর (প্রতি ভরি): ${formatBDT(rateBhori, 'bn')}`,
      makingCharge > 0 ? `• মজুরি: ${formatBDT(makingCharge, 'bn')}` : null,
      `• মোট আনুমানিক বিল: ${formatBDT(totalAmount, 'bn')}`,
      `নিচের বাটনে ক্লিক করে রিসিট প্রিভিউ দেখে PDF বা PNG ডাউনলোড করুন।`,
    ]
      .filter(Boolean)
      .join('\n');

    const replyEn = [
      `Prepared a receipt draft from your details:`,
      customerName ? `• Customer: ${customerName}` : null,
      phone ? `• Phone: ${phone}` : null,
      `• Item: ${gradeLabel} (${formatDecomposedWeight(grams, 'en')} / ${formatNumberLocale(grams, 'en', 3)} g)`,
      `• Rate/Bhori: ${formatBDT(rateBhori, 'en')}`,
      makingCharge > 0 ? `• Making Charge: ${formatBDT(makingCharge, 'en')}` : null,
      `• Estimated Total: ${formatBDT(totalAmount, 'en')}`,
      `Click below to open the slip and download PDF or PNG.`,
    ]
      .filter(Boolean)
      .join('\n');

    return {
      reply: lang === 'bn' ? replyBn : replyEn,
      handledLocally: true,
      actions: [
        {
          type: 'create-receipt',
          labelBn: 'স্লিপ তৈরি ও PDF ডাউনলোড করুন',
          labelEn: 'Open Slip & Download PDF',
          draft: {
            item,
            customer: {
              ...(customerName ? { name: customerName } : {}),
              ...(phone ? { phone } : {}),
            },
          },
        },
      ],
    };
  }

  // 3. Currency conversion (USD <-> BDT)
  const usdMatch = normalized.match(/(\d+(?:\.\d+)?)\s*(?:usd|dollar|dollars|\$|ডলার)/i);
  if (usdMatch) {
    const usdVal = Number(usdMatch[1]);
    const rate = settings.usdToBdtRate;
    if (rate <= 0) {
      return {
        reply:
          lang === 'bn'
            ? 'ডলার রেট এখনো সেট করা নেই। লাইভ রেট রিফ্রেশ করুন।'
            : 'USD to BDT rate is not set yet. Please refresh live rates.',
        handledLocally: true,
        actions: [
          {
            type: 'refresh-prices',
            labelBn: 'লাইভ রেট আনুন',
            labelEn: 'Fetch Live Rate',
          },
        ],
      };
    }
    const bdt = roundTo(usdVal * rate, 2);
    return {
      reply:
        lang === 'bn'
          ? `${formatUSD(usdVal, 'bn')} = **${formatBDT(bdt, 'bn')}**\n(রেট: ১ ডলার = ${formatBDT(rate, 'bn')})`
          : `${formatUSD(usdVal, 'en')} = **${formatBDT(bdt, 'en')}**\n(Rate: 1 USD = ${formatBDT(rate, 'en')})`,
      handledLocally: true,
      actions: [],
    };
  }

  const bdtToUsdMatch = normalized.match(
    /(\d+(?:\.\d+)?)\s*(?:bdt|taka|tk|৳|টাকা).*(?:usd|dollar|ডলার)/i
  );
  if (bdtToUsdMatch && settings.usdToBdtRate > 0) {
    const bdtVal = Number(bdtToUsdMatch[1]);
    const usd = roundTo(bdtVal / settings.usdToBdtRate, 2);
    return {
      reply:
        lang === 'bn'
          ? `${formatBDT(bdtVal, 'bn')} ≈ **${formatUSD(usd, 'bn')}**\n(রেট: ১ ডলার = ${formatBDT(settings.usdToBdtRate, 'bn')})`
          : `${formatBDT(bdtVal, 'en')} ≈ **${formatUSD(usd, 'en')}**\n(Rate: 1 USD = ${formatBDT(settings.usdToBdtRate, 'en')})`,
      handledLocally: true,
      actions: [],
    };
  }

  // 4. Crude oil price / liter calculation
  if (isOilMentioned) {
    const barrelUsd = settings.crudeOilBarrelUsd;
    const rate = settings.usdToBdtRate;
    if (barrelUsd <= 0) {
      return {
        reply:
          lang === 'bn'
            ? 'ক্রুড অয়েলের লাইভ দাম এখনো লোড হয়নি। রিফ্রেশ বাটনে ক্লিক করুন।'
            : 'Crude oil live price is not loaded yet. Please refresh live prices.',
        handledLocally: true,
        actions: [
          {
            type: 'refresh-prices',
            labelBn: 'লাইভ দাম আনুন',
            labelEn: 'Fetch Live Prices',
          },
        ],
      };
    }
    const literMatch = normalized.match(/(\d+(?:\.\d+)?)\s*(?:liters?|litres?|l|লিটার)/i);
    const barrelMatch = normalized.match(/(\d+(?:\.\d+)?)\s*(?:barrels?|ব্যারেল)/i);
    const literUsd = barrelUsd / LITERS_PER_BARREL;

    if (literMatch) {
      const qty = Number(literMatch[1]);
      const totalUsd = roundTo(qty * literUsd, 2);
      const totalBdt = rate > 0 ? roundTo(totalUsd * rate, 2) : 0;
      return {
        reply:
          lang === 'bn'
            ? `${formatNumberLocale(qty, 'bn', 2)} লিটার ক্রুড অয়েল ≈ **${formatUSD(totalUsd, 'bn')}**${
                totalBdt > 0 ? ` (**${formatBDT(totalBdt, 'bn')}**)` : ''
              }`
            : `${formatNumberLocale(qty, 'en', 2)} L Crude Oil ≈ **${formatUSD(totalUsd, 'en')}**${
                totalBdt > 0 ? ` (**${formatBDT(totalBdt, 'en')}**)` : ''
              }`,
        handledLocally: true,
        actions: [
          {
            type: 'navigate',
            labelBn: 'ক্রুড অয়েল পেজ দেখুন',
            labelEn: 'Open Crude Oil Page',
            section: 'crude-oil-price',
          },
        ],
      };
    }

    const qtyBarrel = barrelMatch ? Number(barrelMatch[1]) : 1;
    const totalUsd = roundTo(qtyBarrel * barrelUsd, 2);
    const totalBdt = rate > 0 ? roundTo(totalUsd * rate, 2) : 0;
    const literBdt = rate > 0 ? roundTo(literUsd * rate, 2) : 0;

    return {
      reply:
        lang === 'bn'
          ? `WTI ক্রুড অয়েল (${formatNumberLocale(qtyBarrel, 'bn', 2)} ব্যারেল):\n• ${formatUSD(totalUsd, 'bn')}${
              totalBdt > 0 ? ` (${formatBDT(totalBdt, 'bn')})` : ''
            }\n• প্রতি লিটার: ${formatUSD(roundTo(literUsd, 2), 'bn')}${
              literBdt > 0 ? ` (${formatBDT(literBdt, 'bn')})` : ''
            }`
          : `WTI Crude Oil (${formatNumberLocale(qtyBarrel, 'en', 2)} Barrel):\n• ${formatUSD(totalUsd, 'en')}${
              totalBdt > 0 ? ` (${formatBDT(totalBdt, 'en')})` : ''
            }\n• Per Liter: ${formatUSD(roundTo(literUsd, 2), 'en')}${
              literBdt > 0 ? ` (${formatBDT(literBdt, 'en')})` : ''
            }`,
      handledLocally: true,
      actions: [
        {
          type: 'navigate',
          labelBn: 'ক্রুড অয়েল পেজ দেখুন',
          labelEn: 'Open Crude Oil Page',
          section: 'crude-oil-price',
        },
      ],
    };
  }

  // 5. Weight calculation with metal OR pure weight conversion
  if (weightInfo.hasWeight) {
    const grams = weightInfo.grams;
    const conv = convertAllFromGrams(grams);
    const decomposed = formatDecomposedWeight(grams, lang);

    // Pure weight conversion if user asked convert/সমান without metal
    const wantsConvertOnly =
      /(?:convert|কনভার্ট|সমান|কত ভরি|কত গ্রাম|to gram|to bhori|in gram|in bhori)/i.test(lower) &&
      !isGoldMentioned &&
      !isSilverMentioned;

    if (wantsConvertOnly) {
      return {
        reply:
          lang === 'bn'
            ? `ওজন রূপান্তর:\n• ${decomposed}\n• গ্রাম: ${formatNumberLocale(conv.grams, 'bn', 4)} গ্রাম\n• ভরি: ${formatNumberLocale(conv.bhori, 'bn', 4)} ভরি\n• আনা: ${formatNumberLocale(conv.ana, 'bn', 4)} আনা`
            : `Weight Conversion:\n• ${decomposed}\n• Grams: ${formatNumberLocale(conv.grams, 'en', 4)} g\n• Bhori: ${formatNumberLocale(conv.bhori, 'en', 4)}\n• Ana: ${formatNumberLocale(conv.ana, 'en', 4)}`,
        handledLocally: true,
        actions: [
          {
            type: 'navigate',
            labelBn: 'ওজন কনভার্টার খুলুন',
            labelEn: 'Open Weight Converter',
            section: 'weight-converter',
          },
        ],
      };
    }

    const metal = isSilverMentioned ? 'silver' : 'gold';
    const gradeId =
      metal === 'gold' ? detectGoldGradeId(normalized) : detectSilverGradeId(normalized);
    const gradeObj =
      metal === 'gold'
        ? goldPrices.find((g) => g.id === gradeId) ?? goldPrices[0]
        : silverPrices.find((s) => s.id === gradeId) ?? silverPrices[0];

    const rateBhori = gradeObj?.pricePerBhori ?? 0;
    const rateGram = gradeObj?.pricePerGram ?? 0;
    const makingCharge = extractMakingCharge(normalized);
    const basePrice = calculateMetalPrice(grams, rateGram);
    const totalPrice = roundTo(basePrice + makingCharge, 2);
    const gradeLabel = gradeObj ? (lang === 'bn' ? gradeObj.nameBn : gradeObj.nameEn) : gradeId;

    if (rateBhori <= 0) {
      return {
        reply:
          lang === 'bn'
            ? `${gradeLabel}-এর দাম এখনো সেট করা নেই (ওজন: ${decomposed} / ${formatNumberLocale(grams, 'bn', 3)} গ্রাম)। দাম পেজে গিয়ে দাম সেট বা রিফ্রেশ করুন।`
            : `Rate for ${gradeLabel} is not set yet (Weight: ${decomposed} / ${formatNumberLocale(grams, 'en', 3)} g). Please set or refresh prices.`,
        handledLocally: true,
        actions: [
          {
            type: 'navigate',
            labelBn: metal === 'gold' ? 'সোনার দাম পেজ' : 'রুপার দাম পেজ',
            labelEn: metal === 'gold' ? 'Gold Price Page' : 'Silver Price Page',
            section: metal === 'gold' ? 'gold-price' : 'silver-price',
          },
        ],
      };
    }

    const item: ReceiptLineItem = {
      id: buildItemId(),
      description: gradeLabel,
      metal,
      gradeId: gradeObj?.id,
      gradeLabel,
      weightGrams: roundTo(grams, 5),
      ratePerBhori: rateBhori,
      makingCharge,
      otherCharge: 0,
    };

    return {
      reply:
        lang === 'bn'
          ? `${gradeLabel} হিসাব:\n• ওজন: ${decomposed} (${formatNumberLocale(grams, 'bn', 3)} গ্রাম)\n• দর (প্রতি ভরি): ${formatBDT(rateBhori, 'bn')}\n• মূল দাম: ${formatBDT(basePrice, 'bn')}${
              makingCharge > 0
                ? `\n• মজুরি: ${formatBDT(makingCharge, 'bn')}\n• সর্বমোট: **${formatBDT(totalPrice, 'bn')}**`
                : ''
            }`
          : `${gradeLabel} Calculation:\n• Weight: ${decomposed} (${formatNumberLocale(grams, 'en', 3)} g)\n• Rate/Bhori: ${formatBDT(rateBhori, 'en')}\n• Metal Value: ${formatBDT(basePrice, 'en')}${
              makingCharge > 0
                ? `\n• Making: ${formatBDT(makingCharge, 'en')}\n• Grand Total: **${formatBDT(totalPrice, 'en')}**`
                : ''
            }`,
      handledLocally: true,
      actions: [
        {
          type: 'create-receipt',
          labelBn: 'এই হিসাব দিয়ে স্লিপ বানান',
          labelEn: 'Create Slip from This',
          draft: { item },
        },
        {
          type: 'navigate',
          labelBn: metal === 'gold' ? 'সোনা ক্যালকুলেটর' : 'রুপা ক্যালকুলেটর',
          labelEn: metal === 'gold' ? 'Gold Calculator' : 'Silver Calculator',
          section: metal === 'gold' ? 'gold-calculator' : 'silver-calculator',
        },
      ],
    };
  }

  // 6. Stock summary query
  if (/(?:stock|inventory|স্টক|মজুদ|কতটুকু আছে)/i.test(lower)) {
    const goldEntries = stock.filter((s) => s.metal === 'gold');
    const silverEntries = stock.filter((s) => s.metal === 'silver');
    const goldGrams = goldEntries.reduce((sum, s) => sum + s.weightGrams, 0);
    const silverGrams = silverEntries.reduce((sum, s) => sum + s.weightGrams, 0);
    const goldVal = goldEntries.reduce((sum, s) => {
      const p = goldPrices.find((g) => g.id === s.gradeId);
      return sum + calculateMetalPrice(s.weightGrams, p?.pricePerGram ?? 0);
    }, 0);
    const silverVal = silverEntries.reduce((sum, s) => {
      const p = silverPrices.find((sv) => sv.id === s.gradeId);
      return sum + calculateMetalPrice(s.weightGrams, p?.pricePerGram ?? 0);
    }, 0);

    return {
      reply:
        lang === 'bn'
          ? `বর্তমান স্টক সারসংক্ষেপ:\n• সোনা: ${formatDecomposedWeight(goldGrams, 'bn')} (${formatNumberLocale(goldGrams, 'bn', 3)} গ্রাম) — আনুমানিক মূল্য ${formatBDT(goldVal, 'bn')}\n• রুপা: ${formatDecomposedWeight(silverGrams, 'bn')} (${formatNumberLocale(silverGrams, 'bn', 3)} গ্রাম) — আনুমানিক মূল্য ${formatBDT(silverVal, 'bn')}`
          : `Current Stock Summary:\n• Gold: ${formatDecomposedWeight(goldGrams, 'en')} (${formatNumberLocale(goldGrams, 'en', 3)} g) — Est. ${formatBDT(goldVal, 'en')}\n• Silver: ${formatDecomposedWeight(silverGrams, 'en')} (${formatNumberLocale(silverGrams, 'en', 3)} g) — Est. ${formatBDT(silverVal, 'en')}`,
      handledLocally: true,
      actions: [
        {
          type: 'navigate',
          labelBn: 'স্টক পেজ খুলুন',
          labelEn: 'Open Stock Page',
          section: 'stock',
        },
      ],
    };
  }

  // 7. Expense / History query
  if (/(?:expense|cost|খরচ|ব্যয়|হিসাবের ইতিহাস|history|last calc)/i.test(lower)) {
    const totalExp = expenses.reduce((s, e) => s + e.amount, 0);
    const latest = history[0];
    return {
      reply:
        lang === 'bn'
          ? `আর্থিক ও ইতিহাস তথ্য:\n• মোট নথিভুক্ত খরচ: ${formatBDT(totalExp, 'bn')} (${formatNumberLocale(expenses.length, 'bn', 0)}টি এন্ট্রি)\n• সংরক্ষিত হিসাব: ${formatNumberLocale(history.length, 'bn', 0)}টি${
              latest
                ? `\n• সর্বশেষ হিসাব: ${latest.gradeLabelBn} — ${latest.inputWeightText} (${formatBDT(latest.totalAmount, 'bn')})`
                : ''
            }`
          : `Financial & History Overview:\n• Total Recorded Expenses: ${formatBDT(totalExp, 'en')} (${expenses.length} entries)\n• Saved Calculations: ${history.length}${
              latest
                ? `\n• Latest: ${latest.gradeLabelEn} — ${latest.inputWeightText} (${formatBDT(latest.totalAmount, 'en')})`
                : ''
            }`,
      handledLocally: true,
      actions: [
        {
          type: 'navigate',
          labelBn: 'ইতিহাস দেখুন',
          labelEn: 'View History',
          section: 'history',
        },
      ],
    };
  }

  // 8. Live Gold / Silver / USD price lookup
  if (
    isGoldMentioned ||
    isSilverMentioned ||
    /(?:dollar|usd|ডলার|price|rate|dam|দাম|রেট|bajus|বাজুস|today|আজ)/i.test(lower)
  ) {
    if (isSilverMentioned && !isGoldMentioned) {
      const lines = silverPrices.slice(0, 4).map((s) => {
        const name = lang === 'bn' ? s.nameBn : s.nameEn;
        return `• ${name}: ${
          s.pricePerBhori > 0
            ? `${formatBDT(s.pricePerBhori, lang)} / ${lang === 'bn' ? 'ভরি' : 'bhori'} (${formatBDT(s.pricePerGram, lang)}/${lang === 'bn' ? 'গ্রাম' : 'g'})`
            : lang === 'bn'
              ? 'সেট করা নেই'
              : 'Not set'
        }`;
      });
      return {
        reply: [
          lang === 'bn'
            ? `আজকের রুপার দাম${bajusRateDate ? ` (BAJUS: ${bajusRateDate})` : ''}:`
            : `Today's Silver Prices${bajusRateDate ? ` (BAJUS: ${bajusRateDate})` : ''}:`,
          ...lines,
          settings.silverOzUsd > 0
            ? `${lang === 'bn' ? '• বিশ্ববাজার (১ আউন্স):' : '• World Spot (1 oz):'} ${formatUSD(settings.silverOzUsd, lang)}`
            : null,
        ]
          .filter(Boolean)
          .join('\n'),
        handledLocally: true,
        actions: [
          {
            type: 'navigate',
            labelBn: 'রুপার দাম পেজ',
            labelEn: 'Silver Price Page',
            section: 'silver-price',
          },
        ],
      };
    }

    if (/(?:dollar|usd|ডলার)/i.test(lower) && !isGoldMentioned) {
      return {
        reply:
          settings.usdToBdtRate > 0
            ? lang === 'bn'
              ? `বর্তমান ১ ইউএস ডলার (USD) = **${formatBDT(settings.usdToBdtRate, 'bn')}**`
              : `Current 1 USD = **${formatBDT(settings.usdToBdtRate, 'en')}**`
            : lang === 'bn'
              ? 'ডলার রেট এখনো লোড হয়নি। রিফ্রেশ করুন।'
              : 'USD rate not loaded yet. Please refresh.',
        handledLocally: true,
        actions: [],
      };
    }

    // Default: show BAJUS Gold rates (+ USD & Spot Oz)
    const goldLines = goldPrices
      .filter((g) => g.pricePerBhori > 0 || g.id !== '24K')
      .map((g) => {
        const name = lang === 'bn' ? g.nameBn : g.nameEn;
        return `• ${name}: ${
          g.pricePerBhori > 0
            ? `${formatBDT(g.pricePerBhori, lang)} / ${lang === 'bn' ? 'ভরি' : 'bhori'} (${formatBDT(g.pricePerGram, lang)}/${lang === 'bn' ? 'গ্রাম' : 'g'})`
            : lang === 'bn'
              ? 'সেট করা নেই'
              : 'Not set'
        }`;
      });

    return {
      reply: [
        lang === 'bn'
          ? `সর্বশেষ সোনার দাম${bajusRateDate ? ` (BAJUS: ${bajusRateDate})` : ''}:`
          : `Latest Gold Prices${bajusRateDate ? ` (BAJUS: ${bajusRateDate})` : ''}:`,
        ...goldLines,
        settings.goldOzUsd > 0
          ? `${lang === 'bn' ? '• বিশ্ববাজার (১ আউন্স):' : '• World Spot (1 oz):'} ${formatUSD(settings.goldOzUsd, lang)}`
          : null,
        settings.usdToBdtRate > 0
          ? `${lang === 'bn' ? '• ১ ডলার রেট:' : '• 1 USD Rate:'} ${formatBDT(settings.usdToBdtRate, lang)}`
          : null,
      ]
        .filter(Boolean)
        .join('\n'),
      handledLocally: true,
      actions: [
        {
          type: 'navigate',
          labelBn: 'সোনার দাম পেজ',
          labelEn: 'Gold Price Page',
          section: 'gold-price',
        },
      ],
    };
  }

  // 9. Greeting / capability overview / fallback
  const isGreeting = /^(?:hi|hello|hey|salam|assalam|হাই|হ্যালো|সালাম|কি করো|help|সাহায্য|কি কি পারো)/i.test(
    lower
  );

  return {
    reply:
      lang === 'bn'
        ? `${isGreeting ? 'আসসালামু আলাইকুম! আমি AURIX AI সহকারী। ' : ''}আমি আপনাকে যেভাবে সাহায্য করতে পারি:\n• আজকের সোনা, রুপা, ডলার ও ক্রুড অয়েলের দাম বলা\n• যেমন: "২ ভরি ৪ আনা ২২K সোনার দাম কত?" হিসাব করে দেওয়া\n• যেমন: "করিম, ০১৭০০০০০০০০, ১ ভরি ২২K সোনা, মজুরি ৩০০০ স্লিপ বানাও" — সরাসরি রিসিট তৈরি করা\n• "১৫ গ্রাম = কত ভরি?" ওজন কনভার্ট করা\n• "আমার মোট স্টক কত?" স্টক ও খরচের হিসাব বলা`
        : `${isGreeting ? 'Hello! I am the AURIX AI Assistant. ' : ''}Here is what I can help you with:\n• Live BAJUS gold, silver, USD/BDT & crude oil prices\n• Instant metal pricing (e.g., "2 bhori 4 ana 22K gold price")\n• Instant receipt creation (e.g., "Make receipt for Karim, 01700000000, 1 bhori 22K gold, making 3000")\n• Weight & currency conversion (e.g., "15 gram to bhori", "100 usd to bdt")\n• Stock & expense summaries ("How much stock do I have?")`,
    handledLocally: isGreeting,
    actions: [],
  };
}
