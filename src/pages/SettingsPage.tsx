import React, { useState } from 'react';
import {
  CheckCircle2,
  Coins,
  DatabaseBackup,
  Info,
  Languages,
  Palette,
  Receipt,
  Scale,
  Settings,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { ConfirmModal } from '../components/ConfirmModal';
import { useApp } from '../context/AppContext';
import type { NavSection, WeightUnit } from '../types/jewellery';

interface SettingsPageProps {
  onNavigate: (section: NavSection) => void;
}

const WEIGHT_UNITS: WeightUnit[] = ['bhori', 'ana', 'roti', 'point', 'gram'];

export const SettingsPage: React.FC<SettingsPageProps> = ({ onNavigate }) => {
  const { t, lang, settings, setLanguage, updateSettings, clearAllData } = useApp();
  const [confirmReset, setConfirmReset] = useState(false);
  const [clearedMsg, setClearedMsg] = useState(false);

  const handleClearAll = async () => {
    await clearAllData();
    setConfirmReset(false);
    setClearedMsg(true);
    window.setTimeout(() => setClearedMsg(false), 3500);
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex items-center gap-3">
        <div className="p-3 rounded-2xl bg-[#D4AF37]/15 text-[#E5C158]">
          <Settings className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-2xl font-bold gold-gradient-text font-display">{t.settings.title}</h2>
          <p className="text-sm text-[#94A3B8]">{t.settings.subtitle}</p>
        </div>
      </div>

      {clearedMsg && (
        <div className="rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-4 flex items-center gap-2 text-emerald-300 text-sm font-medium">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{t.settings.dataCleared}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Language Setting */}
        <section className="gold-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2.5">
            <Languages className="w-5 h-5 text-[#E5C158]" />
            <h3 className="text-base font-bold text-[#F5EFE6]">{t.settings.languageSection}</h3>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setLanguage('bn')}
              className={`py-3 px-4 rounded-xl text-sm font-bold border transition cursor-pointer ${
                lang === 'bn'
                  ? 'bg-[#D4AF37] text-[#0A0A0C] border-[#D4AF37]'
                  : 'bg-[#0D0D11] text-[#CBD5E1] border-white/10 hover:border-[#D4AF37]/40'
              }`}
            >
              বাংলা (Bengali)
            </button>
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`py-3 px-4 rounded-xl text-sm font-bold border transition cursor-pointer ${
                lang === 'en'
                  ? 'bg-[#D4AF37] text-[#0A0A0C] border-[#D4AF37]'
                  : 'bg-[#0D0D11] text-[#CBD5E1] border-white/10 hover:border-[#D4AF37]/40'
              }`}
            >
              English
            </button>
          </div>
        </section>

        {/* Gold Accent Theme */}
        <section className="gold-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2.5">
            <Palette className="w-5 h-5 text-[#E5C158]" />
            <h3 className="text-base font-bold text-[#F5EFE6]">{t.settings.themeSection}</h3>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => updateSettings({ accentTheme: 'royal-gold' })}
              className={`py-3 px-4 rounded-xl text-xs sm:text-sm font-bold border transition cursor-pointer ${
                settings.accentTheme === 'royal-gold'
                  ? 'bg-[#D4AF37] text-[#0A0A0C] border-[#D4AF37]'
                  : 'bg-[#0D0D11] text-[#CBD5E1] border-white/10 hover:border-[#D4AF37]/40'
              }`}
            >
              {t.settings.royalGold}
            </button>
            <button
              type="button"
              onClick={() => updateSettings({ accentTheme: 'champagne-gold' })}
              className={`py-3 px-4 rounded-xl text-xs sm:text-sm font-bold border transition cursor-pointer ${
                settings.accentTheme === 'champagne-gold'
                  ? 'bg-[#F3E5AB] text-[#0A0A0C] border-[#F3E5AB]'
                  : 'bg-[#0D0D11] text-[#CBD5E1] border-white/10 hover:border-[#D4AF37]/40'
              }`}
            >
              {t.settings.champagneGold}
            </button>
          </div>
        </section>

        {/* Default Weight Unit */}
        <section className="gold-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2.5">
            <Scale className="w-5 h-5 text-[#E5C158]" />
            <h3 className="text-base font-bold text-[#F5EFE6]">{t.settings.defaultUnitSection}</h3>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
            {WEIGHT_UNITS.map((unit) => (
              <button
                key={unit}
                type="button"
                onClick={() => updateSettings({ defaultWeightUnit: unit })}
                className={`py-2.5 px-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  settings.defaultWeightUnit === unit
                    ? 'bg-[#D4AF37] text-[#0A0A0C] border-[#D4AF37]'
                    : 'bg-[#0D0D11] text-[#CBD5E1] border-white/10 hover:border-[#D4AF37]/40'
                }`}
              >
                {t.units[unit]}
              </button>
            ))}
          </div>
        </section>

        {/* Currency & Quick Management Links */}
        <section className="gold-card rounded-2xl p-5 space-y-4">
          <div>
            <p className="text-xs text-[#94A3B8]">{t.settings.currencySection}</p>
            <p className="mt-1 text-base font-bold text-[#F8E7A6]">{t.settings.currencyValue}</p>
          </div>

          <div className="pt-2 border-t border-white/10 space-y-2">
            <p className="text-xs font-semibold text-[#94A3B8]">{t.settings.quickShortcuts}</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onNavigate('gold-price')}
                className="px-3.5 py-2 rounded-xl bg-[#15151C] hover:bg-[#D4AF37]/20 text-[#F8E7A6] border border-[#D4AF37]/25 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Coins className="w-3.5 h-3.5" />
                <span>{t.nav['gold-price']}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('silver-price')}
                className="px-3.5 py-2 rounded-xl bg-[#15151C] hover:bg-[#D4AF37]/20 text-slate-200 border border-white/15 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{t.nav['silver-price']}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('receipt')}
                className="px-3.5 py-2 rounded-xl bg-[#15151C] hover:bg-[#D4AF37]/20 text-emerald-300 border border-emerald-500/25 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Receipt className="w-3.5 h-3.5" />
                <span>{t.nav.receipt}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('backup')}
                className="px-3.5 py-2 rounded-xl bg-[#15151C] hover:bg-[#D4AF37]/20 text-[#F8E7A6] border border-[#D4AF37]/25 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <DatabaseBackup className="w-3.5 h-3.5" />
                <span>{t.nav.backup}</span>
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* App Information & Limitations */}
      <section className="gold-card rounded-2xl p-5 space-y-3">
        <div className="flex items-center gap-2.5">
          <Info className="w-5 h-5 text-[#E5C158]" />
          <h3 className="text-base font-bold text-[#F5EFE6]">{t.settings.appInfoTitle}</h3>
        </div>
        <p className="text-sm text-[#CBD5E1] leading-relaxed">{t.settings.appInfoDesc}</p>
        <p className="text-xs text-[#94A3B8] leading-relaxed">{t.backup.noCloudNotice}</p>
        <p className="text-xs text-[#94A3B8] leading-relaxed">{t.settings.notebookDisabledInfo}</p>
      </section>

      {/* Danger Zone: Clear Local Data */}
      <section className="rounded-2xl border border-red-500/35 bg-red-500/5 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-red-300">{t.settings.dangerZone}</h3>
          <p className="text-xs text-[#CBD5E1] mt-1">{t.settings.clearAllConfirm}</p>
        </div>
        <button
          type="button"
          onClick={() => setConfirmReset(true)}
          className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer"
        >
          <Trash2 className="w-4 h-4" />
          <span>{t.settings.clearAllLocalData}</span>
        </button>
      </section>

      <ConfirmModal
        open={confirmReset}
        title={t.settings.clearAllLocalData}
        message={t.settings.clearAllConfirm}
        confirmLabel={t.common.confirm}
        cancelLabel={t.common.cancel}
        danger
        onCancel={() => setConfirmReset(false)}
        onConfirm={handleClearAll}
      />
    </div>
  );
};
