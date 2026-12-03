import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookmarkPlus,
  Check,
  Coins,
  Copy,
  Receipt,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { MetalType, NavSection, ReceiptLineItem, WeightUnit } from '../types/jewellery';
import {
  bhoriPriceToGramPrice,
  calculateMetalPrice,
  componentsToGrams,
  convertAllFromGrams,
  formatBDT,
  formatDecomposedWeight,
  formatNumberLocale,
  roundTo,
  unitToGrams,
} from '../utils/weight';
import { ArithmeticHelper, WeightMathHelper } from './CalculatorHelpers';

interface MetalCalculatorViewProps {
  metal: MetalType;
  onNavigate: (section: NavSection) => void;
  onCreateReceipt?: (item: ReceiptLineItem) => void;
}

const ALL_UNITS: WeightUnit[] = ['bhori', 'ana', 'roti', 'point', 'gram'];

export const MetalCalculatorView: React.FC<MetalCalculatorViewProps> = ({
  metal,
  onNavigate,
  onCreateReceipt,
}) => {
  const { t, lang, goldPrices, silverPrices, settings, recordCalculation } = useApp();

  const grades = useMemo(
    () =>
      metal === 'gold'
        ? goldPrices.map((g) => ({
            id: g.id,
            nameEn: g.nameEn,
            nameBn: g.nameBn,
            pricePerGram: g.pricePerGram,
            pricePerBhori: g.pricePerBhori,
          }))
        : silverPrices.map((s) => ({
            id: s.id,
            nameEn: s.nameEn,
            nameBn: s.nameBn,
            pricePerGram: s.pricePerGram,
            pricePerBhori: s.pricePerBhori,
          })),
    [metal, goldPrices, silverPrices]
  );

  const defaultGradeId =
    metal === 'gold'
      ? grades.find((g) => g.id === '22K')?.id ?? grades[0]?.id ?? ''
      : grades[0]?.id ?? '';

  const [selectedGradeId, setSelectedGradeId] = useState<string>(defaultGradeId);
  const [customBhoriRate, setCustomBhoriRate] = useState<string>('');
  const [isCustomRateEdited, setIsCustomRateEdited] = useState(false);

  const [inputMode, setInputMode] = useState<'single' | 'traditional'>('traditional');
  const [singleWeight, setSingleWeight] = useState('');
  const [singleUnit, setSingleUnit] = useState<WeightUnit>(settings.defaultWeightUnit);

  const [compBhori, setCompBhori] = useState('');
  const [compAna, setCompAna] = useState('');
  const [compRoti, setCompRoti] = useState('');
  const [compPoint, setCompPoint] = useState('');

  const [percentSign, setPercentSign] = useState<'+' | '-'>('+');
  const [percentValue, setPercentValue] = useState('');

  const [copied, setCopied] = useState(false);
  const [historyFeedback, setHistoryFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!grades.some((g) => g.id === selectedGradeId) && grades[0]) {
      setSelectedGradeId(grades[0].id);
    }
  }, [grades, selectedGradeId]);

  const activeGrade = grades.find((g) => g.id === selectedGradeId) ?? grades[0];

  useEffect(() => {
    if (!isCustomRateEdited && activeGrade) {
      setCustomBhoriRate(activeGrade.pricePerBhori > 0 ? String(activeGrade.pricePerBhori) : '');
    }
  }, [activeGrade, isCustomRateEdited]);

  const parsedCustomBhori = Number(customBhoriRate);
  const effectiveRatePerBhori =
    customBhoriRate.trim() !== '' && Number.isFinite(parsedCustomBhori) && parsedCustomBhori >= 0
      ? parsedCustomBhori
      : 0;
  const effectiveRatePerGram =
    isCustomRateEdited || !activeGrade || effectiveRatePerBhori !== activeGrade.pricePerBhori
      ? bhoriPriceToGramPrice(effectiveRatePerBhori)
      : activeGrade.pricePerGram;

  const totalGrams = useMemo(() => {
    if (inputMode === 'single') {
      const val = Number(singleWeight);
      return Number.isFinite(val) && val > 0 ? unitToGrams(val, singleUnit) : 0;
    }
    return componentsToGrams({
      bhori: Number(compBhori) || 0,
      ana: Number(compAna) || 0,
      roti: Number(compRoti) || 0,
      point: Number(compPoint) || 0,
    });
  }, [inputMode, singleWeight, singleUnit, compBhori, compAna, compRoti, compPoint]);

  const converted = useMemo(() => convertAllFromGrams(totalGrams), [totalGrams]);

  const baseAmount = calculateMetalPrice(totalGrams, effectiveRatePerGram);
  const pctNum = Number(percentValue);
  const validPct = Number.isFinite(pctNum) && pctNum > 0 ? pctNum : 0;
  const pctAmount = roundTo((baseAmount * validPct) / 100, 2);
  const finalAmount =
    percentSign === '+' ? roundTo(baseAmount + pctAmount, 2) : Math.max(0, roundTo(baseAmount - pctAmount, 2));

  const inputWeightText =
    inputMode === 'single'
      ? `${singleWeight || '0'} ${t.units[singleUnit]}`
      : formatDecomposedWeight(totalGrams, lang);

  const handleClear = () => {
    setSingleWeight('');
    setCompBhori('');
    setCompAna('');
    setCompRoti('');
    setCompPoint('');
    setPercentValue('');
    setHistoryFeedback(null);
  };

  const handleApplyHelperGrams = (grams: number) => {
    setInputMode('single');
    setSingleUnit('gram');
    setSingleWeight(String(grams));
  };

  const handleCopy = async () => {
    if (!activeGrade) return;
    const gradeLabel = lang === 'bn' ? activeGrade.nameBn : activeGrade.nameEn;
    const summaryLines = [
      `${t.appName} — ${metal === 'gold' ? t.common.gold : t.common.silver}`,
      `${gradeLabel}`,
      `${t.calculator.enterWeight}: ${formatDecomposedWeight(totalGrams, lang)} (${formatNumberLocale(
        totalGrams,
        lang,
        4
      )} ${t.units.gram})`,
      `${t.calculator.savedRate}: ${formatBDT(effectiveRatePerBhori, lang)} / ${t.units.bhori}`,
      `${t.calculator.estimatedValue}: ${formatBDT(finalAmount, lang)}`,
    ];

    try {
      await navigator.clipboard.writeText(summaryLines.join('\n'));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleSaveHistory = async () => {
    if (!activeGrade || totalGrams <= 0) return;

    const fingerprint = `${metal}|${activeGrade.id}|${roundTo(totalGrams, 6)}|${effectiveRatePerGram}|${finalAmount}|${validPct}${percentSign}`;
    const result = await recordCalculation({
      fingerprint,
      metal,
      gradeId: activeGrade.id,
      gradeLabelEn: activeGrade.nameEn,
      gradeLabelBn: activeGrade.nameBn,
      inputWeightText,
      weightGrams: roundTo(totalGrams, 6),
      ratePerGram: effectiveRatePerGram,
      ratePerBhori: effectiveRatePerBhori,
      totalAmount: finalAmount,
      operationSummary:
        validPct > 0 ? `${percentSign}${validPct}% (${formatBDT(pctAmount, lang)})` : undefined,
    });

    setHistoryFeedback(
      result.duplicate ? t.calculator.duplicateHistoryInfo : t.calculator.savedToHistory
    );
    window.setTimeout(() => setHistoryFeedback(null), 3000);
  };

  const handleCreateReceipt = () => {
    if (!activeGrade || totalGrams <= 0 || !onCreateReceipt) return;
    const gradeLabel = lang === 'bn' ? activeGrade.nameBn : activeGrade.nameEn;
    onCreateReceipt({
      id: `rItem_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      description: gradeLabel,
      metal,
      gradeId: activeGrade.id,
      gradeLabel,
      weightGrams: roundTo(totalGrams, 5),
      ratePerBhori: effectiveRatePerBhori,
      makingCharge: percentSign === '+' ? pctAmount : 0,
      otherCharge: 0,
    });
  };

  const isGold = metal === 'gold';

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className={`p-3 rounded-2xl ${
              isGold ? 'bg-[#D4AF37]/15 text-[#E5C158]' : 'bg-slate-300/15 text-slate-200'
            }`}
          >
            {isGold ? <Coins className="w-6 h-6" /> : <Sparkles className="w-6 h-6" />}
          </div>
          <div>
            <h2 className="text-2xl font-bold gold-gradient-text font-display">
              {isGold ? t.calculator.goldTitle : t.calculator.silverTitle}
            </h2>
            {activeGrade && (
              <p className="text-xs sm:text-sm text-[#94A3B8]">
                {t.calculator.savedRate}: {formatBDT(effectiveRatePerBhori, lang)} / {t.units.bhori} (
                {formatBDT(effectiveRatePerGram, lang)} / {t.units.gram})
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Warning if active price is 0 */}
      {effectiveRatePerBhori <= 0 && (
        <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-2.5 text-amber-200 text-xs sm:text-sm">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{t.calculator.noRateWarning}</span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate(isGold ? 'gold-price' : 'silver-price')}
            className="px-4 py-2 rounded-xl bg-[#D4AF37] text-[#0A0A0C] text-xs font-bold shrink-0 cursor-pointer"
          >
            {t.prices.editPrice}
          </button>
        </div>
      )}

      {/* Main Calculator Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Input Controls */}
        <div className="lg:col-span-7 gold-card rounded-2xl p-5 space-y-5">
          {/* Grade Selection */}
          <div>
            <label className="block text-xs font-semibold text-[#CBD5E1] mb-2">
              {t.calculator.selectGrade}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {grades.map((g) => {
                const active = activeGrade?.id === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => {
                      setSelectedGradeId(g.id);
                      setIsCustomRateEdited(false);
                      setCustomBhoriRate(g.pricePerBhori > 0 ? String(g.pricePerBhori) : '');
                    }}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                      active
                        ? 'bg-[#D4AF37]/20 border-[#E5C158] text-[#F8E7A6]'
                        : 'bg-[#0D0D11] border-white/10 text-[#CBD5E1] hover:border-[#D4AF37]/40'
                    }`}
                  >
                    <p className="text-sm font-bold truncate">{lang === 'bn' ? g.nameBn : g.nameEn}</p>
                    <p className="text-[11px] text-[#94A3B8] mt-0.5 tabular-nums">
                      {formatBDT(g.pricePerBhori, lang)}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Direct 1-Bhori Rate Input (Custom or Saved) */}
          <div className="rounded-xl bg-[#0D0D11] border border-[#D4AF37]/30 p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <label className="text-xs font-semibold text-[#F8E7A6]">
                {t.calculator.customBhoriRateLabel}
              </label>
              {isCustomRateEdited && activeGrade && (
                <button
                  type="button"
                  onClick={() => {
                    setIsCustomRateEdited(false);
                    setCustomBhoriRate(
                      activeGrade.pricePerBhori > 0 ? String(activeGrade.pricePerBhori) : ''
                    );
                  }}
                  className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-[#D4AF37]/15 text-[#E5C158] hover:bg-[#D4AF37]/30 cursor-pointer"
                >
                  {t.calculator.useSavedRate}
                </button>
              )}
            </div>
            <div className="flex items-center gap-3">
              <input
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                value={customBhoriRate}
                onChange={(e) => {
                  setIsCustomRateEdited(true);
                  setCustomBhoriRate(e.target.value);
                }}
                placeholder="0"
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#0B0B0E] border border-[#D4AF37]/35 focus:border-[#E5C158] outline-none text-lg font-bold text-[#F5EFE6] tabular-nums"
              />
              <div className="text-right shrink-0">
                <p className="text-[10px] text-[#94A3B8]">{t.common.perGram}</p>
                <p className="text-xs font-bold text-[#E5C158] tabular-nums">
                  {formatBDT(effectiveRatePerGram, lang)}
                </p>
              </div>
            </div>
            {isCustomRateEdited && (
              <p className="text-[11px] text-emerald-300">{t.calculator.customRateActive}</p>
            )}
          </div>

          {/* Input Mode Switcher */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-[#CBD5E1]">
                {t.calculator.weightInputMode}
              </label>
              <div className="inline-flex rounded-xl bg-[#0D0D11] border border-[#D4AF37]/25 p-0.5">
                <button
                  type="button"
                  onClick={() => setInputMode('single')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    inputMode === 'single' ? 'bg-[#D4AF37] text-[#0A0A0C]' : 'text-[#CBD5E1]'
                  }`}
                >
                  {t.calculator.singleUnitMode}
                </button>
                <button
                  type="button"
                  onClick={() => setInputMode('traditional')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    inputMode === 'traditional' ? 'bg-[#D4AF37] text-[#0A0A0C]' : 'text-[#CBD5E1]'
                  }`}
                >
                  {t.calculator.traditionalMode}
                </button>
              </div>
            </div>

            {inputMode === 'single' ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] text-[#94A3B8] mb-1">
                    {t.calculator.enterWeight}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    inputMode="decimal"
                    value={singleWeight}
                    onChange={(e) => setSingleWeight(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-4 py-3 rounded-xl bg-[#0B0B0E] border border-[#D4AF37]/35 focus:border-[#E5C158] outline-none text-lg font-bold text-[#F5EFE6] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#94A3B8] mb-1">
                    {t.converter.selectInputUnit}
                  </label>
                  <select
                    value={singleUnit}
                    onChange={(e) => setSingleUnit(e.target.value as WeightUnit)}
                    className="w-full px-3.5 py-3 rounded-xl bg-[#0B0B0E] border border-[#D4AF37]/35 focus:border-[#E5C158] outline-none text-base font-semibold text-[#F8E7A6]"
                  >
                    {ALL_UNITS.map((u) => (
                      <option key={u} value={u}>
                        {t.units[u]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {(
                  [
                    ['bhori', compBhori, setCompBhori],
                    ['ana', compAna, setCompAna],
                    ['roti', compRoti, setCompRoti],
                    ['point', compPoint, setCompPoint],
                  ] as [WeightUnit, string, (v: string) => void][]
                ).map(([unit, val, setter]) => (
                  <div key={unit}>
                    <label className="block text-xs text-[#CBD5E1] mb-1">{t.units[unit]}</label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      inputMode="decimal"
                      value={val}
                      onChange={(e) => setter(e.target.value)}
                      placeholder="0"
                      className="w-full px-3 py-2.5 rounded-xl bg-[#0B0B0E] border border-[#D4AF37]/35 focus:border-[#E5C158] outline-none text-base font-bold text-[#F5EFE6] tabular-nums"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Optional Percentage Adjustment */}
          <div>
            <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
              {t.calculator.percentageLabel}
            </label>
            <div className="flex gap-2">
              <div className="inline-flex rounded-xl bg-[#0D0D11] border border-[#D4AF37]/25 p-0.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setPercentSign('+')}
                  className={`px-3.5 py-2 rounded-lg text-sm font-bold cursor-pointer ${
                    percentSign === '+' ? 'bg-[#D4AF37] text-[#0A0A0C]' : 'text-[#CBD5E1]'
                  }`}
                >
                  + %
                </button>
                <button
                  type="button"
                  onClick={() => setPercentSign('-')}
                  className={`px-3.5 py-2 rounded-lg text-sm font-bold cursor-pointer ${
                    percentSign === '-' ? 'bg-[#D4AF37] text-[#0A0A0C]' : 'text-[#CBD5E1]'
                  }`}
                >
                  − %
                </button>
              </div>
              <input
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                value={percentValue}
                onChange={(e) => setPercentValue(e.target.value)}
                placeholder="0%"
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#0B0B0E] border border-[#D4AF37]/25 focus:border-[#E5C158] outline-none text-base font-semibold text-[#F5EFE6] tabular-nums"
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              type="button"
              disabled={totalGrams <= 0}
              onClick={handleSaveHistory}
              className="flex-1 min-w-[160px] py-3 px-4 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#B38B22] hover:brightness-110 disabled:opacity-40 text-[#0A0A0C] text-sm font-bold inline-flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <BookmarkPlus className="w-4 h-4" />
              <span>{t.calculator.saveToHistory}</span>
            </button>

            <button
              type="button"
              disabled={totalGrams <= 0}
              onClick={handleCopy}
              className="py-3 px-4 rounded-xl bg-[#191922] hover:bg-[#232330] disabled:opacity-40 text-[#F8E7A6] border border-[#D4AF37]/30 text-sm font-semibold inline-flex items-center justify-center gap-2 transition cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? t.common.copied : t.common.copy}</span>
            </button>

            {onCreateReceipt && (
              <button
                type="button"
                disabled={totalGrams <= 0}
                onClick={handleCreateReceipt}
                className="py-3 px-4 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 disabled:opacity-40 text-emerald-300 border border-emerald-500/30 text-sm font-semibold inline-flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <Receipt className="w-4 h-4" />
                <span>{lang === 'bn' ? 'রিসিট তৈরি' : 'Create Slip'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleClear}
              className="py-3 px-4 rounded-xl bg-[#15151B] hover:bg-[#202028] text-[#CBD5E1] border border-white/10 text-sm font-medium inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{t.common.clear}</span>
            </button>
          </div>

          {historyFeedback && (
            <p className="text-xs font-semibold text-emerald-400 animate-fade-in-up">
              {historyFeedback}
            </p>
          )}
        </div>

        {/* Right: Detailed Calculation & All-Units Summary */}
        <div className="lg:col-span-5 space-y-4">
          <div className="gold-card rounded-2xl p-5 space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
              {t.calculator.estimatedValue}
            </p>
            <p className="text-3xl sm:text-4xl font-bold gold-gradient-text tabular-nums">
              {formatBDT(finalAmount, lang)}
            </p>

            <div className="rounded-xl bg-[#0C0C10] border border-[#D4AF37]/20 p-3.5 space-y-2 text-xs">
              <p className="font-semibold text-[#F8E7A6]">{t.calculator.detailedBreakdown}</p>
              <div className="flex justify-between text-[#CBD5E1]">
                <span>{lang === 'bn' ? 'মূল ধাতুর মূল্য' : 'Base Metal Value'}</span>
                <span className="font-semibold tabular-nums">{formatBDT(baseAmount, lang)}</span>
              </div>
              {validPct > 0 && (
                <div className="flex justify-between text-[#CBD5E1]">
                  <span>
                    {t.calculator.extraChargeOrDiscount} ({percentSign}
                    {formatNumberLocale(validPct, lang, 2)}%)
                  </span>
                  <span className="font-semibold tabular-nums">
                    {percentSign}
                    {formatBDT(pctAmount, lang)}
                  </span>
                </div>
              )}
              <div className="pt-2 border-t border-white/10 flex justify-between text-sm font-bold text-[#F5EFE6]">
                <span>{t.common.total}</span>
                <span className="text-[#F8E7A6] tabular-nums">{formatBDT(finalAmount, lang)}</span>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#CBD5E1]">
                {t.calculator.finalWeightAllUnits}
              </p>
              <div className="rounded-xl bg-[#0C0C10] border border-[#D4AF37]/20 p-3 text-sm font-bold text-[#F8E7A6]">
                {formatDecomposedWeight(totalGrams, lang)}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {ALL_UNITS.map((u) => (
                  <div
                    key={u}
                    className="rounded-xl bg-[#0D0D11] border border-white/10 px-3 py-2"
                  >
                    <p className="text-[10px] text-[#94A3B8]">{t.units[u]}</p>
                    <p className="text-xs sm:text-sm font-bold text-[#F5EFE6] tabular-nums">
                      {formatNumberLocale(u === 'gram' ? converted.grams : converted[u], lang, 5)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Helper Calculators: Weight Add/Sub + Standard Arithmetic */}
      <div className="space-y-3">
        <h3 className="text-base font-bold text-[#F5EFE6]">{t.calculator.mathToolsTitle}</h3>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <WeightMathHelper onApplyGrams={handleApplyHelperGrams} />
          <ArithmeticHelper />
        </div>
      </div>
    </div>
  );
};
