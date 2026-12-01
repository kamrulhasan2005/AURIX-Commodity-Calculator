import React, { useEffect, useState } from 'react';
import { Check, Info, Plus, Trash2, Wallet } from 'lucide-react';
import { ConfirmModal } from '../components/ConfirmModal';
import { useApp } from '../context/AppContext';
import type { ManualExpense } from '../types/jewellery';
import { calculateMetalPrice, formatBDT, roundTo } from '../utils/weight';

export const FinancialPage: React.FC = () => {
  const {
    t,
    lang,
    goldPrices,
    silverPrices,
    stock,
    expenses,
    settings,
    upsertExpense,
    removeExpense,
    updateSettings,
  } = useApp();

  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState('');
  const [expenseError, setExpenseError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ManualExpense | null>(null);

  const [financialNotes, setFinancialNotes] = useState(settings.financialNotes);
  const [notesSaved, setNotesSaved] = useState(false);

  useEffect(() => {
    setFinancialNotes(settings.financialNotes);
  }, [settings.financialNotes]);

  const goldPriceMap = new Map(goldPrices.map((g) => [g.id, g.pricePerGram]));
  const silverPriceMap = new Map(silverPrices.map((s) => [s.id, s.pricePerGram]));

  const goldStockValue = stock
    .filter((s) => s.metal === 'gold')
    .reduce(
      (sum, s) =>
        sum + calculateMetalPrice(s.weightGrams, goldPriceMap.get(s.gradeId as typeof goldPrices[number]['id']) ?? 0),
      0
    );

  const silverStockValue = stock
    .filter((s) => s.metal === 'silver')
    .reduce(
      (sum, s) => sum + calculateMetalPrice(s.weightGrams, silverPriceMap.get(s.gradeId) ?? 0),
      0
    );

  const totalInventoryValue = roundTo(goldStockValue + silverStockValue, 2);
  const totalExpenses = roundTo(
    expenses.reduce((sum, e) => sum + e.amount, 0),
    2
  );

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    const numAmount = Number(amount);
    if (!trimmedTitle) {
      setExpenseError(
        lang === 'bn' ? 'দয়া করে খরচের বিবরণ লিখুন।' : 'Please enter an expense description.'
      );
      return;
    }
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      setExpenseError(t.prices.invalidPriceError);
      return;
    }

    await upsertExpense({
      id: `exp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: trimmedTitle,
      amount: roundTo(numAmount, 2),
      date: date || new Date().toISOString().slice(0, 10),
      note: note.trim(),
    });

    setTitle('');
    setAmount('');
    setNote('');
    setExpenseError(null);
  };

  const handleSaveNotes = async () => {
    await updateSettings({ financialNotes });
    setNotesSaved(true);
    window.setTimeout(() => setNotesSaved(false), 2500);
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex items-center gap-3">
        <div className="p-3 rounded-2xl bg-[#D4AF37]/15 text-[#E5C158]">
          <Wallet className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-2xl font-bold gold-gradient-text font-display">
            {t.financial.title}
          </h2>
          <p className="text-sm text-[#94A3B8]">{t.financial.subtitle}</p>
        </div>
      </div>

      {/* Honest Limitation Banner */}
      <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
        <p className="text-xs sm:text-sm text-amber-100 leading-relaxed">
          {t.financial.limitationNotice}
        </p>
      </div>

      {/* Valuation Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="gold-card rounded-2xl p-5">
          <p className="text-xs text-[#94A3B8]">{t.financial.goldStockValue}</p>
          <p className="mt-2 text-2xl font-bold text-[#F8E7A6] tabular-nums">
            {formatBDT(goldStockValue, lang)}
          </p>
        </div>
        <div className="gold-card rounded-2xl p-5">
          <p className="text-xs text-[#94A3B8]">{t.financial.silverStockValue}</p>
          <p className="mt-2 text-2xl font-bold text-slate-100 tabular-nums">
            {formatBDT(silverStockValue, lang)}
          </p>
        </div>
        <div className="gold-card rounded-2xl p-5">
          <p className="text-xs text-[#94A3B8]">{t.financial.totalEstimatedInventory}</p>
          <p className="mt-2 text-2xl font-bold gold-gradient-text tabular-nums">
            {formatBDT(totalInventoryValue, lang)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Manual Additional Expenses */}
        <section className="lg:col-span-7 gold-card rounded-2xl p-5 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#F5EFE6]">
              {t.financial.manualExpensesTitle}
            </h3>
            <span className="text-sm font-bold text-[#F8E7A6] tabular-nums">
              {t.financial.totalExpenses}: {formatBDT(totalExpenses, lang)}
            </span>
          </div>

          <form onSubmit={handleAddExpense} className="space-y-3 bg-[#0C0C10] p-4 rounded-xl border border-white/10">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-[#CBD5E1] mb-1">
                  {t.financial.expenseTitle}
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#14141A] border border-[#D4AF37]/25 focus:border-[#E5C158] outline-none text-sm text-[#F5EFE6]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#CBD5E1] mb-1">
                  {t.financial.expenseAmount}
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  inputMode="decimal"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0"
                  className="w-full px-3 py-2 rounded-xl bg-[#14141A] border border-[#D4AF37]/25 focus:border-[#E5C158] outline-none text-sm text-[#F5EFE6] tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#CBD5E1] mb-1">
                  {t.financial.expenseDate}
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#14141A] border border-[#D4AF37]/25 focus:border-[#E5C158] outline-none text-sm text-[#F5EFE6]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#CBD5E1] mb-1">
                  {t.financial.expenseNote}
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#14141A] border border-[#D4AF37]/25 focus:border-[#E5C158] outline-none text-sm text-[#F5EFE6]"
                />
              </div>
            </div>
            {expenseError && <p className="text-xs text-red-400">{expenseError}</p>}
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#E5C158] text-[#0A0A0C] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{t.financial.addExpense}</span>
            </button>
          </form>

          {expenses.length === 0 ? (
            <p className="text-xs text-[#94A3B8] py-4 text-center">{t.common.noData}</p>
          ) : (
            <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
              {expenses.map((exp) => (
                <div
                  key={exp.id}
                  className="rounded-xl bg-[#0D0D11] border border-white/10 p-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#F5EFE6] truncate">{exp.title}</p>
                    <p className="text-[11px] text-[#94A3B8]">
                      {exp.date}
                      {exp.note ? ` • ${exp.note}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="text-sm font-bold text-[#F8E7A6] tabular-nums">
                      {formatBDT(exp.amount, lang)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(exp)}
                      className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/25 text-red-400 cursor-pointer"
                      aria-label={t.common.delete}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Manual Financial Notes */}
        <section className="lg:col-span-5 gold-card rounded-2xl p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3 flex-1 flex flex-col">
            <h3 className="text-base font-bold text-[#F5EFE6]">{t.financial.notesTitle}</h3>
            <textarea
              value={financialNotes}
              onChange={(e) => setFinancialNotes(e.target.value)}
              placeholder={t.financial.notesPlaceholder}
              rows={8}
              className="w-full flex-1 px-3.5 py-3 rounded-xl bg-[#0B0B0E] border border-[#D4AF37]/25 focus:border-[#E5C158] outline-none text-sm text-[#F5EFE6] resize-y"
            />
          </div>
          <div className="flex items-center justify-between gap-3">
            {notesSaved ? (
              <span className="text-xs font-semibold text-emerald-400 inline-flex items-center gap-1">
                <Check className="w-4 h-4" />
                {t.financial.notesSaved}
              </span>
            ) : (
              <span />
            )}
            <button
              type="button"
              onClick={handleSaveNotes}
              className="px-5 py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#E5C158] text-[#0A0A0C] text-sm font-bold cursor-pointer"
            >
              {t.financial.saveNotes}
            </button>
          </div>
        </section>
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={t.common.delete}
        message={
          lang === 'bn'
            ? 'আপনি কি এই খরচের হিসাবটি মুছে ফেলতে চান?'
            : 'Are you sure you want to delete this expense entry?'
        }
        confirmLabel={t.common.delete}
        cancelLabel={t.common.cancel}
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await removeExpense(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
};
