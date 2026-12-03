import React, { useState } from 'react';
import { CheckCircle2, RefreshCw, WifiOff } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatDateTime } from '../utils/weight';

export const FetchBajusBanner: React.FC = () => {
  const {
    t,
    lang,
    isOnline,
    fetchingPrices,
    bajusRateDate,
    priceFetchError,
    goldPrices,
    fetchLatestBajusPrices,
  } = useApp();
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const lastAutoSyncAt = goldPrices.find((g) => g.id === '22K')?.updatedAt ?? null;

  const handleFetch = async () => {
    setFeedback(null);
    const res = await fetchLatestBajusPrices(true);
    if (res.ok) {
      setFeedback({
        type: 'success',
        text: res.rateDate
          ? `${t.prices.onlineUpdated} (${t.prices.bajusSourceBadge}: ${res.rateDate})`
          : t.prices.onlineUpdated,
      });
    } else {
      setFeedback({ type: 'error', text: t.prices.onlineError });
    }
  };

  return (
    <div className="space-y-2">
      <div className="gold-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#D4AF37]/20 text-[#F4D77B] border border-[#D4AF37]/30">
              {t.prices.bajusSourceBadge}
            </span>
            {bajusRateDate && (
              <span className="text-xs text-emerald-300 font-medium">
                {lang === 'bn' ? `প্রকাশিত: ${bajusRateDate}` : `Published: ${bajusRateDate}`}
              </span>
            )}
            {lastAutoSyncAt && (
              <span className="text-[11px] text-[#94A3B8]">
                • {t.common.lastUpdated}: {formatDateTime(lastAutoSyncAt, lang)}
              </span>
            )}
          </div>
          <p className="text-xs text-[#CBD5E1]">{t.prices.manualSourceNote}</p>
        </div>

        <button
          type="button"
          disabled={fetchingPrices || !isOnline}
          onClick={handleFetch}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#B38B22] hover:brightness-110 disabled:opacity-50 text-[#0A0A0C] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 shrink-0 transition cursor-pointer"
        >
          {!isOnline ? (
            <WifiOff className="w-4 h-4" />
          ) : (
            <RefreshCw className={`w-4 h-4 ${fetchingPrices ? 'animate-spin' : ''}`} />
          )}
          <span>{fetchingPrices ? t.prices.fetchingOnline : t.prices.fetchOnlineBtn}</span>
        </button>
      </div>

      {!feedback && priceFetchError && isOnline && (
        <div className="rounded-xl px-4 py-2.5 text-xs font-semibold flex items-center gap-2 border bg-amber-500/10 border-amber-500/30 text-amber-300">
          <span>{t.prices.onlineError}</span>
        </div>
      )}

      {feedback && (
        <div
          className={`rounded-xl px-4 py-2.5 text-xs font-semibold flex items-center gap-2 border animate-fade-in-up ${
            feedback.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-red-500/10 border-red-500/30 text-red-300'
          }`}
        >
          {feedback.type === 'success' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
          <span>{feedback.text}</span>
        </div>
      )}
    </div>
  );
};
