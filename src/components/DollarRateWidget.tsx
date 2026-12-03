import React, { useEffect, useState } from 'react';
import { ArrowLeftRight, Check, DollarSign, Edit3, RefreshCw, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatBDT, formatDateTime, roundTo } from '../utils/weight';

interface DollarRateWidgetProps {
  compact?: boolean;
}

export const DollarRateWidget: React.FC<DollarRateWidgetProps> = ({ compact = false }) => {
  const { t, lang, settings, isOnline, fetchingPrices, updateSettings, fetchLatestBajusPrices } =
    useApp();

  const savedRate = settings.usdToBdtRate;
  const [editingRate, setEditingRate] = useState(false);
  const [rateInput, setRateInput] = useState(savedRate > 0 ? String(savedRate) : '');

  const [usdAmount, setUsdAmount] = useState('1');
  const [bdtAmount, setBdtAmount] = useState(savedRate > 0 ? String(roundTo(savedRate, 2)) : '');

  useEffect(() => {
    setRateInput(savedRate > 0 ? String(savedRate) : '');
    const u = Number(usdAmount);
    if (savedRate > 0 && Number.isFinite(u) && u >= 0) {
      setBdtAmount(String(roundTo(u * savedRate, 2)));
    }
  }, [savedRate]);

  const handleUsdChange = (val: string) => {
    setUsdAmount(val);
    const num = Number(val);
    if (val.trim() === '' || !Number.isFinite(num) || num < 0 || savedRate <= 0) {
      setBdtAmount('');
      return;
    }
    setBdtAmount(String(roundTo(num * savedRate, 2)));
  };

  const handleBdtChange = (val: string) => {
    setBdtAmount(val);
    const num = Number(val);
    if (val.trim() === '' || !Number.isFinite(num) || num < 0 || savedRate <= 0) {
      setUsdAmount('');
      return;
    }
    setUsdAmount(String(roundTo(num / savedRate, 4)));
  };

  const handleSaveRate = async () => {
    const parsed = Number(rateInput);
    if (!Number.isFinite(parsed) || parsed < 0) return;
    await updateSettings({
      usdToBdtRate: roundTo(parsed, 4),
      usdRateUpdatedAt: new Date().toISOString(),
    });
    setEditingRate(false);
  };

  return (
    <div className={`gold-card rounded-2xl ${compact ? 'p-4' : 'p-5 sm:p-6'} space-y-3`}>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-emerald-500/15 text-emerald-300 shrink-0">
            <DollarSign className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-semibold text-[#CBD5E1]">
                {t.dollar.oneDollarEquals}
              </span>
              <span className="text-sm sm:text-base font-bold text-emerald-300 tabular-nums">
                {savedRate > 0 ? formatBDT(savedRate, lang) : t.dashboard.setPriceHint}
              </span>
            </div>
            <p className="text-[11px] text-[#94A3B8]">
              {t.common.lastUpdated}: {formatDateTime(settings.usdRateUpdatedAt, lang)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!editingRate ? (
            <>
              <button
                type="button"
                onClick={() => setEditingRate(true)}
                className="px-2.5 py-1.5 rounded-xl bg-[#191922] hover:bg-[#252530] text-[#CBD5E1] border border-white/10 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>{t.dollar.editRate}</span>
              </button>
              <button
                type="button"
                disabled={!isOnline || fetchingPrices}
                onClick={() => void fetchLatestBajusPrices(true)}
                title={t.prices.fetchOnlineBtn}
                className="px-2.5 py-1.5 rounded-xl bg-[#D4AF37]/15 hover:bg-[#D4AF37]/30 disabled:opacity-45 text-[#F8E7A6] border border-[#D4AF37]/30 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${fetchingPrices ? 'animate-spin' : ''}`} />
                <span>{lang === 'bn' ? 'লাইভ রেট' : 'Live Rate'}</span>
              </button>
            </>
          ) : (
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                value={rateInput}
                onChange={(e) => setRateInput(e.target.value)}
                placeholder="125"
                className="w-24 px-2.5 py-1.5 rounded-xl bg-[#0B0B0E] border border-[#D4AF37]/40 text-xs font-bold text-[#F5EFE6] tabular-nums"
              />
              <button
                type="button"
                onClick={handleSaveRate}
                className="p-1.5 rounded-xl bg-[#D4AF37] text-[#0A0A0C] cursor-pointer"
                aria-label={t.dollar.saveRate}
              >
                <Check className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setEditingRate(false)}
                className="p-1.5 rounded-xl bg-[#1A1A22] text-[#CBD5E1] cursor-pointer"
                aria-label={t.common.cancel}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Two-way Dollar <-> Taka Converter */}
      <div className="pt-2 border-t border-white/10 grid grid-cols-1 sm:grid-cols-11 gap-2 items-end">
        <div className="sm:col-span-5">
          <label className="block text-[11px] text-[#94A3B8] mb-1">{t.dollar.usdInputLabel}</label>
          <input
            type="number"
            min="0"
            step="any"
            inputMode="decimal"
            value={usdAmount}
            onChange={(e) => handleUsdChange(e.target.value)}
            placeholder="0"
            className={`w-full px-3 ${
              compact ? 'py-2 text-sm' : 'py-3 text-lg'
            } rounded-xl bg-[#0B0B0E] border border-[#D4AF37]/25 focus:border-[#E5C158] outline-none font-bold text-[#F5EFE6] tabular-nums`}
          />
        </div>

        <div className="hidden sm:flex sm:col-span-1 justify-center pb-2 text-[#D4AF37]">
          <ArrowLeftRight className="w-4 h-4" />
        </div>

        <div className="sm:col-span-5">
          <label className="block text-[11px] text-[#94A3B8] mb-1">{t.dollar.bdtInputLabel}</label>
          <input
            type="number"
            min="0"
            step="any"
            inputMode="decimal"
            value={bdtAmount}
            onChange={(e) => handleBdtChange(e.target.value)}
            placeholder="0"
            className={`w-full px-3 ${
              compact ? 'py-2 text-sm' : 'py-3 text-lg'
            } rounded-xl bg-[#0B0B0E] border border-emerald-500/30 focus:border-emerald-400 outline-none font-bold text-emerald-300 tabular-nums`}
          />
        </div>
      </div>
    </div>
  );
};
