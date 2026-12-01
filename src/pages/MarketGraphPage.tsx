import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RefreshCw, TrendingDown, TrendingUp } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { ChartAsset, ChartRange, MarketChartResponse } from '../utils/bajus.mjs';
import { GRAMS_PER_BHORI, formatBDT, formatDateTime, formatUSD, roundTo } from '../utils/weight';

type ChartCurrency = 'USD' | 'BDT';
type MetalUnit = 'oz' | 'gram' | 'kg' | 'bhori';
type OilUnit = 'barrel' | 'liter';
type ChartUnit = MetalUnit | OilUnit;

const TROY_OUNCE_IN_GRAMS = 31.1034768;
export const LITERS_PER_BARREL = 158.9873;

function convertChartValue(
  rawUsdPrice: number,
  asset: ChartAsset,
  currency: ChartCurrency,
  unit: ChartUnit,
  usdToBdtRate: number
): number {
  let usdValue = rawUsdPrice;
  if (asset === 'oil') {
    usdValue = unit === 'liter' ? rawUsdPrice / LITERS_PER_BARREL : rawUsdPrice;
  } else {
    const unitFactor =
      unit === 'oz'
        ? 1
        : unit === 'gram'
          ? 1 / TROY_OUNCE_IN_GRAMS
          : unit === 'kg'
            ? 1000 / TROY_OUNCE_IN_GRAMS
            : GRAMS_PER_BHORI / TROY_OUNCE_IN_GRAMS;
    usdValue = rawUsdPrice * unitFactor;
  }

  if (currency === 'BDT') {
    const rate = usdToBdtRate > 0 ? usdToBdtRate : 0;
    return roundTo(usdValue * rate, 2);
  }
  return roundTo(usdValue, unit === 'gram' || unit === 'liter' ? 4 : 2);
}

interface MarketGraphPageProps {
  initialAsset?: ChartAsset;
}

export const MarketGraphPage: React.FC<MarketGraphPageProps> = ({ initialAsset = 'gold' }) => {
  const { t, lang, settings, isOnline } = useApp();

  const [asset, setAsset] = useState<ChartAsset>(initialAsset);
  const [currency, setCurrency] = useState<ChartCurrency>('USD');
  const [unit, setUnit] = useState<ChartUnit>(initialAsset === 'oil' ? 'barrel' : 'oz');
  const [range, setRange] = useState<ChartRange>('1d');

  useEffect(() => {
    setAsset(initialAsset);
    setUnit(initialAsset === 'oil' ? 'barrel' : 'oz');
  }, [initialAsset]);

  const handleSelectAsset = (next: ChartAsset) => {
    setAsset(next);
    if (next === 'oil') {
      setUnit((prev) => (prev === 'liter' ? 'liter' : 'barrel'));
    } else {
      setUnit((prev) =>
        prev === 'oz' || prev === 'gram' || prev === 'kg' || prev === 'bhori' ? prev : 'oz'
      );
    }
  };

  const [chartData, setChartData] = useState<MarketChartResponse | null>(null);
  const [loadingChart, setLoadingChart] = useState(false);
  const [usingCache, setUsingCache] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const cacheKey = `fj_chart_${asset}_${range}`;

  const loadChart = useCallback(async () => {
    setLoadingChart(true);
    setErrorMsg(null);
    setUsingCache(false);
    setHoverIndex(null);

    try {
      const res = await fetch(`/api/market-chart?metal=${asset}&range=${range}`, {
        cache: 'no-store',
      });
      const contentType = res.headers.get('content-type') ?? '';
      if (!res.ok || !contentType.includes('application/json')) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = (await res.json()) as MarketChartResponse;
      setChartData(data);
      try {
        localStorage.setItem(cacheKey, JSON.stringify(data));
      } catch {
        // Ignore quota errors
      }
    } catch {
      try {
        const cachedRaw = localStorage.getItem(cacheKey);
        if (cachedRaw) {
          setChartData(JSON.parse(cachedRaw) as MarketChartResponse);
          setUsingCache(true);
          return;
        }
      } catch {
        // Ignore malformed cache
      }
      setErrorMsg(t.graph.fetchError);
    } finally {
      setLoadingChart(false);
    }
  }, [asset, range, cacheKey, t.graph.fetchError]);

  useEffect(() => {
    void loadChart();
  }, [loadChart]);

  const effectiveBdtRate = settings.usdToBdtRate > 0 ? settings.usdToBdtRate : 125;

  const convertedSeries = useMemo(() => {
    if (!chartData || chartData.points.length === 0) return [];
    return chartData.points.map((pt) => ({
      time: pt.time,
      value: convertChartValue(pt.priceUsdOz, asset, currency, unit, effectiveBdtRate),
    }));
  }, [chartData, asset, currency, unit, effectiveBdtRate]);

  const currentVal = chartData
    ? convertChartValue(chartData.currentPriceUsdOz, asset, currency, unit, effectiveBdtRate)
    : 0;
  const prevCloseVal = chartData
    ? convertChartValue(chartData.previousCloseUsdOz, asset, currency, unit, effectiveBdtRate)
    : 0;
  const isSmallUnit = unit === 'gram' || unit === 'liter';
  const deltaVal = roundTo(currentVal - prevCloseVal, isSmallUnit ? 4 : 2);
  const deltaPct =
    prevCloseVal > 0 ? roundTo(((currentVal - prevCloseVal) / prevCloseVal) * 100, 2) : 0;
  const isPositive = deltaVal >= 0;

  const minVal =
    convertedSeries.length > 0 ? Math.min(...convertedSeries.map((p) => p.value)) : 0;
  const maxVal =
    convertedSeries.length > 0 ? Math.max(...convertedSeries.map((p) => p.value)) : 0;

  const formatMoney = (val: number) => {
    if (currency === 'BDT') return formatBDT(val, lang);
    return formatUSD(val, lang);
  };

  // SVG Chart Geometry
  const width = 760;
  const height = 320;
  const padLeft = 72;
  const padRight = 18;
  const padTop = 20;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const yRange = maxVal - minVal;
  const yMin = yRange === 0 ? minVal * 0.99 : minVal - yRange * 0.08;
  const yMax = yRange === 0 ? maxVal * 1.01 : maxVal + yRange * 0.08;
  const ySpan = Math.max(0.0001, yMax - yMin);

  const coords = convertedSeries.map((pt, idx) => {
    const x =
      convertedSeries.length === 1
        ? padLeft + plotW / 2
        : padLeft + (idx / (convertedSeries.length - 1)) * plotW;
    const y = padTop + ((yMax - pt.value) / ySpan) * plotH;
    return { x, y, ...pt };
  });

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(2)} ${c.y.toFixed(2)}`)
    .join(' ');

  const areaPath =
    coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(2)} ${(padTop + plotH).toFixed(
          2
        )} L ${coords[0].x.toFixed(2)} ${(padTop + plotH).toFixed(2)} Z`
      : '';

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((tRatio) => {
    const val = yMin + (1 - tRatio) * ySpan;
    const y = padTop + tRatio * plotH;
    return { y, val };
  });

  const xTickIndices =
    coords.length <= 1
      ? [0]
      : [0, 0.25, 0.5, 0.75, 1].map((r) => Math.round(r * (coords.length - 1)));

  const formatAxisTime = (ms: number) => {
    const d = new Date(ms);
    if (range === '1d') {
      return new Intl.DateTimeFormat(lang === 'bn' ? 'bn-BD' : 'en-US', {
        hour: '2-digit',
        minute: '2-digit',
      }).format(d);
    }
    return new Intl.DateTimeFormat(lang === 'bn' ? 'bn-BD' : 'en-GB', {
      day: 'numeric',
      month: 'short',
    }).format(d);
  };

  const handlePointerMove = (clientX: number) => {
    if (!svgRef.current || coords.length === 0) return;
    const rect = svgRef.current.getBoundingClientRect();
    const relX = ((clientX - rect.left) / rect.width) * width;
    let nearest = 0;
    let minDist = Infinity;
    for (let i = 0; i < coords.length; i++) {
      const dist = Math.abs(coords[i].x - relX);
      if (dist < minDist) {
        minDist = dist;
        nearest = i;
      }
    }
    setHoverIndex(nearest);
  };

  const activePoint =
    hoverIndex !== null && coords[hoverIndex]
      ? coords[hoverIndex]
      : coords.length > 0
        ? coords[coords.length - 1]
        : null;

  const lineStroke = asset === 'gold' ? '#E5C158' : asset === 'silver' ? '#CBD5E1' : '#F59E0B';
  const assetLabel =
    asset === 'gold' ? t.common.gold : asset === 'silver' ? t.common.silver : t.graph.crudeOil;

  return (
    <div className="space-y-5 animate-fade-in-up">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold gold-gradient-text font-display">{t.graph.title}</h2>
          <p className="text-sm text-[#94A3B8] mt-1">{t.graph.subtitle}</p>
        </div>
        <button
          type="button"
          disabled={loadingChart || !isOnline}
          onClick={() => void loadChart()}
          className="px-4 py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#E5C158] disabled:opacity-50 text-[#0A0A0C] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 w-fit cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${loadingChart ? 'animate-spin' : ''}`} />
          <span>{t.graph.refreshBtn}</span>
        </button>
      </div>

      {/* Controls Bar (Toggle + Dropdowns) */}
      <div className="gold-card rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
        {/* Asset Toggle (Gold / Silver / Crude Oil) */}
        <div className="lg:col-span-5">
          <label className="block text-[11px] font-semibold text-[#94A3B8] mb-1.5">
            {t.graph.metalLabel}
          </label>
          <div className="grid grid-cols-3 gap-1.5 bg-[#0B0B0E] border border-[#D4AF37]/25 rounded-xl p-1">
            <button
              type="button"
              onClick={() => handleSelectAsset('gold')}
              className={`py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                asset === 'gold' ? 'bg-[#D4AF37] text-[#0A0A0C]' : 'text-[#CBD5E1]'
              }`}
            >
              {t.common.gold}
            </button>
            <button
              type="button"
              onClick={() => handleSelectAsset('silver')}
              className={`py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                asset === 'silver' ? 'bg-slate-200 text-[#0A0A0C]' : 'text-[#CBD5E1]'
              }`}
            >
              {t.common.silver}
            </button>
            <button
              type="button"
              onClick={() => handleSelectAsset('oil')}
              className={`py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                asset === 'oil' ? 'bg-amber-500 text-[#0A0A0C]' : 'text-amber-300'
              }`}
            >
              {t.graph.crudeOil}
            </button>
          </div>
        </div>

        {/* Currency Dropdown */}
        <div className="lg:col-span-2">
          <label className="block text-[11px] font-semibold text-[#94A3B8] mb-1.5">
            {t.graph.currencyLabel}
          </label>
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value as ChartCurrency)}
            className="w-full px-3 py-2.5 rounded-xl bg-[#0B0B0E] border border-[#D4AF37]/30 focus:border-[#E5C158] outline-none text-sm font-bold text-[#F8E7A6]"
          >
            <option value="USD">USD ($)</option>
            <option value="BDT">BDT (৳)</option>
          </select>
        </div>

        {/* Weight/Volume Unit Dropdown */}
        <div className="lg:col-span-3">
          <label className="block text-[11px] font-semibold text-[#94A3B8] mb-1.5">
            {t.graph.unitLabel}
          </label>
          <select
            value={unit}
            onChange={(e) => setUnit(e.target.value as ChartUnit)}
            className="w-full px-3 py-2.5 rounded-xl bg-[#0B0B0E] border border-[#D4AF37]/30 focus:border-[#E5C158] outline-none text-sm font-bold text-[#F8E7A6]"
          >
            {asset === 'oil' ? (
              <>
                <option value="barrel">{t.graph.units.barrel}</option>
                <option value="liter">{t.graph.units.liter}</option>
              </>
            ) : (
              <>
                <option value="oz">{t.graph.units.oz}</option>
                <option value="gram">{t.graph.units.gram}</option>
                <option value="kg">{t.graph.units.kg}</option>
                <option value="bhori">{t.graph.units.bhori}</option>
              </>
            )}
          </select>
        </div>

        {/* Time Range Dropdown */}
        <div className="lg:col-span-2">
          <label className="block text-[11px] font-semibold text-[#94A3B8] mb-1.5">
            {t.graph.rangeLabel}
          </label>
          <select
            value={range}
            onChange={(e) => setRange(e.target.value as ChartRange)}
            className="w-full px-3 py-2.5 rounded-xl bg-[#0B0B0E] border border-[#D4AF37]/30 focus:border-[#E5C158] outline-none text-sm font-bold text-[#F8E7A6]"
          >
            {(['1d', '5d', '1mo', '6mo', '1y'] as ChartRange[]).map((r) => (
              <option key={r} value={r}>
                {t.graph.ranges[r]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Hero Live Price + Chart Container */}
      <div className="gold-card rounded-3xl p-5 sm:p-6 space-y-5 bg-[#09090B]">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <p className="text-xs font-semibold text-[#94A3B8]">
              {assetLabel} • {t.graph.units[unit]} • {currency}
            </p>
            <div className="mt-1 flex items-baseline gap-3 flex-wrap">
              <span className="text-3xl sm:text-4xl font-bold text-[#F5EFE6] tabular-nums">
                {activePoint ? formatMoney(activePoint.value) : formatMoney(currentVal)}
              </span>
              {chartData && (
                <span
                  className={`inline-flex items-center gap-1 text-sm font-bold tabular-nums ${
                    isPositive ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {isPositive ? (
                    <TrendingUp className="w-4 h-4" />
                  ) : (
                    <TrendingDown className="w-4 h-4" />
                  )}
                  <span>
                    {isPositive ? '+' : ''}
                    {deltaVal} ({isPositive ? '+' : ''}
                    {deltaPct}%)
                  </span>
                </span>
              )}
            </div>
            {activePoint && (
              <p className="mt-1 text-xs text-[#E5C158] tabular-nums">
                {formatDateTime(new Date(activePoint.time).toISOString(), lang)}
              </p>
            )}
          </div>

          <div className="grid grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl bg-[#111116] border border-white/10 px-3 py-2">
              <p className="text-[#94A3B8]">{t.graph.highLabel}</p>
              <p className="font-bold text-emerald-300 tabular-nums mt-0.5">
                {formatMoney(maxVal)}
              </p>
            </div>
            <div className="rounded-xl bg-[#111116] border border-white/10 px-3 py-2">
              <p className="text-[#94A3B8]">{t.graph.lowLabel}</p>
              <p className="font-bold text-red-300 tabular-nums mt-0.5">{formatMoney(minVal)}</p>
            </div>
            <div className="rounded-xl bg-[#111116] border border-white/10 px-3 py-2">
              <p className="text-[#94A3B8]">{t.graph.openLabel}</p>
              <p className="font-bold text-[#CBD5E1] tabular-nums mt-0.5">
                {formatMoney(prevCloseVal)}
              </p>
            </div>
          </div>
        </div>

        {usingCache && (
          <p className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/25 rounded-xl px-3 py-2">
            {t.graph.offlineCacheNotice}
          </p>
        )}

        {errorMsg && !chartData ? (
          <div className="py-16 text-center text-sm text-red-300">{errorMsg}</div>
        ) : loadingChart && coords.length === 0 ? (
          <div className="py-16 text-center text-sm text-[#E5C158]">{t.common.loading}</div>
        ) : coords.length === 0 ? (
          <div className="py-16 text-center text-sm text-[#94A3B8]">{t.common.noData}</div>
        ) : (
          <div className="space-y-2">
            <div className="w-full overflow-hidden rounded-2xl bg-[#050507] border border-[#D4AF37]/20 p-2">
              <svg
                ref={svgRef}
                viewBox={`0 0 ${width} ${height}`}
                className="w-full h-auto touch-none select-none"
                onMouseMove={(e) => handlePointerMove(e.clientX)}
                onMouseLeave={() => setHoverIndex(null)}
                onTouchMove={(e) => {
                  if (e.touches[0]) handlePointerMove(e.touches[0].clientX);
                }}
              >
                <defs>
                  <linearGradient id="chartAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={lineStroke} stopOpacity="0.32" />
                    <stop offset="100%" stopColor={lineStroke} stopOpacity="0.02" />
                  </linearGradient>
                </defs>

                {yTicks.map((tick, idx) => (
                  <g key={idx}>
                    <line
                      x1={padLeft}
                      y1={tick.y}
                      x2={width - padRight}
                      y2={tick.y}
                      stroke="rgba(255,255,255,0.1)"
                      strokeDasharray="3 3"
                    />
                    <text
                      x={padLeft - 8}
                      y={tick.y + 4}
                      textAnchor="end"
                      fill="#94A3B8"
                      fontSize="11"
                    >
                      {currency === 'BDT'
                        ? `৳${tick.val >= 100 ? Math.round(tick.val).toLocaleString() : tick.val.toFixed(1)}`
                        : `$${tick.val.toFixed(isSmallUnit ? 3 : 2)}`}
                    </text>
                  </g>
                ))}

                {xTickIndices.map((ptIdx, idx) => {
                  const pt = coords[ptIdx];
                  if (!pt) return null;
                  return (
                    <g key={idx}>
                      <line
                        x1={pt.x}
                        y1={padTop}
                        x2={pt.x}
                        y2={padTop + plotH}
                        stroke="rgba(255,255,255,0.08)"
                        strokeDasharray="3 3"
                      />
                      <text
                        x={pt.x}
                        y={height - 10}
                        textAnchor="middle"
                        fill="#94A3B8"
                        fontSize="11"
                      >
                        {formatAxisTime(pt.time)}
                      </text>
                    </g>
                  );
                })}

                {areaPath && <path d={areaPath} fill="url(#chartAreaGrad)" />}
                <path
                  d={linePath}
                  fill="none"
                  stroke={lineStroke}
                  strokeWidth="2.4"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />

                {activePoint && (
                  <g>
                    <line
                      x1={activePoint.x}
                      y1={padTop}
                      x2={activePoint.x}
                      y2={padTop + plotH}
                      stroke="rgba(229, 193, 88, 0.5)"
                      strokeWidth="1"
                    />
                    <circle
                      cx={activePoint.x}
                      cy={activePoint.y}
                      r="5"
                      fill={lineStroke}
                      stroke="#0A0A0C"
                      strokeWidth="2"
                    />
                  </g>
                )}
              </svg>
            </div>
            <p className="text-[11px] text-[#94A3B8] text-center">{t.graph.hoverHint}</p>
          </div>
        )}
      </div>
    </div>
  );
};
