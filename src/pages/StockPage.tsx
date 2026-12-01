import React, { useState } from 'react';
import { Check, Coins, Edit3, Info, Package, Sparkles, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { MetalType, WeightUnit } from '../types/jewellery';
import {
  calculateMetalPrice,
  componentsToGrams,
  formatBDT,
  formatDateTime,
  formatDecomposedWeight,
  formatNumberLocale,
  gramsToDecomposed,
  gramsToUnit,
  roundTo,
  unitToGrams,
} from '../utils/weight';

interface StockRowInfo {
  gradeId: string;
  metal: MetalType;
  nameEn: string;
  nameBn: string;
  pricePerGram: number;
  weightGrams: number;
  updatedAt: string | null;
}

const SINGLE_UNITS: WeightUnit[] = ['bhori', 'ana', 'roti', 'point', 'gram'];

export const StockPage: React.FC = () => {
  const { t, lang, goldPrices, silverPrices, stock, updateStockEntry } = useApp();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [entryMode, setEntryMode] = useState<'traditional' | 'single'>('traditional');
  const [bhoriIn, setBhoriIn] = useState('');
  const [anaIn, setAnaIn] = useState('');
  const [rotiIn, setRotiIn] = useState('');
  const [pointIn, setPointIn] = useState('');
  const [singleVal, setSingleVal] = useState('');
  const [singleUnit, setSingleUnit] = useState<WeightUnit>('gram');
  const [savedId, setSavedId] = useState<string | null>(null);

  const stockMap = new Map(stock.map((s) => [s.gradeId, s]));

  const goldRows: StockRowInfo[] = goldPrices.map((g) => {
    const entry = stockMap.get(g.id);
    return {
      gradeId: g.id,
      metal: 'gold',
      nameEn: g.nameEn,
      nameBn: g.nameBn,
      pricePerGram: g.pricePerGram,
      weightGrams: entry?.weightGrams ?? 0,
      updatedAt: entry?.updatedAt ?? null,
    };
  });

  const silverRows: StockRowInfo[] = silverPrices.map((s) => {
    const entry = stockMap.get(s.id);
    return {
      gradeId: s.id,
      metal: 'silver',
      nameEn: s.nameEn,
      nameBn: s.nameBn,
      pricePerGram: s.pricePerGram,
      weightGrams: entry?.weightGrams ?? 0,
      updatedAt: entry?.updatedAt ?? null,
    };
  });

  const totalGoldGrams = goldRows.reduce((sum, r) => sum + r.weightGrams, 0);
  const totalSilverGrams = silverRows.reduce((sum, r) => sum + r.weightGrams, 0);
  const totalGoldValue = goldRows.reduce(
    (sum, r) => sum + calculateMetalPrice(r.weightGrams, r.pricePerGram),
    0
  );
  const totalSilverValue = silverRows.reduce(
    (sum, r) => sum + calculateMetalPrice(r.weightGrams, r.pricePerGram),
    0
  );

  const startEdit = (row: StockRowInfo) => {
    setEditingId(row.gradeId);
    const d = gramsToDecomposed(row.weightGrams);
    setBhoriIn(d.bhori > 0 ? String(d.bhori) : '');
    setAnaIn(d.ana > 0 ? String(d.ana) : '');
    setRotiIn(d.roti > 0 ? String(d.roti) : '');
    setPointIn(d.point > 0 ? String(d.point) : '');
    setSingleVal(row.weightGrams > 0 ? String(row.weightGrams) : '');
    setSingleUnit('gram');
    setEntryMode('traditional');
  };

  const handleSave = async (row: StockRowInfo) => {
    const grams =
      entryMode === 'traditional'
        ? componentsToGrams({
            bhori: Number(bhoriIn) || 0,
            ana: Number(anaIn) || 0,
            roti: Number(rotiIn) || 0,
            point: Number(pointIn) || 0,
          })
        : unitToGrams(Math.max(0, Number(singleVal) || 0), singleUnit);

    await updateStockEntry({
      gradeId: row.gradeId,
      metal: row.metal,
      weightGrams: roundTo(grams, 6),
      updatedAt: new Date().toISOString(),
    });
    setEditingId(null);
    setSavedId(row.gradeId);
    window.setTimeout(() => setSavedId((curr) => (curr === row.gradeId ? null : curr)), 2500);
  };

  const renderStockCards = (rows: StockRowInfo[]) => (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      {rows.map((row) => {
        const isEditing = editingId === row.gradeId;
        const estValue = calculateMetalPrice(row.weightGrams, row.pricePerGram);
        const isGold = row.metal === 'gold';

        return (
          <div key={row.gradeId} className="gold-card rounded-2xl p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`p-2 rounded-xl shrink-0 ${
                      isGold ? 'bg-[#D4AF37]/15 text-[#E5C158]' : 'bg-slate-300/15 text-slate-200'
                    }`}
                  >
                    {isGold ? <Coins className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
                  </div>
                  <h4 className="text-base font-bold text-[#F5EFE6] truncate">
                    {lang === 'bn' ? row.nameBn : row.nameEn}
                  </h4>
                </div>
                {!isEditing && (
                  <button
                    type="button"
                    onClick={() => startEdit(row)}
                    className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-[#1A1A22] hover:bg-[#D4AF37] text-[#E5C158] hover:text-[#0A0A0C] border border-[#D4AF37]/30 transition inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>{t.common.edit}</span>
                  </button>
                )}
              </div>

              {isEditing ? (
                <div className="mt-4 space-y-3">
                  <div className="inline-flex w-full rounded-xl bg-[#0D0D11] border border-[#D4AF37]/25 p-0.5">
                    <button
                      type="button"
                      onClick={() => setEntryMode('traditional')}
                      className={`flex-1 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                        entryMode === 'traditional'
                          ? 'bg-[#D4AF37] text-[#0A0A0C]'
                          : 'text-[#CBD5E1]'
                      }`}
                    >
                      {t.calculator.traditionalMode}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEntryMode('single')}
                      className={`flex-1 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                        entryMode === 'single' ? 'bg-[#D4AF37] text-[#0A0A0C]' : 'text-[#CBD5E1]'
                      }`}
                    >
                      {t.calculator.singleUnitMode}
                    </button>
                  </div>

                  {entryMode === 'traditional' ? (
                    <div className="grid grid-cols-4 gap-1.5">
                      {(
                        [
                          ['bhori', bhoriIn, setBhoriIn],
                          ['ana', anaIn, setAnaIn],
                          ['roti', rotiIn, setRotiIn],
                          ['point', pointIn, setPointIn],
                        ] as [WeightUnit, string, (v: string) => void][]
                      ).map(([u, val, setter]) => (
                        <div key={u}>
                          <label className="block text-[10px] text-[#94A3B8] mb-0.5 text-center">
                            {t.units[u]}
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="any"
                            inputMode="decimal"
                            value={val}
                            onChange={(e) => setter(e.target.value)}
                            placeholder="0"
                            className="w-full px-2 py-2 rounded-lg bg-[#0B0B0E] border border-[#D4AF37]/30 text-xs text-center text-[#F5EFE6] tabular-nums"
                          />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 gap-2">
                      <input
                        type="number"
                        min="0"
                        step="any"
                        inputMode="decimal"
                        value={singleVal}
                        onChange={(e) => setSingleVal(e.target.value)}
                        placeholder="0"
                        className="col-span-2 px-3 py-2 rounded-xl bg-[#0B0B0E] border border-[#D4AF37]/30 text-sm text-[#F5EFE6] tabular-nums"
                      />
                      <select
                        value={singleUnit}
                        onChange={(e) => setSingleUnit(e.target.value as WeightUnit)}
                        className="px-2 py-2 rounded-xl bg-[#0B0B0E] border border-[#D4AF37]/30 text-xs text-[#F8E7A6]"
                      >
                        {SINGLE_UNITS.map((u) => (
                          <option key={u} value={u}>
                            {t.units[u]}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleSave(row)}
                      className="flex-1 py-2 rounded-xl bg-[#D4AF37] hover:bg-[#E5C158] text-[#0A0A0C] text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{t.common.save}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="px-3 py-2 rounded-xl bg-[#1A1A22] text-[#CBD5E1] text-xs inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>{t.common.cancel}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-4 space-y-2.5">
                  <div className="rounded-xl bg-[#0D0D11] border border-white/10 p-3">
                    <p className="text-sm font-bold text-[#F5EFE6]">
                      {formatDecomposedWeight(row.weightGrams, lang)}
                    </p>
                    <p className="text-xs text-[#94A3B8] mt-1 tabular-nums">
                      {formatNumberLocale(gramsToUnit(row.weightGrams, 'bhori'), lang, 4)}{' '}
                      {t.units.bhori} • {formatNumberLocale(row.weightGrams, lang, 3)}{' '}
                      {t.units.gram}
                    </p>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#94A3B8]">
                      {lang === 'bn' ? 'আনুমানিক মূল্য' : 'Est. Value'}
                    </span>
                    <span className="text-sm font-bold text-[#F8E7A6] tabular-nums">
                      {formatBDT(estValue, lang)}
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between text-[11px] text-[#94A3B8]">
              <span>
                {t.common.lastUpdated}: {formatDateTime(row.updatedAt, lang)}
              </span>
              {savedId === row.gradeId && (
                <span className="text-emerald-400 font-semibold">{t.stock.stockUpdated}</span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex items-center gap-3">
        <div className="p-3 rounded-2xl bg-[#D4AF37]/15 text-[#E5C158]">
          <Package className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-2xl font-bold gold-gradient-text font-display">{t.stock.title}</h2>
          <p className="text-sm text-[#94A3B8]">{t.stock.subtitle}</p>
        </div>
      </div>

      {/* Manual Stock Notice */}
      <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#131318] p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-[#E5C158] shrink-0 mt-0.5" />
        <p className="text-xs sm:text-sm text-[#CBD5E1] leading-relaxed">
          {t.stock.manualStockNotice}
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="gold-card rounded-2xl p-5 space-y-2">
          <p className="text-xs font-semibold text-[#94A3B8]">{t.stock.totalGoldWeight}</p>
          <p className="text-xl font-bold text-[#F8E7A6]">
            {formatDecomposedWeight(totalGoldGrams, lang)}
          </p>
          <p className="text-xs text-[#CBD5E1] tabular-nums">
            {formatNumberLocale(gramsToUnit(totalGoldGrams, 'bhori'), lang, 4)} {t.units.bhori} •{' '}
            {formatNumberLocale(totalGoldGrams, lang, 3)} {t.units.gram}
          </p>
          <div className="pt-2 border-t border-white/10 flex items-center justify-between">
            <span className="text-xs text-[#94A3B8]">{t.stock.estimatedGoldValue}</span>
            <span className="text-lg font-bold gold-gradient-text tabular-nums">
              {formatBDT(totalGoldValue, lang)}
            </span>
          </div>
        </div>

        <div className="gold-card rounded-2xl p-5 space-y-2">
          <p className="text-xs font-semibold text-[#94A3B8]">{t.stock.totalSilverWeight}</p>
          <p className="text-xl font-bold text-slate-100">
            {formatDecomposedWeight(totalSilverGrams, lang)}
          </p>
          <p className="text-xs text-[#CBD5E1] tabular-nums">
            {formatNumberLocale(gramsToUnit(totalSilverGrams, 'bhori'), lang, 4)} {t.units.bhori} •{' '}
            {formatNumberLocale(totalSilverGrams, lang, 3)} {t.units.gram}
          </p>
          <div className="pt-2 border-t border-white/10 flex items-center justify-between">
            <span className="text-xs text-[#94A3B8]">{t.stock.estimatedSilverValue}</span>
            <span className="text-lg font-bold text-slate-100 tabular-nums">
              {formatBDT(totalSilverValue, lang)}
            </span>
          </div>
        </div>
      </div>

      {/* Gold Stock By Karat */}
      <section className="space-y-3">
        <h3 className="text-base font-bold text-[#F8E7A6]">{t.stock.goldStockByKarat}</h3>
        {renderStockCards(goldRows)}
      </section>

      {/* Silver Stock By Grade */}
      <section className="space-y-3">
        <h3 className="text-base font-bold text-slate-200">{t.stock.silverStockByGrade}</h3>
        {renderStockCards(silverRows)}
      </section>
    </div>
  );
};
