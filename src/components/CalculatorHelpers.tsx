import React, { useState } from 'react';
import { ArrowDownToLine, Calculator as CalcIcon, Minus, Plus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { WeightUnit } from '../types/jewellery';
import {
  componentsToGrams,
  formatDecomposedWeight,
  formatNumberLocale,
  roundTo,
  unitToGrams,
} from '../utils/weight';

interface WeightMathHelperProps {
  onApplyGrams: (grams: number) => void;
}

type Op = 'add' | 'sub';

export const WeightMathHelper: React.FC<WeightMathHelperProps> = ({ onApplyGrams }) => {
  const { t, lang } = useApp();
  const [op, setOp] = useState<Op>('add');

  const [w1Bhori, setW1Bhori] = useState('');
  const [w1Ana, setW1Ana] = useState('');
  const [w1Roti, setW1Roti] = useState('');
  const [w1Point, setW1Point] = useState('');
  const [w1Gram, setW1Gram] = useState('');

  const [w2Bhori, setW2Bhori] = useState('');
  const [w2Ana, setW2Ana] = useState('');
  const [w2Roti, setW2Roti] = useState('');
  const [w2Point, setW2Point] = useState('');
  const [w2Gram, setW2Gram] = useState('');

  const grams1 =
    componentsToGrams({
      bhori: Number(w1Bhori) || 0,
      ana: Number(w1Ana) || 0,
      roti: Number(w1Roti) || 0,
      point: Number(w1Point) || 0,
    }) + unitToGrams(Number(w1Gram) || 0, 'gram');

  const grams2 =
    componentsToGrams({
      bhori: Number(w2Bhori) || 0,
      ana: Number(w2Ana) || 0,
      roti: Number(w2Roti) || 0,
      point: Number(w2Point) || 0,
    }) + unitToGrams(Number(w2Gram) || 0, 'gram');

  const rawResultGrams = op === 'add' ? grams1 + grams2 : grams1 - grams2;
  const isNegative = rawResultGrams < 0;
  const safeResultGrams = roundTo(Math.max(0, rawResultGrams), 6);

  const renderWeightRow = (
    label: string,
    vals: { b: string; a: string; r: string; p: string; g: string },
    setters: {
      setB: (v: string) => void;
      setA: (v: string) => void;
      setR: (v: string) => void;
      setP: (v: string) => void;
      setG: (v: string) => void;
    }
  ) => (
    <div className="space-y-1.5">
      <p className="text-xs font-medium text-[#CBD5E1]">{label}</p>
      <div className="grid grid-cols-5 gap-1.5">
        {(
          [
            ['bhori', vals.b, setters.setB],
            ['ana', vals.a, setters.setA],
            ['roti', vals.r, setters.setR],
            ['point', vals.p, setters.setP],
            ['gram', vals.g, setters.setG],
          ] as [WeightUnit, string, (v: string) => void][]
        ).map(([unit, val, setter]) => (
          <div key={unit}>
            <label className="block text-[10px] text-[#94A3B8] mb-0.5 text-center">
              {t.units[unit]}
            </label>
            <input
              type="number"
              min="0"
              step="any"
              inputMode="decimal"
              value={val}
              onChange={(e) => setter(e.target.value)}
              placeholder="0"
              className="w-full px-2 py-2 rounded-lg bg-[#0B0B0E] border border-[#D4AF37]/25 focus:border-[#E5C158] outline-none text-xs text-center text-[#F5EFE6] tabular-nums"
            />
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="gold-card rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-[#F8E7A6]">{t.calculator.weightAddSubTitle}</h3>
        <div className="inline-flex rounded-xl bg-[#0D0D11] border border-[#D4AF37]/25 p-0.5">
          <button
            type="button"
            onClick={() => setOp('add')}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
              op === 'add' ? 'bg-[#D4AF37] text-[#0A0A0C]' : 'text-[#CBD5E1]'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t.calculator.addWeight}</span>
          </button>
          <button
            type="button"
            onClick={() => setOp('sub')}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
              op === 'sub' ? 'bg-[#D4AF37] text-[#0A0A0C]' : 'text-[#CBD5E1]'
            }`}
          >
            <Minus className="w-3.5 h-3.5" />
            <span>{t.calculator.subtractWeight}</span>
          </button>
        </div>
      </div>

      {renderWeightRow(
        lang === 'bn' ? 'প্রথম ওজন' : 'First Weight',
        { b: w1Bhori, a: w1Ana, r: w1Roti, p: w1Point, g: w1Gram },
        {
          setB: setW1Bhori,
          setA: setW1Ana,
          setR: setW1Roti,
          setP: setW1Point,
          setG: setW1Gram,
        }
      )}

      {renderWeightRow(
        lang === 'bn' ? 'দ্বিতীয় ওজন' : 'Second Weight',
        { b: w2Bhori, a: w2Ana, r: w2Roti, p: w2Point, g: w2Gram },
        {
          setB: setW2Bhori,
          setA: setW2Ana,
          setR: setW2Roti,
          setP: setW2Point,
          setG: setW2Gram,
        }
      )}

      <div className="rounded-xl bg-[#0C0C10] border border-[#D4AF37]/20 p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="text-[11px] text-[#94A3B8]">{t.calculator.resultLabel}</p>
          {isNegative ? (
            <p className="text-xs text-red-400 font-medium">
              {lang === 'bn'
                ? 'দ্বিতীয় ওজন প্রথম ওজনের চেয়ে বেশি হতে পারবে না।'
                : 'Second weight cannot exceed first weight.'}
            </p>
          ) : (
            <>
              <p className="text-sm font-bold text-[#F5EFE6]">
                {formatDecomposedWeight(safeResultGrams, lang)}
              </p>
              <p className="text-xs text-[#E5C158] tabular-nums">
                {formatNumberLocale(safeResultGrams, lang, 4)} {t.units.gram}
              </p>
            </>
          )}
        </div>
        <button
          type="button"
          disabled={isNegative || safeResultGrams <= 0}
          onClick={() => onApplyGrams(safeResultGrams)}
          className="px-3 py-2 rounded-xl bg-[#D4AF37]/20 hover:bg-[#D4AF37] text-[#F4D77B] hover:text-[#0A0A0C] disabled:opacity-40 text-xs font-semibold inline-flex items-center justify-center gap-1.5 border border-[#D4AF37]/30 transition cursor-pointer"
        >
          <ArrowDownToLine className="w-3.5 h-3.5" />
          <span>{t.calculator.applyWeightResult}</span>
        </button>
      </div>
    </div>
  );
};

type ArithOp = '+' | '-' | '*' | '/' | '%';

export const ArithmeticHelper: React.FC = () => {
  const { t, lang } = useApp();
  const [valA, setValA] = useState('');
  const [valB, setValB] = useState('');
  const [op, setOp] = useState<ArithOp>('+');

  const a = Number(valA);
  const b = Number(valB);
  const hasInputs = valA.trim() !== '' && valB.trim() !== '' && Number.isFinite(a) && Number.isFinite(b);

  let resultText = '—';
  let errorText: string | null = null;

  if (hasInputs) {
    switch (op) {
      case '+':
        resultText = formatNumberLocale(roundTo(a + b, 6), lang, 6);
        break;
      case '-':
        resultText = formatNumberLocale(roundTo(a - b, 6), lang, 6);
        break;
      case '*':
        resultText = formatNumberLocale(roundTo(a * b, 6), lang, 6);
        break;
      case '/':
        if (b === 0) {
          errorText = lang === 'bn' ? '০ দিয়ে ভাগ করা যায় না' : 'Cannot divide by zero';
        } else {
          resultText = formatNumberLocale(roundTo(a / b, 6), lang, 6);
        }
        break;
      case '%':
        resultText = formatNumberLocale(roundTo((a * b) / 100, 6), lang, 6);
        break;
    }
  }

  return (
    <div className="gold-card rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex items-center gap-2">
        <CalcIcon className="w-4 h-4 text-[#E5C158]" />
        <h3 className="text-sm font-bold text-[#F8E7A6]">{t.calculator.arithmeticTitle}</h3>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-[11px] text-[#94A3B8] mb-1">{t.calculator.firstValue}</label>
          <input
            type="number"
            step="any"
            inputMode="decimal"
            value={valA}
            onChange={(e) => setValA(e.target.value)}
            placeholder="0"
            className="w-full px-3 py-2.5 rounded-xl bg-[#0B0B0E] border border-[#D4AF37]/25 focus:border-[#E5C158] outline-none text-sm text-[#F5EFE6] tabular-nums"
          />
        </div>
        <div>
          <label className="block text-[11px] text-[#94A3B8] mb-1">
            {op === '%' ? (lang === 'bn' ? 'শতাংশ (%)' : 'Percentage (%)') : t.calculator.secondValue}
          </label>
          <input
            type="number"
            step="any"
            inputMode="decimal"
            value={valB}
            onChange={(e) => setValB(e.target.value)}
            placeholder="0"
            className="w-full px-3 py-2.5 rounded-xl bg-[#0B0B0E] border border-[#D4AF37]/25 focus:border-[#E5C158] outline-none text-sm text-[#F5EFE6] tabular-nums"
          />
        </div>
      </div>

      <div className="grid grid-cols-5 gap-2">
        {(
          [
            ['+', '+'],
            ['-', '−'],
            ['*', '×'],
            ['/', '÷'],
            ['%', '%'],
          ] as [ArithOp, string][]
        ).map(([symbol, label]) => (
          <button
            key={symbol}
            type="button"
            onClick={() => setOp(symbol)}
            className={`py-2.5 rounded-xl text-base font-bold border transition cursor-pointer ${
              op === symbol
                ? 'bg-[#D4AF37] text-[#0A0A0C] border-[#D4AF37]'
                : 'bg-[#15151C] text-[#CBD5E1] border-[#D4AF37]/20 hover:border-[#D4AF37]/50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="rounded-xl bg-[#0C0C10] border border-[#D4AF37]/20 p-3 flex items-center justify-between">
        <span className="text-xs text-[#94A3B8]">{t.calculator.resultLabel}</span>
        {errorText ? (
          <span className="text-xs text-red-400 font-semibold">{errorText}</span>
        ) : (
          <span className="text-lg font-bold text-[#F8E7A6] tabular-nums">{resultText}</span>
        )}
      </div>
    </div>
  );
};
