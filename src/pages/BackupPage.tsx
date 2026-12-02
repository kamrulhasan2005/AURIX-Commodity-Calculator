import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  DatabaseBackup,
  Download,
  FileJson,
  Info,
  Upload,
  XCircle,
} from 'lucide-react';
import { ConfirmModal } from '../components/ConfirmModal';
import { useApp } from '../context/AppContext';
import { validateBackupJson } from '../db/backup';
import type { BackupPayload } from '../types/jewellery';
import { formatDateTime } from '../utils/weight';

export const BackupPage: React.FC = () => {
  const { t, lang, goldPrices, silverPrices, history, expenses, createBackup, applyBackupRestore } =
    useApp();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingBackup, setPendingBackup] = useState<BackupPayload | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const handleExport = async () => {
    try {
      const payload = await createBackup();
      const json = JSON.stringify(payload, null, 2);
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const dateStr = new Date().toISOString().slice(0, 10);
      const a = document.createElement('a');
      a.href = url;
      a.download = `aurix-commodity-calculator-backup-${dateStr}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setStatusMessage({ type: 'success', text: t.backup.exportSuccess });
    } catch {
      setStatusMessage({
        type: 'error',
        text: lang === 'bn' ? 'ব্যাকআপ ডাউনলোড করতে সমস্যা হয়েছে।' : 'Failed to export backup.',
      });
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const validation = validateBackupJson(text);
      if (!validation.valid || !validation.payload) {
        setStatusMessage({ type: 'error', text: t.backup.invalidFileError });
        return;
      }
      setStatusMessage(null);
      setPendingBackup(validation.payload);
    } catch {
      setStatusMessage({ type: 'error', text: t.backup.invalidFileError });
    }
  };

  const handleConfirmRestore = async () => {
    if (!pendingBackup) return;
    try {
      await applyBackupRestore(pendingBackup);
      setPendingBackup(null);
      setStatusMessage({ type: 'success', text: t.backup.restoreSuccess });
    } catch {
      setPendingBackup(null);
      setStatusMessage({ type: 'error', text: t.backup.invalidFileError });
    }
  };

  const pendingSummary = pendingBackup
    ? lang === 'bn'
      ? `${t.backup.confirmOverwrite}\n\nব্যাকআপ তারিখ: ${formatDateTime(
          pendingBackup.exportedAt,
          lang
        )} | সোনা গ্রেড: ${pendingBackup.data.goldPrices.length} | রুপা গ্রেড: ${
          pendingBackup.data.silverPrices.length
        } | হিসাব: ${pendingBackup.data.history.length}`
      : `${t.backup.confirmOverwrite}\n\nExported: ${formatDateTime(
          pendingBackup.exportedAt,
          lang
        )} | Gold Grades: ${pendingBackup.data.goldPrices.length} | Silver Grades: ${
          pendingBackup.data.silverPrices.length
        } | History: ${pendingBackup.data.history.length}`
    : '';

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex items-center gap-3">
        <div className="p-3 rounded-2xl bg-[#D4AF37]/15 text-[#E5C158]">
          <DatabaseBackup className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-2xl font-bold gold-gradient-text font-display">{t.backup.title}</h2>
          <p className="text-sm text-[#94A3B8]">{t.backup.subtitle}</p>
        </div>
      </div>

      {/* No Cloud Sync Explanation */}
      <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
        <p className="text-xs sm:text-sm text-amber-100 leading-relaxed">
          {t.backup.noCloudNotice}
        </p>
      </div>

      {statusMessage && (
        <div
          className={`rounded-2xl p-4 flex items-center gap-3 border animate-fade-in-up ${
            statusMessage.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-300'
              : 'bg-red-500/10 border-red-500/35 text-red-300'
          }`}
        >
          {statusMessage.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 shrink-0" />
          ) : (
            <XCircle className="w-5 h-5 shrink-0" />
          )}
          <span className="text-sm font-medium">{statusMessage.text}</span>
        </div>
      )}

      {/* Current Device Data Snapshot */}
      <div className="gold-card rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <FileJson className="w-4 h-4 text-[#E5C158]" />
          <h3 className="text-sm font-bold text-[#F5EFE6]">
            {lang === 'bn' ? 'বর্তমানে ডিভাইসে সংরক্ষিত ডাটা' : 'Current Local Data Summary'}
          </h3>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div className="rounded-xl bg-[#0D0D11] border border-white/10 p-3">
            <p className="text-lg font-bold text-[#F8E7A6]">{goldPrices.length}</p>
            <p className="text-xs text-[#94A3B8]">{lang === 'bn' ? 'সোনার গ্রেড' : 'Gold Grades'}</p>
          </div>
          <div className="rounded-xl bg-[#0D0D11] border border-white/10 p-3">
            <p className="text-lg font-bold text-slate-100">{silverPrices.length}</p>
            <p className="text-xs text-[#94A3B8]">{lang === 'bn' ? 'রুপার গ্রেড' : 'Silver Grades'}</p>
          </div>
          <div className="rounded-xl bg-[#0D0D11] border border-white/10 p-3">
            <p className="text-lg font-bold text-[#F8E7A6]">{history.length}</p>
            <p className="text-xs text-[#94A3B8]">{lang === 'bn' ? 'হিসাবের রেকর্ড' : 'History Records'}</p>
          </div>
          <div className="rounded-xl bg-[#0D0D11] border border-white/10 p-3">
            <p className="text-lg font-bold text-[#F5EFE6]">{expenses.length}</p>
            <p className="text-xs text-[#94A3B8]">{lang === 'bn' ? 'খরচের এন্ট্রি' : 'Expense Entries'}</p>
          </div>
        </div>
      </div>

      {/* Export & Restore Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Export Card */}
        <div className="gold-card rounded-2xl p-6 flex flex-col justify-between space-y-5">
          <div>
            <div className="p-3 rounded-xl bg-[#D4AF37]/15 text-[#E5C158] w-fit">
              <Download className="w-6 h-6" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-[#F5EFE6]">{t.backup.exportTitle}</h3>
            <p className="mt-2 text-sm text-[#CBD5E1] leading-relaxed">{t.backup.exportDesc}</p>
          </div>
          <button
            type="button"
            onClick={handleExport}
            className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#B38B22] hover:brightness-110 text-[#0A0A0C] text-sm font-bold inline-flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>{t.backup.exportBtn}</span>
          </button>
        </div>

        {/* Import Card */}
        <div className="gold-card rounded-2xl p-6 flex flex-col justify-between space-y-5">
          <div>
            <div className="p-3 rounded-xl bg-[#D4AF37]/15 text-[#E5C158] w-fit">
              <Upload className="w-6 h-6" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-[#F5EFE6]">{t.backup.importTitle}</h3>
            <p className="mt-2 text-sm text-[#CBD5E1] leading-relaxed">{t.backup.importDesc}</p>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full py-3.5 px-5 rounded-xl bg-[#1A1A22] hover:bg-[#D4AF37] text-[#F8E7A6] hover:text-[#0A0A0C] border border-[#D4AF37]/35 text-sm font-bold inline-flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>{t.backup.importBtn}</span>
          </button>
        </div>
      </div>

      <ConfirmModal
        open={Boolean(pendingBackup)}
        title={t.backup.importTitle}
        message={pendingSummary}
        confirmLabel={t.common.confirm}
        cancelLabel={t.common.cancel}
        onCancel={() => setPendingBackup(null)}
        onConfirm={handleConfirmRestore}
      />
    </div>
  );
};
