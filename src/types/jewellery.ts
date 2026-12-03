export type Language = 'bn' | 'en';

export type WeightUnit = 'bhori' | 'ana' | 'roti' | 'point' | 'gram';

export type GoldGradeId = '24K' | '22K' | '21K' | '18K' | 'sanatan';

export type MetalType = 'gold' | 'silver';

export type NavSection =
  | 'dashboard'
  | 'gold-price'
  | 'silver-price'
  | 'crude-oil-price'
  | 'market-graph'
  | 'gold-calculator'
  | 'silver-calculator'
  | 'receipt'
  | 'ai-bot'
  | 'weight-converter'
  | 'history'
  | 'stock'
  | 'financial'
  | 'backup'
  | 'settings'
  | 'help';

export interface GoldPriceItem {
  id: GoldGradeId;
  nameEn: string;
  nameBn: string;
  purityLabel: string;
  pricePerBhori: number;
  pricePerGram: number;
  updatedAt: string | null;
}

export interface SilverGradeItem {
  id: string;
  nameEn: string;
  nameBn: string;
  isCustom: boolean;
  pricePerBhori: number;
  pricePerGram: number;
  updatedAt: string | null;
}

export interface WeightComponents {
  bhori: number;
  ana: number;
  roti: number;
  point: number;
}

export interface WeightConversionResult {
  grams: number;
  bhori: number;
  ana: number;
  roti: number;
  point: number;
  decomposed: WeightComponents & { remainderPoints: number };
}

export interface StockEntry {
  gradeId: string;
  metal: MetalType;
  weightGrams: number;
  updatedAt: string | null;
}

export interface CalculationHistoryRecord {
  id: string;
  fingerprint: string;
  createdAt: string;
  metal: MetalType;
  gradeId: string;
  gradeLabelEn: string;
  gradeLabelBn: string;
  inputWeightText: string;
  weightGrams: number;
  ratePerGram: number;
  ratePerBhori: number;
  totalAmount: number;
  operationSummary?: string;
}

export interface ManualExpense {
  id: string;
  title: string;
  amount: number;
  date: string;
  note: string;
}

export interface AppSettings {
  language: Language;
  defaultWeightUnit: WeightUnit;
  accentTheme: 'royal-gold' | 'champagne-gold';
  currencyCode: 'BDT';
  currencySymbol: '৳';
  financialNotes: string;
  usdToBdtRate: number;
  usdRateUpdatedAt: string | null;
  goldOzUsd: number;
  silverOzUsd: number;
  ozUpdatedAt: string | null;
  crudeOilBarrelUsd: number;
  crudeOilUpdatedAt: string | null;
}

export interface BackupDataBundle {
  goldPrices: GoldPriceItem[];
  silverPrices: SilverGradeItem[];
  stock: StockEntry[];
  expenses: ManualExpense[];
  history: CalculationHistoryRecord[];
  settings: AppSettings;
}

export interface ReceiptLineItem {
  id: string;
  description: string;
  metal: MetalType | 'other';
  gradeId?: string;
  gradeLabel: string;
  weightGrams: number;
  ratePerBhori: number;
  makingCharge: number;
  otherCharge: number;
}

export interface ReceiptShopInfo {
  name: string;
  phone: string;
  address: string;
}

export interface ReceiptCustomerInfo {
  name: string;
  phone: string;
  address: string;
}

export type ReceiptPaymentMethod = 'cash' | 'bkash' | 'nagad' | 'bank';

export interface ReceiptData {
  memoNo: string;
  issuedAt: string;
  shop: ReceiptShopInfo;
  customer: ReceiptCustomerInfo;
  items: ReceiptLineItem[];
  vatPercent: number;
  discount: number;
  paidAmount: number;
  paymentMethod: ReceiptPaymentMethod;
  note: string;
}

export interface ReceiptDraftPayload {
  item?: ReceiptLineItem;
  customer?: Partial<ReceiptCustomerInfo>;
  makingCharge?: number;
  note?: string;
}

export interface BackupPayload {
  appName: 'AURIX Commodity Calculator';
  schemaVersion: 1;
  exportedAt: string;
  data: BackupDataBundle;
}
