import React, { useMemo, useState } from 'react';
import { ArrowUpDown, Check, Copy, Info, RotateCcw, Scale } from 'lucide-react';
import { DollarRateWidget } from '../components/DollarRateWidget';
import { useApp } from '../context/AppContext';
import type { WeightUnit } from '../types/jewellery';
import {
  componentsToGrams,
  convertAllFromGrams,
  convertUnitValue,
  formatDecomposedWeight,
  formatNumberLocale,
  gramsToDecomposed,
  roundTo,
} from '../utils/weight';

const UNITS: WeightUnit[] = ['bhori', 'ana', 'roti', 'point', 'gram'];

export const WeightConverterPage: React.FC = () => {
  const { t, lang } = useApp();
  const [tab, setTab] = useState<'bidirectional' | 'single' | 'dollar'>('bidirectional');

  // Bidirectional synchronized state
  const [gramInput, setGramInput] = useState('11.664');
  const [bhoriIn, setBhoriIn] = useState('1');
  const [anaIn, setAnaIn] = useState('0');
  const [rotiIn, setRotiIn] = useState('0');
  const [pointIn, setPointIn] = useState('0');

  // Single-unit -> all-units tab state
  const [singleValue, setSingleValue] = useState('1');
  const [singleUnit, setSingleUnit] = useState<WeightUnit>('bhori');

  const [copied, setCopied] = useState(false);

  const handleGramChange = (val: string) => {
    setGramInput(val);
    const num = Number(val);
    if (val.trim() === '' || !Number.isFinite(num) || num <= 0) {
      setBhoriIn('0');
      setAnaIn('0');
      setRotiIn('0');
      setPointIn('0');
      return;
    }
    const d = gramsToDecomposed(num);
    setBhoriIn(String(d.bhori));
    setAnaIn(String(d.ana));
    setRotiIn(String(d.roti));
    setPointIn(String(d.point));
  };

  const handleTraditionalChange = (
    nextBhori: string,
    nextAna: string,
    nextRoti: string,
    nextPoint: string
  ) => {
    setBhoriIn(nextBhori);
    setAnaIn(nextAna);
    setRotiIn(nextRoti);
    setPointIn(nextPoint);

    const grams = componentsToGrams({
      bhori: Number(nextBhori) || 0,
      ana: Number(nextAna) || 0,
      roti: Number(nextRoti) || 0,
      point: Number(nextPoint) || 0,
    });
    setGramInput(grams > 0 ? String(roundTo(grams, 4)) : '0');
  };

  const activeConversion = useMemo(() => {
    if (tab === 'bidirectional') {
      const g = Number(gramInput);
      return convertAllFromGrams(Number.isFinite(g) && g >= 0 ? g : 0);
    }
    const val = Number(singleValue);
    return convertUnitValue(Number.isFinite(val) && val >= 0 ? val : 0, singleUnit);
  }, [tab, gramInput, singleValue, singleUnit]);

  const handleClear = () => {
    if (tab === 'bidirectional') {
      setGramInput('');
      setBhoriIn('');
      setAnaIn('');
      setRotiIn('');
      setPointIn('');
    } else {
      setSingleValue('');
    }
  };

  const handleCopy = async () => {
    const lines = [
      `${t.appName} — ${t.converter.title}`,
      `${t.converter.traditionalBreakdown}: ${formatDecomposedWeight(activeConversion.grams, lang)}`,
      `${t.units.gram}: ${activeConversion.grams}`,
      `${t.units.bhori}: ${activeConversion.bhori}`,
      `${t.units.ana}: ${activeConversion.ana}`,
      `${t.units.roti}: ${activeConversion.roti}`,
      `${t.units.point}: ${activeConversion.point}`,
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex items-center gap-3">
        <div className="p-3 rounded-2xl bg-[#D4AF37]/15 text-[#E5C158]">
          <Scale className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-2xl font-bold gold-gradient-text font-display">
            {t.converter.title}
          </h2>
          <p className="text-sm text-[#94A3B8]">{t.converter.subtitle}</p>
        </div>
      </div>

      {/* Rules Banner */}
      <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#131318] p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-[#E5C158] shrink-0 mt-0.5" />
        <p className="text-xs sm:text-sm font-medium text-[#F8E7A6]">{t.converter.rulesTitle}</p>
      </div>

      {/* Mode Tabs */}
      <div className="inline-flex flex-wrap w-full sm:w-auto rounded-2xl bg-[#121217] border border-[#D4AF37]/25 p-1 gap-1">
        <button
          type="button"
          onClick={() => setTab('bidirectional')}
          className={`flex-1 sm:flex-initial py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
            tab === 'bidirectional' ? 'bg-[#D4AF37] text-[#0A0A0C]' : 'text-[#CBD5E1]'
          }`}
        >
          {t.converter.bidirectionalTab}
        </button>
        <button
          type="button"
          onClick={() => setTab('single')}
          className={`flex-1 sm:flex-initial py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
            tab === 'single' ? 'bg-[#D4AF37] text-[#0A0A0C]' : 'text-[#CBD5E1]'
          }`}
        >
          {t.converter.allUnitsTab}
        </button>
        <button
          type="button"
          onClick={() => setTab('dollar')}
          className={`flex-1 sm:flex-initial py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
            tab === 'dollar' ? 'bg-emerald-400 text-[#0A0A0C]' : 'text-emerald-300'
          }`}
        >
          {t.dollar.tabLabel}
        </button>
      </div>

      {tab === 'dollar' ? (
        <DollarRateWidget />
      ) : (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Input Controls */}
        <div className="lg:col-span-6 gold-card rounded-2xl p-5 space-y-5">
          {tab === 'bidirectional' ? (
            <>
              {/* Gram Input Box */}
              <div className="rounded-2xl bg-[#0C0C10] border border-[#D4AF37]/30 p-4 space-y-2">
                <label className="block text-sm font-bold text-[#F8E7A6]">
                  {t.units.gram} (Gram)
                </label>
                <p className="text-[11px] text-[#94A3B8]">{t.converter.gramToTraditionalHint}</p>
                <input
                  type="number"
                  min="0"
                  step="any"
                  inputMode="decimal"
                  value={gramInput}
                  onChange={(e) => handleGramChange(e.target.value)}
                  placeholder="0.00"
                  className="w-full px-4 py-3 rounded-xl bg-[#14141A] border border-[#D4AF37]/35 focus:border-[#E5C158] outline-none text-2xl font-bold text-[#F5EFE6] tabular-nums"
                />
              </div>

              <div className="flex items-center justify-center text-[#D4AF37]">
                <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-[#D4AF37]/10 border border-[#D4AF37]/25 text-xs font-semibold">
                  <ArrowUpDown className="w-3.5 h-3.5" />
                  <span>
                    {t.units.gram} ↔ {t.units.bhori}-{t.units.ana}-{t.units.roti}-{t.units.point}
                  </span>
                </div>
              </div>

              {/* Bhori-Ana-Roti-Point Input Boxes */}
              <div className="rounded-2xl bg-[#0C0C10] border border-[#D4AF37]/30 p-4 space-y-3">
                <div>
                  <p className="text-sm font-bold text-[#F8E7A6]">
                    {t.units.bhori} • {t.units.ana} • {t.units.roti} • {t.units.point}
                  </p>
                  <p className="text-[11px] text-[#94A3B8] mt-0.5">
                    {t.converter.traditionalToGramHint}
                  </p>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div>
                    <label className="block text-xs text-[#CBD5E1] mb-1">{t.units.bhori}</label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      inputMode="decimal"
                      value={bhoriIn}
                      onChange={(e) =>
                        handleTraditionalChange(e.target.value, anaIn, rotiIn, pointIn)
                      }
                      placeholder="0"
                      className="w-full px-3 py-2.5 rounded-xl bg-[#14141A] border border-[#D4AF37]/30 focus:border-[#E5C158] outline-none text-base font-bold text-[#F5EFE6] tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#CBD5E1] mb-1">{t.units.ana}</label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      inputMode="decimal"
                      value={anaIn}
                      onChange={(e) =>
                        handleTraditionalChange(bhoriIn, e.target.value, rotiIn, pointIn)
                      }
                      placeholder="0"
                      className="w-full px-3 py-2.5 rounded-xl bg-[#14141A] border border-[#D4AF37]/30 focus:border-[#E5C158] outline-none text-base font-bold text-[#F5EFE6] tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#CBD5E1] mb-1">{t.units.roti}</label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      inputMode="decimal"
                      value={rotiIn}
                      onChange={(e) =>
                        handleTraditionalChange(bhoriIn, anaIn, e.target.value, pointIn)
                      }
                      placeholder="0"
                      className="w-full px-3 py-2.5 rounded-xl bg-[#14141A] border border-[#D4AF37]/30 focus:border-[#E5C158] outline-none text-base font-bold text-[#F5EFE6] tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#CBD5E1] mb-1">{t.units.point}</label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      inputMode="decimal"
                      value={pointIn}
                      onChange={(e) =>
                        handleTraditionalChange(bhoriIn, anaIn, rotiIn, e.target.value)
                      }
                      placeholder="0"
                      className="w-full px-3 py-2.5 rounded-xl bg-[#14141A] border border-[#D4AF37]/30 focus:border-[#E5C158] outline-none text-base font-bold text-[#F5EFE6] tabular-nums"
                    />
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                  {t.converter.enterValue}
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  inputMode="decimal"
                  value={singleValue}
                  onChange={(e) => setSingleValue(e.target.value)}
                  placeholder="0"
                  className="w-full px-4 py-3.5 rounded-xl bg-[#0B0B0E] border border-[#D4AF37]/35 focus:border-[#E5C158] outline-none text-2xl font-bold text-[#F5EFE6] tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                  {t.converter.selectInputUnit}
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {UNITS.map((unit) => (
                    <button
                      key={unit}
                      type="button"
                      onClick={() => setSingleUnit(unit)}
                      className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
                        singleUnit === unit
                          ? 'bg-[#D4AF37] text-[#0A0A0C] border-[#D4AF37]'
                          : 'bg-[#0D0D11] text-[#CBD5E1] border-white/10 hover:border-[#D4AF37]/40'
                      }`}
                    >
                      {t.units[unit]}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={handleCopy}
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#1A1A22] hover:bg-[#242430] text-[#F8E7A6] border border-[#D4AF37]/30 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? t.common.copied : t.common.copy}</span>
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="py-2.5 px-4 rounded-xl bg-[#15151B] hover:bg-[#202028] text-[#CBD5E1] border border-white/10 text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{t.common.clear}</span>
            </button>
          </div>
        </div>

        {/* Right: Output Summary */}
        <div className="lg:col-span-6 gold-card rounded-2xl p-5 space-y-5">
          <div>
            <p className="text-xs font-semibold text-[#94A3B8]">
              {t.converter.traditionalBreakdown}
            </p>
            <div className="mt-2 rounded-2xl bg-[#0C0C10] border border-[#D4AF37]/30 p-4">
              <p className="text-xl sm:text-2xl font-bold gold-gradient-text">
                {formatDecomposedWeight(activeConversion.grams, lang)}
              </p>
              <div className="mt-3 grid grid-cols-4 gap-2 text-center">
                {(
                  [
                    ['bhori', activeConversion.decomposed.bhori],
                    ['ana', activeConversion.decomposed.ana],
                    ['roti', activeConversion.decomposed.roti],
                    ['point', activeConversion.decomposed.point],
                  ] as [WeightUnit, number][]
                ).map(([u, num]) => (
                  <div key={u} className="rounded-xl bg-[#14141A] p-2.5 border border-white/5">
                    <p className="text-base sm:text-lg font-bold text-[#F5EFE6] tabular-nums">
                      {formatNumberLocale(num, lang, 2)}
                    </p>
                    <p className="text-[11px] text-[#94A3B8]">{t.units[u]}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-[#94A3B8] mb-2">
              {t.converter.allUnitsOutput}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {UNITS.map((unit) => (
                <div
                  key={unit}
                  className="rounded-xl bg-[#0D0D11] border border-[#D4AF37]/20 p-3.5 flex items-center justify-between"
                >
                  <span className="text-sm font-medium text-[#CBD5E1]">{t.units[unit]}</span>
                  <span className="text-lg font-bold text-[#F8E7A6] tabular-nums">
                    {formatNumberLocale(
                      unit === 'gram' ? activeConversion.grams : activeConversion[unit],
                      lang,
                      6
                    )}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      )}
    </div>
  );
};
