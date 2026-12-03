import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type {
  AppSettings,
  BackupPayload,
  CalculationHistoryRecord,
  GoldPriceItem,
  Language,
  ManualExpense,
  SilverGradeItem,
  StockEntry,
} from '../types/jewellery';
import {
  DEFAULT_GOLD_PRICES,
  DEFAULT_SETTINGS,
  DEFAULT_SILVER_PRICES,
  buildDefaultStockEntries,
} from '../db/defaults';
import {
  addCalculationHistory,
  clearAllCalculationHistory,
  deleteCalculationHistory,
  deleteManualExpense,
  deleteSilverGrade,
  exportFullBackup,
  loadAllAppData,
  resetAllLocalData,
  restoreFullBackup,
  saveGoldPrice,
  saveManualExpense,
  saveSettings,
  saveSilverGrade,
  saveStockEntry,
} from '../db/indexedDb';
import { TRANSLATIONS, type TranslationStrings } from '../i18n/translations';

interface AppContextValue {
  loading: boolean;
  storageError: string | null;
  isOnline: boolean;
  fetchingPrices: boolean;
  bajusRateDate: string | null;
  priceFetchError: string | null;
  goldPrices: GoldPriceItem[];
  silverPrices: SilverGradeItem[];
  stock: StockEntry[];
  history: CalculationHistoryRecord[];
  expenses: ManualExpense[];
  settings: AppSettings;
  lang: Language;
  t: TranslationStrings;
  setLanguage: (lang: Language) => Promise<void>;
  updateSettings: (partial: Partial<AppSettings>) => Promise<void>;
  fetchLatestBajusPrices: (
    force?: boolean
  ) => Promise<{ ok: boolean; rateDate?: string | null; error?: string }>;
  updateGoldPrice: (item: GoldPriceItem) => Promise<void>;
  upsertSilverGrade: (item: SilverGradeItem) => Promise<void>;
  removeSilverGrade: (gradeId: string) => Promise<void>;
  updateStockEntry: (entry: StockEntry) => Promise<void>;
  recordCalculation: (
    record: Omit<CalculationHistoryRecord, 'id' | 'createdAt'>
  ) => Promise<{ added: boolean; duplicate: boolean }>;
  removeCalculation: (id: string) => Promise<void>;
  clearCalculations: () => Promise<void>;
  upsertExpense: (expense: ManualExpense) => Promise<void>;
  removeExpense: (id: string) => Promise<void>;
  createBackup: () => Promise<BackupPayload>;
  applyBackupRestore: (payload: BackupPayload) => Promise<void>;
  clearAllData: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

const AUTO_REFRESH_MIN_GAP_MS = 60_000;
const AUTO_REFRESH_INTERVAL_MS = 300_000;

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initialLang: Language =
    typeof localStorage !== 'undefined' && localStorage.getItem('fj_lang') === 'en' ? 'en' : 'bn';
  const initialRateDate =
    typeof localStorage !== 'undefined' ? localStorage.getItem('fj_bajus_rate_date') : null;
  const initialSettings: AppSettings = {
    ...DEFAULT_SETTINGS,
    language: initialLang,
  };

  const [loading, setLoading] = useState(true);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [fetchingPrices, setFetchingPrices] = useState(false);
  const [bajusRateDate, setBajusRateDate] = useState<string | null>(initialRateDate);
  const [priceFetchError, setPriceFetchError] = useState<string | null>(null);
  const [goldPrices, setGoldPrices] = useState<GoldPriceItem[]>(DEFAULT_GOLD_PRICES);
  const [silverPrices, setSilverPrices] = useState<SilverGradeItem[]>(DEFAULT_SILVER_PRICES);
  const [stock, setStock] = useState<StockEntry[]>(buildDefaultStockEntries());
  const [history, setHistory] = useState<CalculationHistoryRecord[]>([]);
  const [expenses, setExpenses] = useState<ManualExpense[]>([]);
  const [settings, setSettings] = useState<AppSettings>(initialSettings);

  const dataReadyRef = useRef(false);
  const goldPricesRef = useRef<GoldPriceItem[]>(DEFAULT_GOLD_PRICES);
  const silverPricesRef = useRef<SilverGradeItem[]>(DEFAULT_SILVER_PRICES);
  const settingsRef = useRef<AppSettings>(initialSettings);
  const fetchInFlightRef = useRef<Promise<{
    ok: boolean;
    rateDate?: string | null;
    error?: string;
  }> | null>(null);
  const lastFetchAtRef = useRef(0);

  const fetchLatestBajusPrices = useCallback((force = false) => {
    if (fetchInFlightRef.current) {
      return fetchInFlightRef.current;
    }

    const task = (async () => {
      setFetchingPrices(true);
      setPriceFetchError(null);
      try {
        const endpoint = force ? '/api/bajus-price?force=1' : '/api/bajus-price';
        const response = await fetch(endpoint, { cache: 'no-store' });
        const contentType = response.headers.get('content-type') ?? '';
        if (!response.ok || !contentType.includes('application/json')) {
          throw new Error(`HTTP ${response.status}`);
        }
        const data = (await response.json()) as {
          rateDate?: string | null;
          fetchedAt?: string;
          gold?: Record<string, { pricePerGram: number; pricePerBhori: number }>;
          silver?: Record<string, { pricePerGram: number; pricePerBhori: number }>;
          usdToBdt?: { rate: number; updatedAt: string; source: string } | null;
          spotOz?: { goldUsd: number | null; silverUsd: number | null; updatedAt: string } | null;
          crudeOil?: { priceUsdBarrel: number | null; updatedAt: string } | null;
        };

        const timestamp = data.fetchedAt ?? new Date().toISOString();
        const saveTasks: Promise<void>[] = [];

        const nextGold = goldPricesRef.current.map((g) => {
          const incoming = data.gold?.[g.id];
          if (!incoming) return g;
          const updated: GoldPriceItem = {
            ...g,
            pricePerGram: incoming.pricePerGram,
            pricePerBhori: incoming.pricePerBhori,
            updatedAt: timestamp,
          };
          saveTasks.push(saveGoldPrice(updated));
          return updated;
        });
        goldPricesRef.current = nextGold;
        setGoldPrices(nextGold);

        const nextSilver = silverPricesRef.current.map((s) => {
          const incoming = data.silver?.[s.id];
          if (!incoming) return s;
          const updated: SilverGradeItem = {
            ...s,
            pricePerGram: incoming.pricePerGram,
            pricePerBhori: incoming.pricePerBhori,
            updatedAt: timestamp,
          };
          saveTasks.push(saveSilverGrade(updated));
          return updated;
        });
        silverPricesRef.current = nextSilver;
        setSilverPrices(nextSilver);

        const hasUsdUpdate =
          data.usdToBdt && Number.isFinite(data.usdToBdt.rate) && data.usdToBdt.rate > 0;
        const hasGoldOz =
          data.spotOz?.goldUsd != null &&
          Number.isFinite(data.spotOz.goldUsd) &&
          data.spotOz.goldUsd > 0;
        const hasSilverOz =
          data.spotOz?.silverUsd != null &&
          Number.isFinite(data.spotOz.silverUsd) &&
          data.spotOz.silverUsd > 0;
        const hasCrudeOil =
          data.crudeOil?.priceUsdBarrel != null &&
          Number.isFinite(data.crudeOil.priceUsdBarrel) &&
          data.crudeOil.priceUsdBarrel > 0;

        if (hasUsdUpdate || hasGoldOz || hasSilverOz || hasCrudeOil) {
          const prev = settingsRef.current;
          const nextSettings: AppSettings = {
            ...prev,
            usdToBdtRate: hasUsdUpdate ? data.usdToBdt!.rate : prev.usdToBdtRate,
            usdRateUpdatedAt: hasUsdUpdate
              ? (data.usdToBdt!.updatedAt ?? timestamp)
              : prev.usdRateUpdatedAt,
            goldOzUsd: hasGoldOz ? data.spotOz!.goldUsd! : prev.goldOzUsd,
            silverOzUsd: hasSilverOz ? data.spotOz!.silverUsd! : prev.silverOzUsd,
            ozUpdatedAt:
              hasGoldOz || hasSilverOz ? (data.spotOz?.updatedAt ?? timestamp) : prev.ozUpdatedAt,
            crudeOilBarrelUsd: hasCrudeOil
              ? data.crudeOil!.priceUsdBarrel!
              : prev.crudeOilBarrelUsd,
            crudeOilUpdatedAt: hasCrudeOil
              ? (data.crudeOil?.updatedAt ?? timestamp)
              : prev.crudeOilUpdatedAt,
          };
          settingsRef.current = nextSettings;
          setSettings(nextSettings);
          saveTasks.push(saveSettings(nextSettings));
        }

        await Promise.all(saveTasks);

        if (data.rateDate) {
          setBajusRateDate(data.rateDate);
          if (typeof localStorage !== 'undefined') {
            localStorage.setItem('fj_bajus_rate_date', data.rateDate);
          }
        }
        lastFetchAtRef.current = Date.now();
        return { ok: true, rateDate: data.rateDate ?? null };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to fetch BAJUS prices';
        setPriceFetchError(msg);
        return { ok: false, error: msg };
      } finally {
        fetchInFlightRef.current = null;
        setFetchingPrices(false);
      }
    })();

    fetchInFlightRef.current = task;
    return task;
  }, []);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      if (dataReadyRef.current) {
        void fetchLatestBajusPrices(true);
      }
    };
    const handleOffline = () => setIsOnline(false);

    const handleResumeRefresh = () => {
      if (!dataReadyRef.current) return;
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;
      if (Date.now() - lastFetchAtRef.current >= AUTO_REFRESH_MIN_GAP_MS) {
        void fetchLatestBajusPrices(true);
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('focus', handleResumeRefresh);
    document.addEventListener('visibilitychange', handleResumeRefresh);

    const intervalId = window.setInterval(() => {
      if (!dataReadyRef.current) return;
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;
      void fetchLatestBajusPrices(true);
    }, AUTO_REFRESH_INTERVAL_MS);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('focus', handleResumeRefresh);
      document.removeEventListener('visibilitychange', handleResumeRefresh);
      window.clearInterval(intervalId);
    };
  }, [fetchLatestBajusPrices]);

  useEffect(() => {
    let active = true;
    loadAllAppData()
      .then((bundle) => {
        if (!active) return;
        goldPricesRef.current = bundle.goldPrices;
        silverPricesRef.current = bundle.silverPrices;
        settingsRef.current = bundle.settings;
        dataReadyRef.current = true;

        setGoldPrices(bundle.goldPrices);
        setSilverPrices(bundle.silverPrices);
        setStock(bundle.stock);
        setHistory(bundle.history);
        setExpenses(bundle.expenses);
        setSettings(bundle.settings);
        setStorageError(null);

        const isOnlineNow = typeof navigator === 'undefined' || navigator.onLine;
        if (isOnlineNow) {
          void fetchLatestBajusPrices(true);
        }
      })
      .catch((err: unknown) => {
        if (!active) return;
        const msg = err instanceof Error ? err.message : 'IndexedDB initialization failed';
        setStorageError(msg);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [fetchLatestBajusPrices]);

  const updateSettings = useCallback(async (partial: Partial<AppSettings>) => {
    const next: AppSettings = { ...settingsRef.current, ...partial };
    settingsRef.current = next;
    setSettings(next);
    try {
      await saveSettings(next);
    } catch (err) {
      setStorageError(err instanceof Error ? err.message : 'Failed to save settings');
    }
  }, []);

  const setLanguage = useCallback(
    async (language: Language) => {
      await updateSettings({ language });
    },
    [updateSettings]
  );

  const updateGoldPrice = useCallback(async (item: GoldPriceItem) => {
    const next = goldPricesRef.current.map((g) => (g.id === item.id ? item : g));
    goldPricesRef.current = next;
    setGoldPrices(next);
    await saveGoldPrice(item);
  }, []);

  const upsertSilverGrade = useCallback(async (item: SilverGradeItem) => {
    const exists = silverPricesRef.current.some((s) => s.id === item.id);
    const next = exists
      ? silverPricesRef.current.map((s) => (s.id === item.id ? item : s))
      : [...silverPricesRef.current, item];
    silverPricesRef.current = next;
    setSilverPrices(next);
    setStock((prev) => {
      if (prev.some((st) => st.gradeId === item.id)) return prev;
      return [...prev, { gradeId: item.id, metal: 'silver', weightGrams: 0, updatedAt: null }];
    });
    await saveSilverGrade(item);
  }, []);

  const removeSilverGrade = useCallback(async (gradeId: string) => {
    const next = silverPricesRef.current.filter((s) => s.id !== gradeId);
    silverPricesRef.current = next;
    setSilverPrices(next);
    setStock((prev) => prev.filter((st) => st.gradeId !== gradeId));
    await deleteSilverGrade(gradeId);
  }, []);

  const updateStockEntry = useCallback(async (entry: StockEntry) => {
    setStock((prev) => {
      const exists = prev.some((st) => st.gradeId === entry.gradeId);
      return exists ? prev.map((st) => (st.gradeId === entry.gradeId ? entry : st)) : [...prev, entry];
    });
    await saveStockEntry(entry);
  }, []);

  const recordCalculation = useCallback(
    async (input: Omit<CalculationHistoryRecord, 'id' | 'createdAt'>) => {
      const record: CalculationHistoryRecord = {
        ...input,
        id: generateId('calc'),
        createdAt: new Date().toISOString(),
      };
      const result = await addCalculationHistory(record);
      if (result.added) {
        setHistory((prev) => [record, ...prev]);
      }
      return result;
    },
    []
  );

  const removeCalculation = useCallback(async (id: string) => {
    setHistory((prev) => prev.filter((h) => h.id !== id));
    await deleteCalculationHistory(id);
  }, []);

  const clearCalculations = useCallback(async () => {
    setHistory([]);
    await clearAllCalculationHistory();
  }, []);

  const upsertExpense = useCallback(async (expense: ManualExpense) => {
    setExpenses((prev) => {
      const exists = prev.some((e) => e.id === expense.id);
      const next = exists ? prev.map((e) => (e.id === expense.id ? expense : e)) : [expense, ...prev];
      return next.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    });
    await saveManualExpense(expense);
  }, []);

  const removeExpense = useCallback(async (id: string) => {
    setExpenses((prev) => prev.filter((e) => e.id !== id));
    await deleteManualExpense(id);
  }, []);

  const createBackup = useCallback(async () => {
    return exportFullBackup();
  }, []);

  const applyBackupRestore = useCallback(async (payload: BackupPayload) => {
    await restoreFullBackup(payload);
    const reloaded = await loadAllAppData();
    goldPricesRef.current = reloaded.goldPrices;
    silverPricesRef.current = reloaded.silverPrices;
    settingsRef.current = reloaded.settings;
    setGoldPrices(reloaded.goldPrices);
    setSilverPrices(reloaded.silverPrices);
    setStock(reloaded.stock);
    setHistory(reloaded.history);
    setExpenses(reloaded.expenses);
    setSettings(reloaded.settings);
  }, []);

  const clearAllData = useCallback(async () => {
    const fresh = await resetAllLocalData();
    goldPricesRef.current = fresh.goldPrices;
    silverPricesRef.current = fresh.silverPrices;
    settingsRef.current = fresh.settings;
    setBajusRateDate(null);
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem('fj_bajus_rate_date');
    }
    setGoldPrices(fresh.goldPrices);
    setSilverPrices(fresh.silverPrices);
    setStock(fresh.stock);
    setHistory(fresh.history);
    setExpenses(fresh.expenses);
    setSettings(fresh.settings);
  }, []);

  const lang = settings.language;
  const t = TRANSLATIONS[lang];

  return (
    <AppContext.Provider
      value={{
        loading,
        storageError,
        isOnline,
        fetchingPrices,
        bajusRateDate,
        priceFetchError,
        goldPrices,
        silverPrices,
        stock,
        history,
        expenses,
        settings,
        lang,
        t,
        setLanguage,
        updateSettings,
        fetchLatestBajusPrices,
        updateGoldPrice,
        upsertSilverGrade,
        removeSilverGrade,
        updateStockEntry,
        recordCalculation,
        removeCalculation,
        clearCalculations,
        upsertExpense,
        removeExpense,
        createBackup,
        applyBackupRestore,
        clearAllData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
