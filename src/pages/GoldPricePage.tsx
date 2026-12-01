import React, { useState } from 'react';
import { Check, Coins, Edit3, X } from 'lucide-react';
import { FetchBajusBanner } from '../components/FetchBajusBanner';
import { useApp } from '../context/AppContext';
import type { GoldPriceItem } from '../types/jewellery';
import {
  bhoriPriceToGramPrice,
  formatBDT,
  formatDateTime,
  formatUSD,
  gramPriceToBhoriPrice,
} from '../utils/weight';

export const GoldPricePage: React.FC = () => {
  const { t, lang, goldPrices, settings, updateGoldPrice } = useApp();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [bhoriInput, setBhoriInput] = useState('');
  const [gramInput, setGramInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);

  const startEdit = (item: GoldPriceItem) => {
    setEditingId(item.id);
    setBhoriInput(item.pricePerBhori > 0 ? String(item.pricePerBhori) : '');
    setGramInput(item.pricePerGram > 0 ? String(item.pricePerGram) : '');
    setErrorMsg(null);
  };

  const handleBhoriChange = (val: string) => {
    setBhoriInput(val);
    setErrorMsg(null);
    const num = Number(val);
    if (val.trim() === '') {
      setGramInput('');
      return;
    }
    if (Number.isFinite(num) && num >= 0) {
      setGramInput(String(bhoriPriceToGramPrice(num)));
    }
  };

  const handleGramChange = (val: string) => {
    setGramInput(val);
    setErrorMsg(null);
    const num = Number(val);
    if (val.trim() === '') {
      setBhoriInput('');
      return;
    }
    if (Number.isFinite(num) && num >= 0) {
      setBhoriInput(String(gramPriceToBhoriPrice(num)));
    }
  };

  const handleSave = async (item: GoldPriceItem) => {
    const bhoriVal = bhoriInput.trim() === '' ? 0 : Number(bhoriInput);
    const gramVal = gramInput.trim() === '' ? 0 : Number(gramInput);

    if (!Number.isFinite(bhoriVal) || bhoriVal < 0 || !Number.isFinite(gramVal) || gramVal < 0) {
      setErrorMsg(t.prices.invalidPriceError);
      return;
    }

    const updated: GoldPriceItem = {
      ...item,
      pricePerBhori: bhoriVal,
      pricePerGram: gramVal,
      updatedAt: new Date().toISOString(),
    };
    await updateGoldPrice(updated);
    setEditingId(null);
    setSavedId(item.id);
    window.setTimeout(() => setSavedId((curr) => (curr === item.id ? null : curr)), 2500);
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold gold-gradient-text font-display">{t.prices.goldTitle}</h2>
          <p className="text-sm text-[#94A3B8] mt-1">{t.prices.goldSubtitle}</p>
        </div>
        {settings.goldOzUsd > 0 && (
          <div className="px-4 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs sm:text-sm font-bold text-emerald-300 tabular-nums w-fit">
            {lang === 'bn' ? 'বিশ্ববাজার (১ আউন্স / 1 oz): ' : 'World Spot (1 oz): '}
            {formatUSD(settings.goldOzUsd, lang)}
          </div>
        )}
      </div>

      {/* Live BAJUS Price Fetch + Manual Note */}
      <FetchBajusBanner />

      {/* Gold Grades Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {goldPrices.map((item) => {
          const isEditing = editingId === item.id;
          const justSaved = savedId === item.id;

          return (
            <div key={item.id} className="gold-card rounded-2xl p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-[#D4AF37]/15 text-[#E5C158]">
                      <Coins className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-[#F5EFE6]">
                        {lang === 'bn' ? item.nameBn : item.nameEn}
                      </h3>
                      <span className="inline-block mt-0.5 text-[11px] px-2 py-0.5 rounded-full bg-[#D4AF37]/15 text-[#F4D77B] border border-[#D4AF37]/25">
                        {item.id === 'sanatan' ? item.nameEn : item.id} • {item.purityLabel}
                      </span>
                    </div>
                  </div>
                  {!isEditing && (
                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#1A1A22] hover:bg-[#D4AF37] text-[#E5C158] hover:text-[#0A0A0C] border border-[#D4AF37]/30 transition inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>{t.common.edit}</span>
                    </button>
                  )}
                </div>

                {isEditing ? (
                  <div className="mt-4 space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-[#CBD5E1] mb-1">
                        {t.prices.enterBhoriPrice}
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        inputMode="decimal"
                        value={bhoriInput}
                        onChange={(e) => handleBhoriChange(e.target.value)}
                        placeholder="0"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0B0E] border border-[#D4AF37]/35 focus:border-[#E5C158] outline-none text-[#F5EFE6] text-base font-semibold tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#CBD5E1] mb-1">
                        {t.prices.enterGramPrice}
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        inputMode="decimal"
                        value={gramInput}
                        onChange={(e) => handleGramChange(e.target.value)}
                        placeholder="0"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0B0E] border border-[#D4AF37]/35 focus:border-[#E5C158] outline-none text-[#F5EFE6] text-base font-semibold tabular-nums"
                      />
                    </div>
                    <p className="text-[11px] text-[#94A3B8]">{t.prices.autoSyncHint}</p>
                    {errorMsg && <p className="text-xs text-red-400">{errorMsg}</p>}

                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleSave(item)}
                        className="flex-1 py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#E5C158] text-[#0A0A0C] text-sm font-bold inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
                      >
                        <Check className="w-4 h-4" />
                        <span>{t.common.save}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="px-4 py-2.5 rounded-xl bg-[#1A1A22] hover:bg-[#252530] text-[#CBD5E1] text-sm font-medium inline-flex items-center justify-center gap-1 border border-white/10 transition cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                        <span>{t.common.cancel}</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-[#0D0D11] border border-[#D4AF37]/15 p-3">
                      <p className="text-[11px] text-[#94A3B8]">{t.common.perBhori}</p>
                      <p className="mt-1 text-base sm:text-lg font-bold text-[#F8E7A6] tabular-nums">
                        {formatBDT(item.pricePerBhori, lang)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#0D0D11] border border-[#D4AF37]/15 p-3">
                      <p className="text-[11px] text-[#94A3B8]">{t.common.perGram}</p>
                      <p className="mt-1 text-base sm:text-lg font-bold text-[#F5EFE6] tabular-nums">
                        {formatBDT(item.pricePerGram, lang)}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-xs text-[#94A3B8]">
                <span>
                  {t.common.lastUpdated}: {formatDateTime(item.updatedAt, lang)}
                </span>
                {justSaved && (
                  <span className="text-emerald-400 font-semibold">{t.prices.priceSaved}</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
