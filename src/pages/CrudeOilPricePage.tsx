import React, { useState } from 'react';
import { Check, Droplets, Edit3, RefreshCw, TrendingUp, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { NavSection } from '../types/jewellery';
import type { ChartAsset } from '../utils/bajus.mjs';
import { formatBDT, formatDateTime, formatUSD, roundTo } from '../utils/weight';
import { LITERS_PER_BARREL } from './MarketGraphPage';

interface CrudeOilPricePageProps {
  onNavigate: (section: NavSection, chartAsset?: ChartAsset) => void;
}

export const CrudeOilPricePage: React.FC<CrudeOilPricePageProps> = ({ onNavigate }) => {
  const { t, lang, settings, isOnline, fetchingPrices, fetchLatestBajusPrices, updateSettings } =
    useApp();

  const [editing, setEditing] = useState(false);
  const [barrelUsdIn, setBarrelUsdIn] = useState(
    settings.crudeOilBarrelUsd > 0 ? String(settings.crudeOilBarrelUsd) : ''
  );

  const barrelUsd = settings.crudeOilBarrelUsd;
  const literUsd = barrelUsd > 0 ? roundTo(barrelUsd / LITERS_PER_BARREL, 4) : 0;

  const usdRate = settings.usdToBdtRate;
  const barrelBdt = barrelUsd > 0 && usdRate > 0 ? roundTo(barrelUsd * usdRate, 2) : 0;
  const literBdt = literUsd > 0 && usdRate > 0 ? roundTo(literUsd * usdRate, 2) : 0;

  const handleSaveManual = async () => {
    const val = Number(barrelUsdIn);
    if (!Number.isFinite(val) || val < 0) return;
    await updateSettings({
      crudeOilBarrelUsd: roundTo(val, 2),
      crudeOilUpdatedAt: new Date().toISOString(),
    });
    setEditing(false);
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-amber-500/15 text-amber-300">
            <Droplets className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-2xl font-bold gold-gradient-text font-display">
              {t.nav['crude-oil-price']}
            </h2>
            <p className="text-sm text-[#94A3B8]">
              {lang === 'bn'
                ? 'WTI ক্রুড অয়েল (CL=F) • ১ ব্যারেল ≈ ১৫৯ লিটার (158.987 L)'
                : 'WTI Crude Oil (CL=F) • 1 Barrel ≈ 159 Liters (158.987 L)'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={!isOnline || fetchingPrices}
            onClick={() => void fetchLatestBajusPrices(true)}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#B38B22] hover:brightness-110 disabled:opacity-50 text-[#0A0A0C] text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${fetchingPrices ? 'animate-spin' : ''}`} />
            <span>{lang === 'bn' ? 'লাইভ দাম আনুন' : 'Fetch Live Price'}</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('market-graph', 'oil')}
            className="px-4 py-2.5 rounded-xl bg-[#1A1A22] hover:bg-[#252530] text-[#F8E7A6] border border-[#D4AF37]/30 text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <TrendingUp className="w-4 h-4" />
            <span>{lang === 'bn' ? 'লাইভ গ্রাফ দেখুন' : 'Open Live Graph'}</span>
          </button>
        </div>
      </div>

      {/* Barrel & Liter Price Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Per Barrel Card */}
        <div className="gold-card rounded-2xl p-6 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/25">
                {lang === 'bn' ? 'প্রতি ব্যারেল (1 Barrel)' : 'Per Barrel (1 Barrel)'}
              </span>
              <p className="text-xs text-[#94A3B8] mt-1.5">
                {lang === 'bn' ? '১ ব্যারেল = ১৫৮.৯৮৭ লিটার (প্রায় ১৫৯ লিটার)' : '1 Barrel = 158.987 Liters (~159 L)'}
              </p>
            </div>

            {!editing && (
              <button
                type="button"
                onClick={() => {
                  setBarrelUsdIn(barrelUsd > 0 ? String(barrelUsd) : '');
                  setEditing(true);
                }}
                className="px-3 py-1.5 rounded-xl bg-[#1A1A22] hover:bg-[#D4AF37] text-[#E5C158] hover:text-[#0A0A0C] border border-[#D4AF37]/30 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>{t.common.edit}</span>
              </button>
            )}
          </div>

          {editing ? (
            <div className="space-y-3 pt-1">
              <label className="block text-xs text-[#CBD5E1]">
                {lang === 'bn' ? '১ ব্যারেলের দাম লিখুন ($ USD)' : 'Enter 1 Barrel Price ($ USD)'}
              </label>
              <input
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                value={barrelUsdIn}
                onChange={(e) => setBarrelUsdIn(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0B0E] border border-[#D4AF37]/35 focus:border-[#E5C158] outline-none text-lg font-bold text-[#F5EFE6] tabular-nums"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleSaveManual}
                  className="flex-1 py-2.5 rounded-xl bg-[#D4AF37] text-[#0A0A0C] text-sm font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>{t.common.save}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="px-4 py-2.5 rounded-xl bg-[#1A1A22] text-[#CBD5E1] text-sm inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                  <span>{t.common.cancel}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-[#0D0D11] border border-amber-500/20 p-4">
                <p className="text-[11px] text-[#94A3B8]">USD ($)</p>
                <p className="mt-1 text-2xl font-bold text-amber-300 tabular-nums">
                  {barrelUsd > 0 ? formatUSD(barrelUsd, lang) : '—'}
                </p>
              </div>
              <div className="rounded-xl bg-[#0D0D11] border border-[#D4AF37]/20 p-4">
                <p className="text-[11px] text-[#94A3B8]">{t.common.bdt}</p>
                <p className="mt-1 text-2xl font-bold text-[#F8E7A6] tabular-nums">
                  {barrelBdt > 0 ? formatBDT(barrelBdt, lang) : '৳ —'}
                </p>
              </div>
            </div>
          )}

          <p className="text-xs text-[#94A3B8] pt-2 border-t border-white/10">
            {t.common.lastUpdated}: {formatDateTime(settings.crudeOilUpdatedAt, lang)}
          </p>
        </div>

        {/* Per Liter Card */}
        <div className="gold-card rounded-2xl p-6 space-y-4 flex flex-col justify-between">
          <div>
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/25">
              {lang === 'bn' ? 'প্রতি লিটার (1 Liter)' : 'Per Liter (1 L)'}
            </span>
            <p className="text-xs text-[#94A3B8] mt-1.5">
              {lang === 'bn'
                ? 'ব্যারেলের দাম ÷ ১৫৮.৯৮৭ লিটার অনুযায়ী হিসাব'
                : 'Calculated as Barrel Price ÷ 158.987 Liters'}
            </p>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-[#0D0D11] border border-emerald-500/20 p-4">
                <p className="text-[11px] text-[#94A3B8]">USD ($)</p>
                <p className="mt-1 text-2xl font-bold text-emerald-300 tabular-nums">
                  {literUsd > 0 ? `$${literUsd.toFixed(4)}` : '—'}
                </p>
              </div>
              <div className="rounded-xl bg-[#0D0D11] border border-[#D4AF37]/20 p-4">
                <p className="text-[11px] text-[#94A3B8]">{t.common.bdt}</p>
                <p className="mt-1 text-2xl font-bold text-[#F8E7A6] tabular-nums">
                  {literBdt > 0 ? formatBDT(literBdt, lang) : '৳ —'}
                </p>
              </div>
            </div>
          </div>

          <p className="text-xs text-[#94A3B8] pt-2 border-t border-white/10">
            {lang === 'bn' ? '১ ডলার রেট:' : '1 USD Rate:'}{' '}
            {usdRate > 0 ? formatBDT(usdRate, lang) : '—'}
          </p>
        </div>
      </div>
    </div>
  );
};
