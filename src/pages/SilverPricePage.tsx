import React, { useState } from 'react';
import { Check, Edit3, Plus, Sparkles, Trash2, X } from 'lucide-react';
import { ConfirmModal } from '../components/ConfirmModal';
import { FetchBajusBanner } from '../components/FetchBajusBanner';
import { useApp } from '../context/AppContext';
import type { SilverGradeItem } from '../types/jewellery';
import {
  bhoriPriceToGramPrice,
  formatBDT,
  formatDateTime,
  formatUSD,
  gramPriceToBhoriPrice,
} from '../utils/weight';

export const SilverPricePage: React.FC = () => {
  const { t, lang, silverPrices, settings, upsertSilverGrade, removeSilverGrade } = useApp();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editNameEn, setEditNameEn] = useState('');
  const [editNameBn, setEditNameBn] = useState('');
  const [editBhori, setEditBhori] = useState('');
  const [editGram, setEditGram] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);

  const [showAddForm, setShowAddForm] = useState(false);
  const [newNameEn, setNewNameEn] = useState('');
  const [newNameBn, setNewNameBn] = useState('');
  const [newBhori, setNewBhori] = useState('');
  const [newGram, setNewGram] = useState('');
  const [addError, setAddError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<SilverGradeItem | null>(null);

  const startEdit = (item: SilverGradeItem) => {
    setEditingId(item.id);
    setEditNameEn(item.nameEn);
    setEditNameBn(item.nameBn);
    setEditBhori(item.pricePerBhori > 0 ? String(item.pricePerBhori) : '');
    setEditGram(item.pricePerGram > 0 ? String(item.pricePerGram) : '');
    setEditError(null);
  };

  const syncBhoriToGram = (
    val: string,
    setBhori: (v: string) => void,
    setGram: (v: string) => void
  ) => {
    setBhori(val);
    if (val.trim() === '') {
      setGram('');
      return;
    }
    const num = Number(val);
    if (Number.isFinite(num) && num >= 0) {
      setGram(String(bhoriPriceToGramPrice(num)));
    }
  };

  const syncGramToBhori = (
    val: string,
    setBhori: (v: string) => void,
    setGram: (v: string) => void
  ) => {
    setGram(val);
    if (val.trim() === '') {
      setBhori('');
      return;
    }
    const num = Number(val);
    if (Number.isFinite(num) && num >= 0) {
      setBhori(String(gramPriceToBhoriPrice(num)));
    }
  };

  const handleSaveEdit = async (item: SilverGradeItem) => {
    const bhoriVal = editBhori.trim() === '' ? 0 : Number(editBhori);
    const gramVal = editGram.trim() === '' ? 0 : Number(editGram);

    if (!Number.isFinite(bhoriVal) || bhoriVal < 0 || !Number.isFinite(gramVal) || gramVal < 0) {
      setEditError(t.prices.invalidPriceError);
      return;
    }

    const updated: SilverGradeItem = {
      ...item,
      nameEn: item.isCustom ? editNameEn.trim() || item.nameEn : item.nameEn,
      nameBn: item.isCustom ? editNameBn.trim() || item.nameBn : item.nameBn,
      pricePerBhori: bhoriVal,
      pricePerGram: gramVal,
      updatedAt: new Date().toISOString(),
    };
    await upsertSilverGrade(updated);
    setEditingId(null);
    setSavedId(item.id);
    window.setTimeout(() => setSavedId((curr) => (curr === item.id ? null : curr)), 2500);
  };

  const handleAddGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEn = newNameEn.trim();
    const trimmedBn = newNameBn.trim();
    if (!trimmedEn && !trimmedBn) {
      setAddError(lang === 'bn' ? 'দয়া করে গ্রেডের নাম লিখুন।' : 'Please enter a grade name.');
      return;
    }

    const bhoriVal = newBhori.trim() === '' ? 0 : Number(newBhori);
    const gramVal = newGram.trim() === '' ? 0 : Number(newGram);
    if (!Number.isFinite(bhoriVal) || bhoriVal < 0 || !Number.isFinite(gramVal) || gramVal < 0) {
      setAddError(t.prices.invalidPriceError);
      return;
    }

    const newItem: SilverGradeItem = {
      id: `silver-custom-${Date.now()}`,
      nameEn: trimmedEn || trimmedBn,
      nameBn: trimmedBn || trimmedEn,
      isCustom: true,
      pricePerBhori: bhoriVal,
      pricePerGram: gramVal,
      updatedAt: bhoriVal > 0 || gramVal > 0 ? new Date().toISOString() : null,
    };

    await upsertSilverGrade(newItem);
    setNewNameEn('');
    setNewNameBn('');
    setNewBhori('');
    setNewGram('');
    setAddError(null);
    setShowAddForm(false);
    setSavedId(newItem.id);
    window.setTimeout(() => setSavedId((curr) => (curr === newItem.id ? null : curr)), 2500);
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold gold-gradient-text font-display">
            {t.prices.silverTitle}
          </h2>
          <p className="text-sm text-[#94A3B8] mt-1">{t.prices.silverSubtitle}</p>
          {settings.silverOzUsd > 0 && (
            <span className="mt-2 inline-block px-3 py-1 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs font-bold text-emerald-300 tabular-nums">
              {lang === 'bn' ? 'বিশ্ববাজার (১ আউন্স / 1 oz): ' : 'World Spot (1 oz): '}
              {formatUSD(settings.silverOzUsd, lang)}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowAddForm((prev) => !prev)}
          className="px-4 py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#E5C158] text-[#0A0A0C] text-sm font-bold inline-flex items-center justify-center gap-2 transition cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{t.prices.addCustomSilver}</span>
        </button>
      </div>

      {/* Live BAJUS Price Fetch + Manual Note */}
      <FetchBajusBanner />

      {/* Add Custom Silver Grade Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddGrade}
          className="gold-card rounded-2xl p-5 space-y-4 animate-fade-in-up"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#F5EFE6]">{t.prices.addCustomSilver}</h3>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="p-1.5 rounded-lg bg-[#1A1A22] text-[#94A3B8] hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#CBD5E1] mb-1">
                {t.prices.customGradeNameBn}
              </label>
              <input
                type="text"
                value={newNameBn}
                onChange={(e) => setNewNameBn(e.target.value)}
                placeholder="যেমন: ১৮ ক্যারেট রুপা"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0B0E] border border-[#D4AF37]/30 focus:border-[#E5C158] outline-none text-sm text-[#F5EFE6]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#CBD5E1] mb-1">
                {t.prices.customGradeNameEn}
              </label>
              <input
                type="text"
                value={newNameEn}
                onChange={(e) => setNewNameEn(e.target.value)}
                placeholder="e.g. 18K Silver"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0B0E] border border-[#D4AF37]/30 focus:border-[#E5C158] outline-none text-sm text-[#F5EFE6]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#CBD5E1] mb-1">
                {t.prices.enterBhoriPrice}
              </label>
              <input
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                value={newBhori}
                onChange={(e) => syncBhoriToGram(e.target.value, setNewBhori, setNewGram)}
                placeholder="0"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0B0E] border border-[#D4AF37]/30 focus:border-[#E5C158] outline-none text-sm text-[#F5EFE6] tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs text-[#CBD5E1] mb-1">
                {t.prices.enterGramPrice}
              </label>
              <input
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                value={newGram}
                onChange={(e) => syncGramToBhori(e.target.value, setNewBhori, setNewGram)}
                placeholder="0"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0B0E] border border-[#D4AF37]/30 focus:border-[#E5C158] outline-none text-sm text-[#F5EFE6] tabular-nums"
              />
            </div>
          </div>
          {addError && <p className="text-xs text-red-400">{addError}</p>}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 rounded-xl bg-[#1A1A22] text-[#CBD5E1] text-sm cursor-pointer"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#D4AF37] hover:bg-[#E5C158] text-[#0A0A0C] text-sm font-bold cursor-pointer"
            >
              {t.common.add}
            </button>
          </div>
        </form>
      )}

      {/* Silver Grades List */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {silverPrices.map((item) => {
          const isEditing = editingId === item.id;
          const justSaved = savedId === item.id;

          return (
            <div key={item.id} className="gold-card rounded-2xl p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="p-2.5 rounded-xl bg-slate-300/15 text-slate-200 shrink-0">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-lg font-bold text-slate-100 truncate">
                        {lang === 'bn' ? item.nameBn : item.nameEn}
                      </h3>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="text-[11px] text-[#94A3B8] truncate">
                          {lang === 'bn' ? item.nameEn : item.nameBn}
                        </span>
                        {item.isCustom && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#D4AF37]/15 text-[#F4D77B] border border-[#D4AF37]/25">
                            {t.prices.customGradeBadge}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {!isEditing && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEdit(item)}
                        className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-[#1A1A22] hover:bg-[#D4AF37] text-[#E5C158] hover:text-[#0A0A0C] border border-[#D4AF37]/30 transition inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>{t.common.edit}</span>
                      </button>
                      {item.isCustom && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          className="p-1.5 rounded-xl bg-red-500/10 hover:bg-red-500/25 text-red-400 border border-red-500/25 transition cursor-pointer"
                          aria-label={t.common.delete}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {isEditing ? (
                  <div className="mt-4 space-y-3">
                    {item.isCustom && (
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] text-[#CBD5E1] mb-1">
                            {t.prices.customGradeNameBn}
                          </label>
                          <input
                            type="text"
                            value={editNameBn}
                            onChange={(e) => setEditNameBn(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl bg-[#0B0B0E] border border-[#D4AF37]/30 text-sm text-[#F5EFE6]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-[#CBD5E1] mb-1">
                            {t.prices.customGradeNameEn}
                          </label>
                          <input
                            type="text"
                            value={editNameEn}
                            onChange={(e) => setEditNameEn(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl bg-[#0B0B0E] border border-[#D4AF37]/30 text-sm text-[#F5EFE6]"
                          />
                        </div>
                      </div>
                    )}
                    <div>
                      <label className="block text-xs font-medium text-[#CBD5E1] mb-1">
                        {t.prices.enterBhoriPrice}
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        inputMode="decimal"
                        value={editBhori}
                        onChange={(e) => syncBhoriToGram(e.target.value, setEditBhori, setEditGram)}
                        placeholder="0"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0B0E] border border-[#D4AF37]/35 outline-none text-[#F5EFE6] text-base font-semibold tabular-nums"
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
                        value={editGram}
                        onChange={(e) => syncGramToBhori(e.target.value, setEditBhori, setEditGram)}
                        placeholder="0"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0B0E] border border-[#D4AF37]/35 outline-none text-[#F5EFE6] text-base font-semibold tabular-nums"
                      />
                    </div>
                    {editError && <p className="text-xs text-red-400">{editError}</p>}
                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleSaveEdit(item)}
                        className="flex-1 py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#E5C158] text-[#0A0A0C] text-sm font-bold inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
                      >
                        <Check className="w-4 h-4" />
                        <span>{t.common.save}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="px-4 py-2.5 rounded-xl bg-[#1A1A22] text-[#CBD5E1] text-sm inline-flex items-center justify-center gap-1 border border-white/10 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                        <span>{t.common.cancel}</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-[#0D0D11] border border-white/10 p-3">
                      <p className="text-[11px] text-[#94A3B8]">{t.common.perBhori}</p>
                      <p className="mt-1 text-base sm:text-lg font-bold text-slate-100 tabular-nums">
                        {formatBDT(item.pricePerBhori, lang)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#0D0D11] border border-white/10 p-3">
                      <p className="text-[11px] text-[#94A3B8]">{t.common.perGram}</p>
                      <p className="mt-1 text-base sm:text-lg font-bold text-[#CBD5E1] tabular-nums">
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

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={t.common.delete}
        message={t.prices.deleteGradeConfirm}
        confirmLabel={t.common.delete}
        cancelLabel={t.common.cancel}
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await removeSilverGrade(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
};
