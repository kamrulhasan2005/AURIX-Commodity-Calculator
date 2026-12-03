import React, { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Bot,
  Calculator,
  CalendarClock,
  Coins,
  DatabaseBackup,
  Droplets,
  History,
  Info,
  Package,
  Receipt,
  Scale,
  Settings,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { DollarRateWidget } from '../components/DollarRateWidget';
import { FetchBajusBanner } from '../components/FetchBajusBanner';
import { useApp } from '../context/AppContext';
import type { NavSection } from '../types/jewellery';
import type { ChartAsset } from '../utils/bajus.mjs';
import {
  calculateMetalPrice,
  formatBDT,
  formatDateTime,
  formatDecomposedWeight,
  formatNumberLocale,
  formatUSD,
  roundTo,
} from '../utils/weight';
import { LITERS_PER_BARREL } from './MarketGraphPage';

interface DashboardPageProps {
  onNavigate: (section: NavSection, chartAsset?: ChartAsset) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigate }) => {
  const { t, lang, goldPrices, silverPrices, stock, history, settings } = useApp();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const gold22k = goldPrices.find((g) => g.id === '22K') ?? goldPrices[0];
  const primarySilver = silverPrices[0];

  const goldPriceMap = new Map(goldPrices.map((g) => [g.id, g]));
  const silverPriceMap = new Map(silverPrices.map((s) => [s.id, s]));

  const goldStockEntries = stock.filter((s) => s.metal === 'gold');
  const silverStockEntries = stock.filter((s) => s.metal === 'silver');

  const totalGoldGrams = goldStockEntries.reduce((sum, s) => sum + s.weightGrams, 0);
  const totalSilverGrams = silverStockEntries.reduce((sum, s) => sum + s.weightGrams, 0);

  const totalGoldValue = goldStockEntries.reduce((sum, s) => {
    const price = goldPriceMap.get(s.gradeId as typeof goldPrices[number]['id']);
    return sum + calculateMetalPrice(s.weightGrams, price?.pricePerGram ?? 0);
  }, 0);

  const totalSilverValue = silverStockEntries.reduce((sum, s) => {
    const price = silverPriceMap.get(s.gradeId);
    return sum + calculateMetalPrice(s.weightGrams, price?.pricePerGram ?? 0);
  }, 0);

  const liveDateTime = new Intl.DateTimeFormat(lang === 'bn' ? 'bn-BD' : 'en-GB', {
    dateStyle: 'full',
    timeStyle: 'medium',
  }).format(now);

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Hero Banner with Date & Time */}
      <section className="gold-card rounded-3xl p-5 sm:p-7 relative overflow-hidden">
        <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full bg-[#D4AF37]/10 blur-2xl pointer-events-none" />
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
            <BrandLogo size={64} className="hidden sm:block" />
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold gold-gradient-text">
                {t.dashboard.welcomeTitle}
              </h2>
              <p className="mt-1.5 text-sm text-[#CBD5E1] max-w-2xl">{t.dashboard.welcomeSubtitle}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-[#0D0D11] border border-[#D4AF37]/25 shrink-0">
            <CalendarClock className="w-5 h-5 text-[#E5C158] shrink-0" />
            <span className="text-xs sm:text-sm font-medium text-[#F5EFE6] tabular-nums">
              {liveDateTime}
            </span>
          </div>
        </div>
      </section>

      {/* Online BAJUS Price Fetch Banner */}
      <FetchBajusBanner />

      {/* Row 1: Live Prices in Order -> Gold, Silver, Crude Oil */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        {/* 1. Current Gold Price */}
        <button
          type="button"
          onClick={() => onNavigate('gold-price')}
          className="gold-card gold-card-hover rounded-2xl p-4 sm:p-5 text-left flex flex-col justify-between cursor-pointer"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="p-2.5 rounded-xl bg-[#D4AF37]/15 text-[#E5C158]">
              <Coins className="w-5 h-5" />
            </div>
            <ArrowUpRight className="w-4 h-4 text-[#94A3B8]" />
          </div>
          <div className="mt-3">
            <p className="text-xs font-medium text-[#94A3B8]">{t.dashboard.currentGoldPrice}</p>
            <p className="mt-1 text-lg sm:text-xl font-bold text-[#F8E7A6] tabular-nums">
              {gold22k && gold22k.pricePerBhori > 0
                ? formatBDT(gold22k.pricePerBhori, lang)
                : t.dashboard.setPriceHint}
            </p>
            <p className="mt-1 text-[11px] text-[#94A3B8]">
              {gold22k && gold22k.pricePerGram > 0
                ? `${formatBDT(gold22k.pricePerGram, lang)} / ${t.units.gram}`
                : formatDateTime(gold22k?.updatedAt ?? null, lang)}
            </p>
            {settings.goldOzUsd > 0 && (
              <p className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-[11px] font-semibold text-emerald-300 tabular-nums">
                <span>{lang === 'bn' ? '১ আউন্স (1 oz):' : '1 oz:'}</span>
                <span>{formatUSD(settings.goldOzUsd, lang)}</span>
              </p>
            )}
          </div>
        </button>

        {/* 2. Current Silver Price */}
        <button
          type="button"
          onClick={() => onNavigate('silver-price')}
          className="gold-card gold-card-hover rounded-2xl p-4 sm:p-5 text-left flex flex-col justify-between cursor-pointer"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="p-2.5 rounded-xl bg-slate-300/15 text-slate-200">
              <Sparkles className="w-5 h-5" />
            </div>
            <ArrowUpRight className="w-4 h-4 text-[#94A3B8]" />
          </div>
          <div className="mt-3">
            <p className="text-xs font-medium text-[#94A3B8]">{t.dashboard.currentSilverPrice}</p>
            <p className="mt-1 text-lg sm:text-xl font-bold text-slate-100 tabular-nums">
              {primarySilver && primarySilver.pricePerBhori > 0
                ? formatBDT(primarySilver.pricePerBhori, lang)
                : t.dashboard.setPriceHint}
            </p>
            <p className="mt-1 text-[11px] text-[#94A3B8] truncate">
              {primarySilver
                ? `${lang === 'bn' ? primarySilver.nameBn : primarySilver.nameEn}`
                : t.common.notUpdatedYet}
            </p>
            {settings.silverOzUsd > 0 && (
              <p className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-[11px] font-semibold text-emerald-300 tabular-nums">
                <span>{lang === 'bn' ? '১ আউন্স (1 oz):' : '1 oz:'}</span>
                <span>{formatUSD(settings.silverOzUsd, lang)}</span>
              </p>
            )}
          </div>
        </button>

        {/* 3. Current Crude Oil Price */}
        <button
          type="button"
          onClick={() => onNavigate('crude-oil-price')}
          className="gold-card gold-card-hover rounded-2xl p-4 sm:p-5 text-left flex flex-col justify-between cursor-pointer"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="p-2.5 rounded-xl bg-amber-500/15 text-amber-300">
              <Droplets className="w-5 h-5" />
            </div>
            <ArrowUpRight className="w-4 h-4 text-[#94A3B8]" />
          </div>
          <div className="mt-3">
            <p className="text-xs font-medium text-[#94A3B8]">
              {t.nav['crude-oil-price']} ({lang === 'bn' ? '১ ব্যারেল' : '1 Barrel'})
            </p>
            <p className="mt-1 text-lg sm:text-xl font-bold text-amber-300 tabular-nums">
              {settings.crudeOilBarrelUsd > 0
                ? formatUSD(settings.crudeOilBarrelUsd, lang)
                : t.dashboard.setPriceHint}
            </p>
            <p className="mt-1 text-[11px] text-[#F8E7A6] tabular-nums">
              {settings.crudeOilBarrelUsd > 0 && settings.usdToBdtRate > 0
                ? `${formatBDT(
                    roundTo(settings.crudeOilBarrelUsd * settings.usdToBdtRate, 2),
                    lang
                  )} / ${lang === 'bn' ? 'ব্যারেল' : 'Barrel'}`
                : lang === 'bn'
                  ? '১ ব্যারেল ≈ ১৫৯ লিটার'
                  : '1 Barrel ≈ 159 L'}
            </p>
            {settings.crudeOilBarrelUsd > 0 && (
              <p className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-[11px] font-semibold text-emerald-300 tabular-nums">
                <span>{lang === 'bn' ? 'প্রতি লিটার:' : 'Per Liter:'}</span>
                <span>
                  {formatUSD(roundTo(settings.crudeOilBarrelUsd / LITERS_PER_BARREL, 2), lang)}
                </span>
                {settings.usdToBdtRate > 0 && (
                  <span>
                    (
                    {formatBDT(
                      roundTo(
                        (settings.crudeOilBarrelUsd / LITERS_PER_BARREL) * settings.usdToBdtRate,
                        2
                      ),
                      lang
                    )}
                    )
                  </span>
                )}
              </p>
            )}
          </div>
        </button>
      </section>

      {/* Row 2: Gold & Silver Stock + Compact USD Dollar Rate & Converter */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 items-stretch">
        <div className="lg:col-span-5 grid grid-cols-2 gap-3 sm:gap-4">
          {/* Current Gold Stock */}
          <button
            type="button"
            onClick={() => onNavigate('stock')}
            className="gold-card gold-card-hover rounded-2xl p-4 sm:p-5 text-left flex flex-col justify-between cursor-pointer"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="p-2.5 rounded-xl bg-[#D4AF37]/15 text-[#E5C158]">
                <Package className="w-5 h-5" />
              </div>
              <ArrowUpRight className="w-4 h-4 text-[#94A3B8]" />
            </div>
            <div className="mt-3">
              <p className="text-xs font-medium text-[#94A3B8]">{t.dashboard.currentGoldStock}</p>
              <p className="mt-1 text-base sm:text-lg font-bold text-[#F5EFE6] truncate">
                {formatDecomposedWeight(totalGoldGrams, lang)}
              </p>
              <p className="mt-1 text-[11px] text-[#E5C158] tabular-nums">
                {formatNumberLocale(totalGoldGrams, lang, 3)} {t.units.gram} •{' '}
                {formatBDT(totalGoldValue, lang)}
              </p>
            </div>
          </button>

          {/* Current Silver Stock */}
          <button
            type="button"
            onClick={() => onNavigate('stock')}
            className="gold-card gold-card-hover rounded-2xl p-4 sm:p-5 text-left flex flex-col justify-between cursor-pointer"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="p-2.5 rounded-xl bg-slate-300/15 text-slate-200">
                <Package className="w-5 h-5" />
              </div>
              <ArrowUpRight className="w-4 h-4 text-[#94A3B8]" />
            </div>
            <div className="mt-3">
              <p className="text-xs font-medium text-[#94A3B8]">{t.dashboard.currentSilverStock}</p>
              <p className="mt-1 text-base sm:text-lg font-bold text-slate-100 truncate">
                {formatDecomposedWeight(totalSilverGrams, lang)}
              </p>
              <p className="mt-1 text-[11px] text-[#CBD5E1] tabular-nums">
                {formatNumberLocale(totalSilverGrams, lang, 3)} {t.units.gram} •{' '}
                {formatBDT(totalSilverValue, lang)}
              </p>
            </div>
          </button>
        </div>

        <div className="lg:col-span-7">
          <DollarRateWidget compact />
        </div>
      </section>

      {/* Shortcut Action Cards (Remaining 6 items: Gold Calc, Silver Calc, Weight Converter, History, Backup, Settings) */}
      <section className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
        {/* 3. Gold Calculator Shortcut */}
        <button
          type="button"
          onClick={() => onNavigate('gold-calculator')}
          className="gold-card gold-card-hover rounded-2xl p-4 sm:p-5 text-left flex flex-col justify-between min-h-[124px] cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <div className="p-3 rounded-xl bg-gradient-to-br from-[#D4AF37]/25 to-[#8A6612]/20 text-[#F4D77B]">
              <Calculator className="w-6 h-6" />
            </div>
            <span className="text-xs font-semibold text-[#D4AF37]">{t.dashboard.openModule} →</span>
          </div>
          <div className="mt-3">
            <h3 className="text-sm sm:text-base font-bold text-[#F5EFE6]">
              {t.dashboard.goldCalculator}
            </h3>
            <p className="text-[11px] text-[#94A3B8] mt-0.5">24K / 22K / 21K / 18K / {lang === 'bn' ? 'সনাতন' : 'Sanatan'}</p>
          </div>
        </button>

        {/* 4. Silver Calculator Shortcut */}
        <button
          type="button"
          onClick={() => onNavigate('silver-calculator')}
          className="gold-card gold-card-hover rounded-2xl p-4 sm:p-5 text-left flex flex-col justify-between min-h-[124px] cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <div className="p-3 rounded-xl bg-slate-400/15 text-slate-200">
              <Calculator className="w-6 h-6" />
            </div>
            <span className="text-xs font-semibold text-slate-300">{t.dashboard.openModule} →</span>
          </div>
          <div className="mt-3">
            <h3 className="text-sm sm:text-base font-bold text-slate-100">
              {t.dashboard.silverCalculator}
            </h3>
            <p className="text-[11px] text-[#94A3B8] mt-0.5">
              {silverPrices.length} {lang === 'bn' ? 'টি রুপার গ্রেড' : 'Silver Grades'}
            </p>
          </div>
        </button>

        {/* 5. Weight Converter Shortcut */}
        <button
          type="button"
          onClick={() => onNavigate('weight-converter')}
          className="gold-card gold-card-hover rounded-2xl p-4 sm:p-5 text-left flex flex-col justify-between min-h-[124px] cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <div className="p-3 rounded-xl bg-[#D4AF37]/15 text-[#E5C158]">
              <Scale className="w-6 h-6" />
            </div>
            <span className="text-xs font-semibold text-[#D4AF37]">{t.dashboard.openModule} →</span>
          </div>
          <div className="mt-3">
            <h3 className="text-sm sm:text-base font-bold text-[#F5EFE6]">
              {t.dashboard.weightConverter}
            </h3>
            <p className="text-[11px] text-[#94A3B8] mt-0.5">
              {t.units.bhori} • {t.units.ana} • {t.units.roti} • {t.units.point} • {t.units.gram}
            </p>
          </div>
        </button>

        {/* 6. Calculation History Shortcut */}
        <button
          type="button"
          onClick={() => onNavigate('history')}
          className="gold-card gold-card-hover rounded-2xl p-4 sm:p-5 text-left flex flex-col justify-between min-h-[124px] cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <div className="p-3 rounded-xl bg-[#D4AF37]/15 text-[#E5C158]">
              <History className="w-6 h-6" />
            </div>
            <span className="text-xs font-semibold text-[#D4AF37]">{t.dashboard.openModule} →</span>
          </div>
          <div className="mt-3">
            <h3 className="text-sm sm:text-base font-bold text-[#F5EFE6]">
              {t.dashboard.calculationHistory}
            </h3>
            <p className="text-[11px] text-[#94A3B8] mt-0.5">
              {formatNumberLocale(history.length, lang, 0)} {t.dashboard.itemsRecorded}
            </p>
          </div>
        </button>

        {/* 9. Backup and Restore Shortcut */}
        <button
          type="button"
          onClick={() => onNavigate('backup')}
          className="gold-card gold-card-hover rounded-2xl p-4 sm:p-5 text-left flex flex-col justify-between min-h-[124px] cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <div className="p-3 rounded-xl bg-[#D4AF37]/15 text-[#E5C158]">
              <DatabaseBackup className="w-6 h-6" />
            </div>
            <span className="text-xs font-semibold text-[#D4AF37]">{t.dashboard.openModule} →</span>
          </div>
          <div className="mt-3">
            <h3 className="text-sm sm:text-base font-bold text-[#F5EFE6]">
              {t.dashboard.backupRestore}
            </h3>
            <p className="text-[11px] text-[#94A3B8] mt-0.5">JSON Export &amp; Import</p>
          </div>
        </button>

        {/* 10. Settings Shortcut */}
        <button
          type="button"
          onClick={() => onNavigate('settings')}
          className="gold-card gold-card-hover rounded-2xl p-4 sm:p-5 text-left flex flex-col justify-between min-h-[124px] cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <div className="p-3 rounded-xl bg-[#D4AF37]/15 text-[#E5C158]">
              <Settings className="w-6 h-6" />
            </div>
            <span className="text-xs font-semibold text-[#D4AF37]">{t.dashboard.openModule} →</span>
          </div>
          <div className="mt-3">
            <h3 className="text-sm sm:text-base font-bold text-[#F5EFE6]">
              {t.dashboard.settings}
            </h3>
            <p className="text-[11px] text-[#94A3B8] mt-0.5">
              {t.bangla} / {t.english} • {t.common.bdt}
            </p>
          </div>
        </button>

        {/* 11. Receipt / Slip Maker Shortcut */}
        <button
          type="button"
          onClick={() => onNavigate('receipt')}
          className="gold-card gold-card-hover rounded-2xl p-4 sm:p-5 text-left flex flex-col justify-between min-h-[124px] cursor-pointer col-span-2 md:col-span-1"
        >
          <div className="flex items-center justify-between">
            <div className="p-3 rounded-xl bg-emerald-500/15 text-emerald-300">
              <Receipt className="w-6 h-6" />
            </div>
            <span className="text-xs font-semibold text-[#D4AF37]">{t.dashboard.openModule} →</span>
          </div>
          <div className="mt-3">
            <h3 className="text-sm sm:text-base font-bold text-[#F5EFE6]">
              {t.nav.receipt}
            </h3>
            <p className="text-[11px] text-[#94A3B8] mt-0.5">
              {lang === 'bn' ? 'ক্রেতার স্লিপ, PDF ও PNG ডাউনলোড' : 'Customer Slip • PDF & PNG Download'}
            </p>
          </div>
        </button>

        {/* 12. AI Bot Assistant Shortcut */}
        <button
          type="button"
          onClick={() => onNavigate('ai-bot')}
          className="gold-card gold-card-hover rounded-2xl p-4 sm:p-5 text-left flex flex-col justify-between min-h-[124px] cursor-pointer col-span-2 md:col-span-1"
        >
          <div className="flex items-center justify-between">
            <div className="p-3 rounded-xl bg-[#D4AF37]/20 text-[#F8E7A6]">
              <Bot className="w-6 h-6" />
            </div>
            <span className="text-xs font-semibold text-[#D4AF37]">{t.dashboard.openModule} →</span>
          </div>
          <div className="mt-3">
            <h3 className="text-sm sm:text-base font-bold text-[#F5EFE6]">
              {t.nav['ai-bot']}
            </h3>
            <p className="text-[11px] text-[#94A3B8] mt-0.5">
              {lang === 'bn' ? 'দাম, ওজন হিসাব ও দ্রুত স্লিপ' : 'Ask Rates, Math & Create Slips'}
            </p>
          </div>
        </button>

        {/* 13. Live Market Graph Shortcut */}
        <button
          type="button"
          onClick={() => onNavigate('market-graph')}
          className="gold-card gold-card-hover rounded-2xl p-4 sm:p-5 text-left flex flex-col justify-between min-h-[124px] cursor-pointer col-span-2 md:col-span-1"
        >
          <div className="flex items-center justify-between">
            <div className="p-3 rounded-xl bg-[#D4AF37]/15 text-[#E5C158]">
              <TrendingUp className="w-6 h-6" />
            </div>
            <span className="text-xs font-semibold text-[#D4AF37]">{t.dashboard.openModule} →</span>
          </div>
          <div className="mt-3">
            <h3 className="text-sm sm:text-base font-bold text-[#F5EFE6]">
              {t.nav['market-graph']}
            </h3>
            <p className="text-[11px] text-[#94A3B8] mt-0.5">
              {t.common.gold} / {t.common.silver} / {t.graph.crudeOil} • USD / BDT • OZ / G / KG /{' '}
              {t.units.bhori} / Barrel
            </p>
          </div>
        </button>
      </section>

      {/* Local-Only Notice */}
      <div className="rounded-2xl border border-[#D4AF37]/20 bg-[#121217] p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-[#E5C158] shrink-0 mt-0.5" />
        <p className="text-xs sm:text-sm text-[#CBD5E1] leading-relaxed">
          {t.dashboard.localOnlyNotice}
        </p>
      </div>
    </div>
  );
};
