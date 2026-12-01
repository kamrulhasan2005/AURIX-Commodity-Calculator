import React, { useMemo, useState } from 'react';
import { Calendar, Coins, History, Search, Sparkles, Trash2, X } from 'lucide-react';
import { ConfirmModal } from '../components/ConfirmModal';
import { useApp } from '../context/AppContext';
import type { CalculationHistoryRecord, MetalType } from '../types/jewellery';
import { formatBDT, formatDateTime, formatNumberLocale } from '../utils/weight';

export const HistoryPage: React.FC = () => {
  const { t, lang, history, removeCalculation, clearCalculations } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [metalFilter, setMetalFilter] = useState<'all' | MetalType>('all');
  const [dateFilter, setDateFilter] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<CalculationHistoryRecord | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const filteredHistory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return history.filter((item) => {
      if (metalFilter !== 'all' && item.metal !== metalFilter) return false;
      if (dateFilter) {
        const localDate = new Date(item.createdAt);
        const yyyy = localDate.getFullYear();
        const mm = String(localDate.getMonth() + 1).padStart(2, '0');
        const dd = String(localDate.getDate()).padStart(2, '0');
        if (`${yyyy}-${mm}-${dd}` !== dateFilter) return false;
      }
      if (q) {
        const haystack = [
          item.gradeLabelEn,
          item.gradeLabelBn,
          item.inputWeightText,
          String(item.weightGrams),
          String(item.totalAmount),
          item.operationSummary ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [history, metalFilter, dateFilter, searchQuery]);

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-[#D4AF37]/15 text-[#E5C158]">
            <History className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-2xl font-bold gold-gradient-text font-display">
              {t.history.title}
            </h2>
            <p className="text-sm text-[#94A3B8]">{t.history.subtitle}</p>
          </div>
        </div>

        {history.length > 0 && (
          <button
            type="button"
            onClick={() => setConfirmClearAll(true)}
            className="px-4 py-2.5 rounded-xl bg-red-500/15 hover:bg-red-500/25 text-red-300 border border-red-500/30 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition cursor-pointer shrink-0"
          >
            <Trash2 className="w-4 h-4" />
            <span>{t.history.clearAll}</span>
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="gold-card rounded-2xl p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.history.searchPlaceholder}
            className="w-full pl-10 pr-8 py-2.5 rounded-xl bg-[#0B0B0E] border border-[#D4AF37]/25 focus:border-[#E5C158] outline-none text-sm text-[#F5EFE6]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-white cursor-pointer"
              aria-label={t.common.clear}
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="md:col-span-4 flex items-center gap-1.5 bg-[#0B0B0E] border border-[#D4AF37]/20 rounded-xl p-1">
          {(['all', 'gold', 'silver'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMetalFilter(m)}
              className={`flex-1 py-1.5 px-2.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                metalFilter === m ? 'bg-[#D4AF37] text-[#0A0A0C]' : 'text-[#CBD5E1]'
              }`}
            >
              {m === 'all' ? t.common.all : m === 'gold' ? t.common.gold : t.common.silver}
            </button>
          ))}
        </div>

        <div className="md:col-span-3 relative flex items-center gap-1.5">
          <div className="relative flex-1">
            <Calendar className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              aria-label={t.history.filterDate}
              className="w-full pl-9 pr-2.5 py-2.5 rounded-xl bg-[#0B0B0E] border border-[#D4AF37]/25 focus:border-[#E5C158] outline-none text-xs sm:text-sm text-[#F5EFE6]"
            />
          </div>
          {dateFilter && (
            <button
              type="button"
              onClick={() => setDateFilter('')}
              className="p-2.5 rounded-xl bg-[#1A1A22] text-[#CBD5E1] hover:text-white border border-white/10 cursor-pointer"
              aria-label={t.common.clear}
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* History List */}
      {filteredHistory.length === 0 ? (
        <div className="gold-card rounded-2xl p-10 text-center">
          <History className="w-10 h-10 text-[#D4AF37]/50 mx-auto mb-3" />
          <p className="text-sm text-[#CBD5E1]">
            {history.length === 0 ? t.history.emptyState : t.common.noData}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredHistory.map((item) => {
            const isGold = item.metal === 'gold';
            return (
              <div
                key={item.id}
                className="gold-card rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`p-2 rounded-xl shrink-0 ${
                        isGold
                          ? 'bg-[#D4AF37]/15 text-[#E5C158]'
                          : 'bg-slate-300/15 text-slate-200'
                      }`}
                    >
                      {isGold ? <Coins className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                            isGold
                              ? 'bg-[#D4AF37]/20 text-[#F4D77B]'
                              : 'bg-slate-400/20 text-slate-200'
                          }`}
                        >
                          {isGold ? t.common.gold : t.common.silver}
                        </span>
                        <h3 className="text-sm sm:text-base font-bold text-[#F5EFE6] truncate">
                          {lang === 'bn' ? item.gradeLabelBn : item.gradeLabelEn}
                        </h3>
                      </div>
                      <p className="text-[11px] text-[#94A3B8] mt-1">
                        {formatDateTime(item.createdAt, lang)}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    className="p-2 rounded-xl bg-red-500/10 hover:bg-red-500/25 text-red-400 border border-red-500/20 transition cursor-pointer shrink-0"
                    aria-label={t.common.delete}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="rounded-xl bg-[#0C0C10] border border-white/10 p-3 grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <p className="text-[#94A3B8]">{t.calculator.enterWeight}</p>
                    <p className="font-semibold text-[#F5EFE6] mt-0.5">{item.inputWeightText}</p>
                    <p className="text-[11px] text-[#94A3B8] tabular-nums">
                      ({formatNumberLocale(item.weightGrams, lang, 4)} {t.units.gram})
                    </p>
                  </div>
                  <div>
                    <p className="text-[#94A3B8]">{t.history.rateUsed}</p>
                    <p className="font-semibold text-[#CBD5E1] mt-0.5 tabular-nums">
                      {formatBDT(item.ratePerBhori, lang)} / {t.units.bhori}
                    </p>
                    <p className="text-[11px] text-[#94A3B8] tabular-nums">
                      {formatBDT(item.ratePerGram, lang)} / {t.units.gram}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs text-[#94A3B8]">
                    {item.operationSummary ? item.operationSummary : t.calculator.estimatedValue}
                  </span>
                  <span className="text-lg font-bold gold-gradient-text tabular-nums">
                    {formatBDT(item.totalAmount, lang)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={t.common.delete}
        message={t.history.deleteConfirm}
        confirmLabel={t.common.delete}
        cancelLabel={t.common.cancel}
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await removeCalculation(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
      />

      <ConfirmModal
        open={confirmClearAll}
        title={t.history.clearAll}
        message={t.history.clearAllConfirm}
        confirmLabel={t.common.confirm}
        cancelLabel={t.common.cancel}
        danger
        onCancel={() => setConfirmClearAll(false)}
        onConfirm={async () => {
          await clearCalculations();
          setConfirmClearAll(false);
        }}
      />
    </div>
  );
};
