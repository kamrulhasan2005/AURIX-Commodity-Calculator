import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileText,
  History,
  Image as ImageIcon,
  Plus,
  Printer,
  Receipt,
  RefreshCw,
  RotateCcw,
  Store,
  Trash2,
  User,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type {
  MetalType,
  ReceiptCustomerInfo,
  ReceiptData,
  ReceiptDraftPayload,
  ReceiptLineItem,
  ReceiptPaymentMethod,
  ReceiptShopInfo,
} from '../types/jewellery';
import {
  buildReceiptTextSummary,
  calculateReceiptTotals,
  downloadReceiptPdf,
  downloadReceiptPng,
  generateMemoNumber,
  getPaymentMethodLabel,
} from '../utils/receiptExport';
import {
  componentsToGrams,
  formatBDT,
  formatDateTime,
  formatDecomposedWeight,
  formatNumberLocale,
  gramsToDecomposed,
  roundTo,
} from '../utils/weight';

const SHOP_STORAGE_KEY = 'aurix_receipt_shop_v1';

interface ReceiptPageProps {
  incomingDraft?: ReceiptDraftPayload | null;
  onConsumeIncomingDraft?: () => void;
}

function loadSavedShop(): ReceiptShopInfo {
  const fallback: ReceiptShopInfo = {
    name: 'AURIX Jewellery',
    phone: '',
    address: '',
  };
  if (typeof localStorage === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(SHOP_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<ReceiptShopInfo>;
    return {
      name: typeof parsed.name === 'string' ? parsed.name : fallback.name,
      phone: typeof parsed.phone === 'string' ? parsed.phone : '',
      address: typeof parsed.address === 'string' ? parsed.address : '',
    };
  } catch {
    return fallback;
  }
}

function createItemId(): string {
  return `rItem_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export const ReceiptPage: React.FC<ReceiptPageProps> = ({
  incomingDraft,
  onConsumeIncomingDraft,
}) => {
  const { t, lang, goldPrices, silverPrices, history } = useApp();

  const [shop, setShop] = useState<ReceiptShopInfo>(loadSavedShop);
  const [customer, setCustomer] = useState<ReceiptCustomerInfo>({
    name: '',
    phone: '',
    address: '',
  });
  const [memoNo, setMemoNo] = useState<string>(() => generateMemoNumber());
  const [issuedAt, setIssuedAt] = useState<string>(() => new Date().toISOString());
  const [paymentMethod, setPaymentMethod] = useState<ReceiptPaymentMethod>('cash');
  const [vatPercent, setVatPercent] = useState<string>('0');
  const [discount, setDiscount] = useState<string>('');
  const [paidAmount, setPaidAmount] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [items, setItems] = useState<ReceiptLineItem[]>(() => {
    const defaultGold = goldPrices.find((g) => g.id === '22K') ?? goldPrices[0];
    return [
      {
        id: createItemId(),
        description: '',
        metal: 'gold',
        gradeId: defaultGold?.id ?? '22K',
        gradeLabel: defaultGold ? (lang === 'bn' ? defaultGold.nameBn : defaultGold.nameEn) : '22K',
        weightGrams: 0,
        ratePerBhori: defaultGold?.pricePerBhori ?? 0,
        makingCharge: 0,
        otherCharge: 0,
      },
    ];
  });

  const [exporting, setExporting] = useState<'pdf' | 'png' | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [showShopEditor, setShowShopEditor] = useState(false);

  // Sync default first item rate once goldPrices finish loading from IndexedDB (if still untouched at 0)
  useEffect(() => {
    setItems((prev) => {
      if (prev.length !== 1 || prev[0].ratePerBhori > 0 || prev[0].weightGrams > 0) return prev;
      if (prev[0].metal !== 'gold') return prev;
      const matched = goldPrices.find((g) => g.id === prev[0].gradeId) ?? goldPrices[0];
      if (!matched || matched.pricePerBhori <= 0) return prev;
      return [{ ...prev[0], ratePerBhori: matched.pricePerBhori }];
    });
  }, [goldPrices]);

  // Accept pre-filled draft from Gold/Silver Calculator or AI Bot
  useEffect(() => {
    if (!incomingDraft) return;
    if (incomingDraft.customer) {
      setCustomer((prev) => ({
        name: incomingDraft.customer?.name ?? prev.name,
        phone: incomingDraft.customer?.phone ?? prev.phone,
        address: incomingDraft.customer?.address ?? prev.address,
      }));
    }
    if (incomingDraft.note) {
      setNote(incomingDraft.note);
    }
    const nextItem = incomingDraft.item;
    if (nextItem) {
      setItems((prev) => {
        const hasOnlyBlankRow =
          prev.length === 1 &&
          !prev[0].description.trim() &&
          prev[0].weightGrams === 0 &&
          prev[0].makingCharge === 0 &&
          prev[0].otherCharge === 0;
        return hasOnlyBlankRow ? [nextItem] : [...prev, nextItem];
      });
    }
    onConsumeIncomingDraft?.();
  }, [incomingDraft, onConsumeIncomingDraft]);

  useEffect(() => {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(SHOP_STORAGE_KEY, JSON.stringify(shop));
    } catch {
      // Ignore storage quota errors
    }
  }, [shop]);

  const receiptData: ReceiptData = useMemo(
    () => ({
      memoNo: memoNo.trim() || generateMemoNumber(),
      issuedAt,
      shop,
      customer,
      items,
      vatPercent: Number(vatPercent) || 0,
      discount: Number(discount) || 0,
      paidAmount: Number(paidAmount) || 0,
      paymentMethod,
      note,
    }),
    [memoNo, issuedAt, shop, customer, items, vatPercent, discount, paidAmount, paymentMethod, note]
  );

  const totals = useMemo(() => calculateReceiptTotals(receiptData), [receiptData]);

  const addMetalRow = (metal: MetalType | 'other') => {
    if (metal === 'gold') {
      const g = goldPrices.find((x) => x.id === '22K') ?? goldPrices[0];
      setItems((prev) => [
        ...prev,
        {
          id: createItemId(),
          description: '',
          metal: 'gold',
          gradeId: g?.id ?? '22K',
          gradeLabel: g ? (lang === 'bn' ? g.nameBn : g.nameEn) : '22K',
          weightGrams: 0,
          ratePerBhori: g?.pricePerBhori ?? 0,
          makingCharge: 0,
          otherCharge: 0,
        },
      ]);
      return;
    }
    if (metal === 'silver') {
      const s = silverPrices[0];
      setItems((prev) => [
        ...prev,
        {
          id: createItemId(),
          description: '',
          metal: 'silver',
          gradeId: s?.id ?? 'silver-22k',
          gradeLabel: s ? (lang === 'bn' ? s.nameBn : s.nameEn) : '22K Silver',
          weightGrams: 0,
          ratePerBhori: s?.pricePerBhori ?? 0,
          makingCharge: 0,
          otherCharge: 0,
        },
      ]);
      return;
    }
    setItems((prev) => [
      ...prev,
      {
        id: createItemId(),
        description: '',
        metal: 'other',
        gradeLabel: lang === 'bn' ? 'কাস্টম আইটেম' : 'Custom Item',
        weightGrams: 0,
        ratePerBhori: 0,
        makingCharge: 0,
        otherCharge: 0,
      },
    ]);
  };

  const handleImportHistory = (historyId: string) => {
    const rec = history.find((h) => h.id === historyId);
    if (!rec) return;
    const item: ReceiptLineItem = {
      id: createItemId(),
      description: lang === 'bn' ? rec.gradeLabelBn : rec.gradeLabelEn,
      metal: rec.metal,
      gradeId: rec.gradeId,
      gradeLabel: lang === 'bn' ? rec.gradeLabelBn : rec.gradeLabelEn,
      weightGrams: rec.weightGrams,
      ratePerBhori: rec.ratePerBhori,
      makingCharge: 0,
      otherCharge: 0,
    };
    setItems((prev) => {
      const hasOnlyBlankRow =
        prev.length === 1 &&
        !prev[0].description.trim() &&
        prev[0].weightGrams === 0 &&
        prev[0].makingCharge === 0;
      return hasOnlyBlankRow ? [item] : [...prev, item];
    });
  };

  const updateItem = (id: string, patch: Partial<ReceiptLineItem>) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };

  const handleGradeSelect = (item: ReceiptLineItem, gradeId: string) => {
    if (item.metal === 'gold') {
      const g = goldPrices.find((x) => x.id === gradeId);
      if (!g) return;
      updateItem(item.id, {
        gradeId: g.id,
        gradeLabel: lang === 'bn' ? g.nameBn : g.nameEn,
        ratePerBhori: g.pricePerBhori,
      });
    } else if (item.metal === 'silver') {
      const s = silverPrices.find((x) => x.id === gradeId);
      if (!s) return;
      updateItem(item.id, {
        gradeId: s.id,
        gradeLabel: lang === 'bn' ? s.nameBn : s.nameEn,
        ratePerBhori: s.pricePerBhori,
      });
    }
  };

  const handleTraditionalWeightChange = (
    item: ReceiptLineItem,
    part: 'bhori' | 'ana' | 'roti' | 'point',
    rawVal: string
  ) => {
    const dec = gramsToDecomposed(item.weightGrams);
    const num = Math.max(0, Number(rawVal) || 0);
    const next = {
      bhori: part === 'bhori' ? num : dec.bhori,
      ana: part === 'ana' ? num : dec.ana,
      roti: part === 'roti' ? num : dec.roti,
      point: part === 'point' ? num : dec.point,
    };
    updateItem(item.id, { weightGrams: roundTo(componentsToGrams(next), 5) });
  };

  const removeItem = (id: string) => {
    setItems((prev) => (prev.length > 1 ? prev.filter((it) => it.id !== id) : prev));
  };

  const handleResetSlip = () => {
    const defaultGold = goldPrices.find((g) => g.id === '22K') ?? goldPrices[0];
    setCustomer({ name: '', phone: '', address: '' });
    setMemoNo(generateMemoNumber());
    setIssuedAt(new Date().toISOString());
    setPaymentMethod('cash');
    setVatPercent('0');
    setDiscount('');
    setPaidAmount('');
    setNote('');
    setExportError(null);
    setItems([
      {
        id: createItemId(),
        description: '',
        metal: 'gold',
        gradeId: defaultGold?.id ?? '22K',
        gradeLabel: defaultGold ? (lang === 'bn' ? defaultGold.nameBn : defaultGold.nameEn) : '22K',
        weightGrams: 0,
        ratePerBhori: defaultGold?.pricePerBhori ?? 0,
        makingCharge: 0,
        otherCharge: 0,
      },
    ]);
  };

  const handleDownloadPdf = async () => {
    setExporting('pdf');
    setExportError(null);
    try {
      await downloadReceiptPdf(receiptData, lang);
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : lang === 'bn'
            ? 'PDF তৈরি করা যায়নি।'
            : 'Could not generate PDF.'
      );
    } finally {
      setExporting(null);
    }
  };

  const handleDownloadPng = async () => {
    setExporting('png');
    setExportError(null);
    try {
      await downloadReceiptPng(receiptData, lang);
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : lang === 'bn'
            ? 'PNG ছবি তৈরি করা যায়নি।'
            : 'Could not generate PNG.'
      );
    } finally {
      setExporting(null);
    }
  };

  const handleCopyText = async () => {
    try {
      const text = buildReceiptTextSummary(receiptData, lang);
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 no-print">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-[#D4AF37]/15 text-[#E5C158]">
            <Receipt className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-2xl font-bold gold-gradient-text font-display">
              {lang === 'bn' ? 'রিসিট / স্লিপ তৈরি (Receipt Maker)' : 'Receipt / Slip Maker'}
            </h2>
            <p className="text-sm text-[#94A3B8]">
              {lang === 'bn'
                ? 'ক্রেতা ও পণ্যের তথ্য দিন — সাথে সাথে স্লিপ তৈরি হয়ে PDF বা PNG হিসেবে ডাউনলোড করতে পারবেন'
                : 'Enter customer & item details to generate a printable slip and download as PDF or PNG'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleResetSlip}
          className="px-4 py-2.5 rounded-xl bg-[#18181F] hover:bg-[#24242F] text-[#CBD5E1] border border-white/10 text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer shrink-0"
        >
          <RotateCcw className="w-4 h-4" />
          <span>{lang === 'bn' ? 'নতুন স্লিপ' : 'New Slip'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT: Input Form */}
        <div className="xl:col-span-6 space-y-4 no-print">
          {/* Shop Info (Saved Locally) */}
          <section className="gold-card rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Store className="w-4 h-4 text-[#E5C158]" />
                <h3 className="text-sm font-bold text-[#F5EFE6]">
                  {lang === 'bn' ? 'দোকানের তথ্য (অটো সেভ)' : 'Shop Info (Auto-Saved)'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowShopEditor((s) => !s)}
                className="text-xs font-semibold text-[#E5C158] hover:underline cursor-pointer"
              >
                {showShopEditor
                  ? lang === 'bn'
                    ? 'লুকান'
                    : 'Hide'
                  : lang === 'bn'
                    ? 'পরিবর্তন করুন'
                    : 'Edit Shop Info'}
              </button>
            </div>

            {!showShopEditor ? (
              <p className="text-xs text-[#CBD5E1]">
                <span className="font-semibold text-[#F8E7A6]">{shop.name || 'AURIX Jewellery'}</span>
                {shop.phone ? ` • ${shop.phone}` : ''}
                {shop.address ? ` • ${shop.address}` : ''}
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] text-[#94A3B8] mb-1">
                    {lang === 'bn' ? 'দোকান / প্রতিষ্ঠানের নাম' : 'Shop / Business Name'}
                  </label>
                  <input
                    type="text"
                    value={shop.name}
                    onChange={(e) => setShop((p) => ({ ...p, name: e.target.value }))}
                    placeholder="AURIX Jewellery"
                    className="w-full px-3 py-2 rounded-xl bg-[#0B0B0E] border border-[#D4AF37]/25 focus:border-[#E5C158] outline-none text-sm text-[#F5EFE6]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#94A3B8] mb-1">
                    {lang === 'bn' ? 'দোকানের ফোন' : 'Shop Phone'}
                  </label>
                  <input
                    type="text"
                    value={shop.phone}
                    onChange={(e) => setShop((p) => ({ ...p, phone: e.target.value }))}
                    placeholder="017XXXXXXXX"
                    className="w-full px-3 py-2 rounded-xl bg-[#0B0B0E] border border-[#D4AF37]/25 focus:border-[#E5C158] outline-none text-sm text-[#F5EFE6]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#94A3B8] mb-1">
                    {lang === 'bn' ? 'দোকানের ঠিকানা' : 'Shop Address'}
                  </label>
                  <input
                    type="text"
                    value={shop.address}
                    onChange={(e) => setShop((p) => ({ ...p, address: e.target.value }))}
                    placeholder={lang === 'bn' ? 'মার্কেট, শহর' : 'Market, City'}
                    className="w-full px-3 py-2 rounded-xl bg-[#0B0B0E] border border-[#D4AF37]/25 focus:border-[#E5C158] outline-none text-sm text-[#F5EFE6]"
                  />
                </div>
              </div>
            )}
          </section>

          {/* Customer & Memo Info */}
          <section className="gold-card rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-[#E5C158]" />
                <h3 className="text-sm font-bold text-[#F5EFE6]">
                  {lang === 'bn' ? 'ক্রেতা ও মেমো তথ্য' : 'Customer & Memo Details'}
                </h3>
              </div>

              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={memoNo}
                  onChange={(e) => setMemoNo(e.target.value)}
                  className="w-36 px-2.5 py-1 rounded-lg bg-[#0B0B0E] border border-[#D4AF37]/25 text-xs font-semibold text-[#F8E7A6] tabular-nums"
                  aria-label="Memo Number"
                />
                <button
                  type="button"
                  onClick={() => {
                    setMemoNo(generateMemoNumber());
                    setIssuedAt(new Date().toISOString());
                  }}
                  title={lang === 'bn' ? 'নতুন মেমো নম্বর' : 'Generate new memo number'}
                  className="p-1.5 rounded-lg bg-[#181820] hover:bg-[#252532] text-[#E5C158] border border-[#D4AF37]/25 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-[#94A3B8] mb-1">
                  {lang === 'bn' ? 'ক্রেতার নাম' : 'Customer Name'}
                </label>
                <input
                  type="text"
                  value={customer.name}
                  onChange={(e) => setCustomer((p) => ({ ...p, name: e.target.value }))}
                  placeholder={lang === 'bn' ? 'যেমন: করিম উদ্দিন' : 'e.g. Karim Uddin'}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#0B0B0E] border border-[#D4AF37]/25 focus:border-[#E5C158] outline-none text-sm text-[#F5EFE6]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#94A3B8] mb-1">
                  {lang === 'bn' ? 'মোবাইল নম্বর' : 'Phone Number'}
                </label>
                <input
                  type="tel"
                  value={customer.phone}
                  onChange={(e) => setCustomer((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="01XXXXXXXXX"
                  className="w-full px-3 py-2.5 rounded-xl bg-[#0B0B0E] border border-[#D4AF37]/25 focus:border-[#E5C158] outline-none text-sm text-[#F5EFE6]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] text-[#94A3B8] mb-1">
                  {lang === 'bn' ? 'ঠিকানা (ঐচ্ছিক)' : 'Address (Optional)'}
                </label>
                <input
                  type="text"
                  value={customer.address}
                  onChange={(e) => setCustomer((p) => ({ ...p, address: e.target.value }))}
                  placeholder={lang === 'bn' ? 'ক্রেতার ঠিকানা' : 'Customer address'}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#0B0B0E] border border-[#D4AF37]/25 focus:border-[#E5C158] outline-none text-sm text-[#F5EFE6]"
                />
              </div>
            </div>
          </section>

          {/* Items Builder */}
          <section className="gold-card rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#F5EFE6]">
                {lang === 'bn' ? 'গহনা / পণ্যের তালিকা' : 'Items List'}
              </h3>

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => addMetalRow('gold')}
                  className="px-2.5 py-1.5 rounded-xl bg-[#D4AF37]/15 hover:bg-[#D4AF37]/30 text-[#F8E7A6] border border-[#D4AF37]/30 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t.common.gold}</span>
                </button>
                <button
                  type="button"
                  onClick={() => addMetalRow('silver')}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-400/15 hover:bg-slate-400/25 text-slate-200 border border-white/15 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t.common.silver}</span>
                </button>
                <button
                  type="button"
                  onClick={() => addMetalRow('other')}
                  className="px-2.5 py-1.5 rounded-xl bg-[#191922] hover:bg-[#252530] text-[#CBD5E1] border border-white/10 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{lang === 'bn' ? 'কাস্টম' : 'Custom'}</span>
                </button>
              </div>
            </div>

            {history.length > 0 && (
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-[#E5C158] shrink-0" />
                <select
                  defaultValue=""
                  onChange={(e) => {
                    if (e.target.value) {
                      handleImportHistory(e.target.value);
                      e.target.value = '';
                    }
                  }}
                  className="flex-1 px-3 py-2 rounded-xl bg-[#0B0B0E] border border-[#D4AF37]/25 text-xs text-[#CBD5E1] outline-none cursor-pointer"
                >
                  <option value="">
                    {lang === 'bn'
                      ? 'হিসাবের ইতিহাস থেকে আইটেম যোগ করুন...'
                      : 'Import item from calculation history...'}
                  </option>
                  {history.slice(0, 15).map((h) => (
                    <option key={h.id} value={h.id}>
                      {(lang === 'bn' ? h.gradeLabelBn : h.gradeLabelEn) +
                        ` — ${h.inputWeightText} (${formatBDT(h.totalAmount, lang)})`}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-3">
              {items.map((item, idx) => {
                const dec = gramsToDecomposed(item.weightGrams);
                const lineComputed = totals.lines[idx];
                const gradeOptions =
                  item.metal === 'gold'
                    ? goldPrices
                    : item.metal === 'silver'
                      ? silverPrices
                      : [];

                return (
                  <div
                    key={item.id}
                    className="rounded-xl bg-[#0D0D12] border border-[#D4AF37]/20 p-3.5 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#E5C158]">
                        {lang === 'bn' ? `আইটেম #${idx + 1}` : `Item #${idx + 1}`}
                        {lineComputed && lineComputed.lineTotal > 0
                          ? ` • ${formatBDT(lineComputed.lineTotal, lang)}`
                          : ''}
                      </span>
                      {items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/25 text-red-400 cursor-pointer"
                          aria-label={t.common.delete}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                      {gradeOptions.length > 0 && (
                        <div className="sm:col-span-5">
                          <label className="block text-[10px] text-[#94A3B8] mb-1">
                            {lang === 'bn' ? 'ক্যারেট / গ্রেড' : 'Grade'}
                          </label>
                          <select
                            value={item.gradeId ?? ''}
                            onChange={(e) => handleGradeSelect(item, e.target.value)}
                            className="w-full px-2.5 py-2 rounded-lg bg-[#08080B] border border-[#D4AF37]/25 text-xs text-[#F5EFE6] outline-none"
                          >
                            {gradeOptions.map((g) => (
                              <option key={g.id} value={g.id}>
                                {lang === 'bn' ? g.nameBn : g.nameEn}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                      <div className={gradeOptions.length > 0 ? 'sm:col-span-7' : 'sm:col-span-12'}>
                        <label className="block text-[10px] text-[#94A3B8] mb-1">
                          {lang === 'bn' ? 'গহনা / পণ্যের বিবরণ' : 'Item Description'}
                        </label>
                        <input
                          type="text"
                          value={item.description}
                          onChange={(e) => updateItem(item.id, { description: e.target.value })}
                          placeholder={
                            lang === 'bn'
                              ? 'যেমন: ২২ ক্যারেট সোনার আংটি / চেইন'
                              : 'e.g. 22K Gold Ring / Chain'
                          }
                          className="w-full px-2.5 py-2 rounded-lg bg-[#08080B] border border-[#D4AF37]/25 focus:border-[#E5C158] outline-none text-xs text-[#F5EFE6]"
                        />
                      </div>
                    </div>

                    {/* Weight: Bhori-Ana-Roti-Point + Gram */}
                    <div className="grid grid-cols-5 gap-2">
                      <div>
                        <label className="block text-[10px] text-[#94A3B8] mb-1">
                          {t.units.bhori}
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          inputMode="decimal"
                          value={dec.bhori || ''}
                          onChange={(e) =>
                            handleTraditionalWeightChange(item, 'bhori', e.target.value)
                          }
                          placeholder="0"
                          className="w-full px-2 py-1.5 rounded-lg bg-[#08080B] border border-white/10 text-xs font-semibold text-[#F5EFE6] tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-[#94A3B8] mb-1">
                          {t.units.ana}
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          inputMode="decimal"
                          value={dec.ana || ''}
                          onChange={(e) =>
                            handleTraditionalWeightChange(item, 'ana', e.target.value)
                          }
                          placeholder="0"
                          className="w-full px-2 py-1.5 rounded-lg bg-[#08080B] border border-white/10 text-xs font-semibold text-[#F5EFE6] tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-[#94A3B8] mb-1">
                          {t.units.roti}
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          inputMode="decimal"
                          value={dec.roti || ''}
                          onChange={(e) =>
                            handleTraditionalWeightChange(item, 'roti', e.target.value)
                          }
                          placeholder="0"
                          className="w-full px-2 py-1.5 rounded-lg bg-[#08080B] border border-white/10 text-xs font-semibold text-[#F5EFE6] tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-[#94A3B8] mb-1">
                          {t.units.point}
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          inputMode="decimal"
                          value={dec.point || ''}
                          onChange={(e) =>
                            handleTraditionalWeightChange(item, 'point', e.target.value)
                          }
                          placeholder="0"
                          className="w-full px-2 py-1.5 rounded-lg bg-[#08080B] border border-white/10 text-xs font-semibold text-[#F5EFE6] tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-[#E5C158] mb-1">
                          {t.units.gram}
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          inputMode="decimal"
                          value={item.weightGrams || ''}
                          onChange={(e) =>
                            updateItem(item.id, {
                              weightGrams: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          placeholder="0"
                          className="w-full px-2 py-1.5 rounded-lg bg-[#08080B] border border-[#D4AF37]/30 text-xs font-semibold text-[#F8E7A6] tabular-nums"
                        />
                      </div>
                    </div>

                    {/* Rate & Charges */}
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-[10px] text-[#94A3B8] mb-1">
                          {lang === 'bn' ? 'দর / ভরি (৳)' : 'Rate / Bhori (৳)'}
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          inputMode="decimal"
                          value={item.ratePerBhori || ''}
                          onChange={(e) =>
                            updateItem(item.id, {
                              ratePerBhori: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          placeholder="0"
                          className="w-full px-2.5 py-1.5 rounded-lg bg-[#08080B] border border-white/10 text-xs font-semibold text-[#F5EFE6] tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-[#94A3B8] mb-1">
                          {lang === 'bn' ? 'মজুরি (৳)' : 'Making (৳)'}
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          inputMode="decimal"
                          value={item.makingCharge || ''}
                          onChange={(e) =>
                            updateItem(item.id, {
                              makingCharge: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          placeholder="0"
                          className="w-full px-2.5 py-1.5 rounded-lg bg-[#08080B] border border-white/10 text-xs font-semibold text-[#F5EFE6] tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-[#94A3B8] mb-1">
                          {lang === 'bn' ? 'পাথর / অন্যান্য (৳)' : 'Other (৳)'}
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          inputMode="decimal"
                          value={item.otherCharge || ''}
                          onChange={(e) =>
                            updateItem(item.id, {
                              otherCharge: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          placeholder="0"
                          className="w-full px-2.5 py-1.5 rounded-lg bg-[#08080B] border border-white/10 text-xs font-semibold text-[#F5EFE6] tabular-nums"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* VAT, Discount, Payment & Note */}
          <section className="gold-card rounded-2xl p-4 sm:p-5 space-y-3">
            <h3 className="text-sm font-bold text-[#F5EFE6]">
              {lang === 'bn' ? 'ভ্যাট, ছাড় ও পেমেন্ট' : 'VAT, Discount & Payment'}
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] text-[#94A3B8]">
                    {lang === 'bn' ? 'ভ্যাট (%)' : 'VAT (%)'}
                  </label>
                  <button
                    type="button"
                    onClick={() => setVatPercent(vatPercent === '5' ? '0' : '5')}
                    className="text-[10px] px-1.5 py-0.5 rounded bg-[#D4AF37]/15 text-[#F8E7A6] cursor-pointer"
                  >
                    5%
                  </button>
                </div>
                <input
                  type="number"
                  min="0"
                  step="any"
                  inputMode="decimal"
                  value={vatPercent}
                  onChange={(e) => setVatPercent(e.target.value)}
                  placeholder="0"
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0B0E] border border-[#D4AF37]/25 text-xs font-semibold text-[#F5EFE6] tabular-nums"
                />
              </div>

              <div>
                <label className="block text-[11px] text-[#94A3B8] mb-1">
                  {lang === 'bn' ? 'ছাড় (৳)' : 'Discount (৳)'}
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  inputMode="decimal"
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value)}
                  placeholder="0"
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0B0E] border border-[#D4AF37]/25 text-xs font-semibold text-[#F5EFE6] tabular-nums"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] text-[#94A3B8]">
                    {lang === 'bn' ? 'জমা (৳)' : 'Paid (৳)'}
                  </label>
                  <button
                    type="button"
                    onClick={() => setPaidAmount(String(totals.grandTotal))}
                    className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 cursor-pointer"
                  >
                    {lang === 'bn' ? 'পুরো' : 'Full'}
                  </button>
                </div>
                <input
                  type="number"
                  min="0"
                  step="any"
                  inputMode="decimal"
                  value={paidAmount}
                  onChange={(e) => setPaidAmount(e.target.value)}
                  placeholder="0"
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0B0E] border border-emerald-500/30 text-xs font-semibold text-emerald-300 tabular-nums"
                />
              </div>

              <div>
                <label className="block text-[11px] text-[#94A3B8] mb-1">
                  {lang === 'bn' ? 'মাধ্যম' : 'Method'}
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as ReceiptPaymentMethod)}
                  className="w-full px-2.5 py-2 rounded-xl bg-[#0B0B0E] border border-[#D4AF37]/25 text-xs text-[#F5EFE6] outline-none"
                >
                  <option value="cash">{getPaymentMethodLabel('cash', lang)}</option>
                  <option value="bkash">{getPaymentMethodLabel('bkash', lang)}</option>
                  <option value="nagad">{getPaymentMethodLabel('nagad', lang)}</option>
                  <option value="bank">{getPaymentMethodLabel('bank', lang)}</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] text-[#94A3B8] mb-1">
                {lang === 'bn' ? 'নোট / ওয়ারেন্টি তথ্য (ঐচ্ছিক)' : 'Notes / Warranty (Optional)'}
              </label>
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={
                  lang === 'bn'
                    ? 'যেমন: হলমার্ক নিশ্চিত, গহনা পরিবর্তনে মেমো সাথে আনবেন...'
                    : 'e.g. Hallmark verified, bring this slip for exchange...'
                }
                className="w-full px-3 py-2 rounded-xl bg-[#0B0B0E] border border-[#D4AF37]/25 focus:border-[#E5C158] outline-none text-xs text-[#F5EFE6]"
              />
            </div>
          </section>
        </div>

        {/* RIGHT: Download Actions & Live Slip Preview */}
        <div className="xl:col-span-6 space-y-4">
          {/* Download / Print Bar */}
          <div className="gold-card rounded-2xl p-4 space-y-3 no-print">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={exporting !== null}
                onClick={handleDownloadPdf}
                className="flex-1 min-w-[140px] py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#B38B22] hover:brightness-110 disabled:opacity-50 text-[#0A0A0C] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>
                  {exporting === 'pdf'
                    ? lang === 'bn'
                      ? 'PDF হচ্ছে...'
                      : 'Exporting...'
                    : lang === 'bn'
                      ? 'PDF ডাউনলোড'
                      : 'Download PDF'}
                </span>
              </button>

              <button
                type="button"
                disabled={exporting !== null}
                onClick={handleDownloadPng}
                className="py-2.5 px-4 rounded-xl bg-[#191922] hover:bg-[#232330] disabled:opacity-50 text-[#F8E7A6] border border-[#D4AF37]/30 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <ImageIcon className="w-4 h-4" />
                <span>
                  {exporting === 'png'
                    ? lang === 'bn'
                      ? 'PNG হচ্ছে...'
                      : 'Exporting...'
                    : lang === 'bn'
                      ? 'PNG ছবি'
                      : 'PNG Image'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="py-2.5 px-3.5 rounded-xl bg-[#191922] hover:bg-[#232330] text-[#CBD5E1] border border-white/10 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>{lang === 'bn' ? 'প্রিন্ট' : 'Print'}</span>
              </button>

              <button
                type="button"
                onClick={handleCopyText}
                className="py-2.5 px-3.5 rounded-xl bg-[#191922] hover:bg-[#232330] text-[#CBD5E1] border border-white/10 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? t.common.copied : t.common.copy}</span>
              </button>
            </div>

            {exportError && <p className="text-xs text-red-400">{exportError}</p>}
          </div>

          {/* Printable White-Paper Receipt Preview */}
          <div
            id="printable-receipt"
            className="bg-white text-slate-900 rounded-2xl border-2 border-[#D4AF37] shadow-2xl overflow-hidden"
          >
            {/* Dark Gold Header */}
            <div className="bg-[#111116] text-white px-5 py-5 border-b-4 border-[#D4AF37] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src="/icons/aurix-logo.jpg"
                  alt="Logo"
                  className="w-12 h-12 rounded-xl object-cover border border-[#D4AF37]/60 shrink-0"
                />
                <div>
                  <h3 className="text-lg font-bold text-[#F8E7A6] leading-tight">
                    {shop.name.trim() || 'AURIX Commodity Calculator'}
                  </h3>
                  {shop.address.trim() && (
                    <p className="text-xs text-slate-300 mt-0.5">{shop.address.trim()}</p>
                  )}
                  {shop.phone.trim() && (
                    <p className="text-xs text-slate-300">
                      {lang === 'bn' ? 'ফোন:' : 'Phone:'} {shop.phone.trim()}
                    </p>
                  )}
                </div>
              </div>

              <div className="sm:text-right">
                <p className="text-xs font-bold uppercase tracking-wider text-[#D4AF37] flex items-center sm:justify-end gap-1">
                  <FileText className="w-3.5 h-3.5" />
                  <span>{lang === 'bn' ? 'বিক্রয় রিসিট / মেমো' : 'SALES RECEIPT / SLIP'}</span>
                </p>
                <p className="text-sm font-bold text-white tabular-nums mt-0.5">{receiptData.memoNo}</p>
                <p className="text-[11px] text-slate-400">{formatDateTime(issuedAt, lang)}</p>
              </div>
            </div>

            <div className="p-5 space-y-4">
              {/* Customer & Status Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-7 rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#8A6612]">
                    {lang === 'bn' ? 'ক্রেতার তথ্য' : 'Customer Details'}
                  </p>
                  <p className="text-sm font-bold text-slate-900">
                    {customer.name.trim() || (lang === 'bn' ? 'নগদ ক্রেতা' : 'Walk-in Customer')}
                  </p>
                  <p className="text-xs text-slate-600">
                    {lang === 'bn' ? 'মোবাইল:' : 'Phone:'} {customer.phone.trim() || '—'}
                  </p>
                  {customer.address.trim() && (
                    <p className="text-xs text-slate-600">
                      {lang === 'bn' ? 'ঠিকানা:' : 'Address:'} {customer.address.trim()}
                    </p>
                  )}
                </div>

                <div className="sm:col-span-5 rounded-xl bg-slate-50 border border-slate-200 p-3 flex flex-col justify-between">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#8A6612]">
                      {lang === 'bn' ? 'পেমেন্ট তথ্য' : 'Payment Info'}
                    </p>
                    <p className="text-xs text-slate-700 mt-1">
                      {lang === 'bn' ? 'মাধ্যম:' : 'Method:'}{' '}
                      <span className="font-semibold">
                        {getPaymentMethodLabel(paymentMethod, lang)}
                      </span>
                    </p>
                  </div>
                  <div className="mt-2">
                    <span
                      className={`inline-block px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                        totals.status === 'paid'
                          ? 'bg-emerald-100 text-emerald-800'
                          : totals.status === 'partial'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {totals.status === 'paid'
                        ? lang === 'bn'
                          ? 'পরিশোধিত (PAID)'
                          : 'PAID'
                        : totals.status === 'partial'
                          ? lang === 'bn'
                            ? 'আংশিক পরিশোধ'
                            : 'PARTIAL'
                          : lang === 'bn'
                            ? 'বাকি (DUE)'
                            : 'DUE'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Items Table */}
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-[#18181F] text-[#F8E7A6]">
                      <th className="py-2.5 px-2.5 text-left font-bold">#</th>
                      <th className="py-2.5 px-2.5 text-left font-bold">
                        {lang === 'bn' ? 'বিবরণ' : 'Item'}
                      </th>
                      <th className="py-2.5 px-2.5 text-left font-bold">
                        {lang === 'bn' ? 'ওজন' : 'Weight'}
                      </th>
                      <th className="py-2.5 px-2.5 text-right font-bold">
                        {lang === 'bn' ? 'দর/ভরি' : 'Rate'}
                      </th>
                      <th className="py-2.5 px-2.5 text-right font-bold">
                        {lang === 'bn' ? 'মজুরি' : 'Charges'}
                      </th>
                      <th className="py-2.5 px-2.5 text-right font-bold">
                        {lang === 'bn' ? 'মোট' : 'Amount'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {totals.lines.map((line, i) => (
                      <tr key={line.item.id} className={i % 2 === 1 ? 'bg-slate-50/70' : ''}>
                        <td className="py-2.5 px-2.5 text-slate-500 font-semibold">{i + 1}</td>
                        <td className="py-2.5 px-2.5">
                          <p className="font-semibold text-slate-900">
                            {line.item.description.trim() || line.item.gradeLabel || '—'}
                          </p>
                          {line.item.description.trim() && line.item.gradeLabel && (
                            <p className="text-[11px] text-slate-500">{line.item.gradeLabel}</p>
                          )}
                        </td>
                        <td className="py-2.5 px-2.5">
                          <p className="font-semibold text-slate-800">
                            {line.item.weightGrams > 0
                              ? formatDecomposedWeight(line.item.weightGrams, lang)
                              : '—'}
                          </p>
                          {line.item.weightGrams > 0 && (
                            <p className="text-[11px] text-slate-500 tabular-nums">
                              {formatNumberLocale(line.item.weightGrams, lang, 3)} {t.units.gram}
                            </p>
                          )}
                        </td>
                        <td className="py-2.5 px-2.5 text-right text-slate-700 tabular-nums">
                          {formatBDT(line.item.ratePerBhori, lang)}
                        </td>
                        <td className="py-2.5 px-2.5 text-right text-slate-700 tabular-nums">
                          {formatBDT(line.chargesAmount, lang)}
                        </td>
                        <td className="py-2.5 px-2.5 text-right font-bold text-slate-900 tabular-nums">
                          {formatBDT(line.lineTotal, lang)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Totals Summary */}
              <div className="flex justify-end">
                <div className="w-full sm:w-72 rounded-xl bg-slate-50 border border-[#D4AF37]/60 p-3.5 space-y-1.5 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>{lang === 'bn' ? 'সাবটোটাল' : 'Subtotal'}</span>
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {formatBDT(totals.subtotal, lang)}
                    </span>
                  </div>
                  {totals.vatAmount > 0 && (
                    <div className="flex justify-between text-slate-600">
                      <span>
                        {lang === 'bn' ? 'ভ্যাট' : 'VAT'} ({vatPercent}%)
                      </span>
                      <span className="font-semibold text-slate-900 tabular-nums">
                        {formatBDT(totals.vatAmount, lang)}
                      </span>
                    </div>
                  )}
                  {totals.discount > 0 && (
                    <div className="flex justify-between text-amber-700">
                      <span>{lang === 'bn' ? 'ছাড়' : 'Discount'}</span>
                      <span className="font-semibold tabular-nums">
                        -{formatBDT(totals.discount, lang)}
                      </span>
                    </div>
                  )}
                  <div className="pt-2 border-t border-slate-300 flex justify-between text-sm font-bold text-slate-900">
                    <span>{lang === 'bn' ? 'সর্বমোট' : 'Grand Total'}</span>
                    <span className="tabular-nums">{formatBDT(totals.grandTotal, lang)}</span>
                  </div>
                  <div className="flex justify-between text-emerald-700 font-semibold">
                    <span>{lang === 'bn' ? 'জমা / পরিশোধ' : 'Paid'}</span>
                    <span className="tabular-nums">{formatBDT(totals.paidAmount, lang)}</span>
                  </div>
                  {totals.dueAmount > 0 && (
                    <div className="flex justify-between text-red-700 font-bold">
                      <span>{lang === 'bn' ? 'বাকি' : 'Balance Due'}</span>
                      <span className="tabular-nums">{formatBDT(totals.dueAmount, lang)}</span>
                    </div>
                  )}
                  {totals.changeAmount > 0 && (
                    <div className="flex justify-between text-sky-700 font-semibold">
                      <span>{lang === 'bn' ? 'ফেরত' : 'Change'}</span>
                      <span className="tabular-nums">{formatBDT(totals.changeAmount, lang)}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Note */}
              {note.trim() && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-slate-700">
                  <span className="font-bold text-amber-900">
                    {lang === 'bn' ? 'নোট / ওয়ারেন্টি: ' : 'Notes / Warranty: '}
                  </span>
                  <span>{note.trim()}</span>
                </div>
              )}

              {/* Signatures */}
              <div className="pt-8 pb-2 flex items-end justify-between gap-6 text-xs text-slate-600">
                <div className="w-40 border-t border-slate-400 pt-1.5 text-center font-semibold">
                  {lang === 'bn' ? 'ক্রেতার স্বাক্ষর' : 'Customer Signature'}
                </div>
                <div className="w-40 border-t border-slate-400 pt-1.5 text-center font-semibold">
                  {lang === 'bn' ? 'বিক্রেতার স্বাক্ষর' : 'Authorized Signature'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
