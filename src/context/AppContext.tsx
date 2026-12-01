import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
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

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initialLang: Language =
    typeof localStorage !== 'undefined' && localStorage.getItem('fj_lang') === 'en' ? 'en' : 'bn';

  const [loading, setLoading] = useState(true);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [fetchingPrices, setFetchingPrices] = useState(false);
  const [bajusRateDate, setBajusRateDate] = useState<string | null>(null);
  const [priceFetchError, setPriceFetchError] = useState<string | null>(null);
  const [goldPrices, setGoldPrices] = useState<GoldPriceItem[]>(DEFAULT_GOLD_PRICES);
  const [silverPrices, setSilverPrices] = useState<SilverGradeItem[]>(DEFAULT_SILVER_PRICES);
  const [stock, setStock] = useState<StockEntry[]>(buildDefaultStockEntries());
  const [history, setHistory] = useState<CalculationHistoryRecord[]>([]);
  const [expenses, setExpenses] = useState<ManualExpense[]>([]);
  const [settings, setSettings] = useState<AppSettings>({
    ...DEFAULT_SETTINGS,
    language: initialLang,
  });

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const fetchLatestBajusPrices = useCallback(async (force = false) => {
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

      setGoldPrices((prev) => {
        const next = prev.map((g) => {
          const incoming = data.gold?.[g.id];
          if (!incoming) return g;
          const updated: GoldPriceItem = {
            ...g,
            pricePerGram: incoming.pricePerGram,
            pricePerBhori: incoming.pricePerBhori,
            updatedAt: timestamp,
          };
          void saveGoldPrice(updated);
          return updated;
        });
        return next;
      });

      setSilverPrices((prev) => {
        const next = prev.map((s) => {
          const incoming = data.silver?.[s.id];
          if (!incoming) return s;
          const updated: SilverGradeItem = {
            ...s,
            pricePerGram: incoming.pricePerGram,
            pricePerBhori: incoming.pricePerBhori,
            updatedAt: timestamp,
          };
          void saveSilverGrade(updated);
          return updated;
        });
        return next;
      });

      const hasUsdUpdate =
        data.usdToBdt && Number.isFinite(data.usdToBdt.rate) && data.usdToBdt.rate > 0;
      const hasGoldOz =
        data.spotOz?.goldUsd != null && Number.isFinite(data.spotOz.goldUsd) && data.spotOz.goldUsd > 0;
      const hasSilverOz =
        data.spotOz?.silverUsd != null &&
        Number.isFinite(data.spotOz.silverUsd) &&
        data.spotOz.silverUsd > 0;
      const hasCrudeOil =
        data.crudeOil?.priceUsdBarrel != null &&
        Number.isFinite(data.crudeOil.priceUsdBarrel) &&
        data.crudeOil.priceUsdBarrel > 0;

      if (hasUsdUpdate || hasGoldOz || hasSilverOz || hasCrudeOil) {
        setSettings((prev) => {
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
          void saveSettings(nextSettings);
          return nextSettings;
        });
      }

      setBajusRateDate(data.rateDate ?? null);
      return { ok: true, rateDate: data.rateDate ?? null };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to fetch BAJUS prices';
      setPriceFetchError(msg);
      return { ok: false, error: msg };
    } finally {
      setFetchingPrices(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    loadAllAppData()
      .then((bundle) => {
        if (!active) return;
        setGoldPrices(bundle.goldPrices);
        setSilverPrices(bundle.silverPrices);
        setStock(bundle.stock);
        setHistory(bundle.history);
        setExpenses(bundle.expenses);
        setSettings(bundle.settings);
        setStorageError(null);

        const isOnlineNow = typeof navigator === 'undefined' || navigator.onLine;
        if (isOnlineNow) {
          void fetchLatestBajusPrices();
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

  const updateSettings = useCallback(
    async (partial: Partial<AppSettings>) => {
      const next: AppSettings = { ...settings, ...partial };
      setSettings(next);
      try {
        await saveSettings(next);
      } catch (err) {
        setStorageError(err instanceof Error ? err.message : 'Failed to save settings');
      }
    },
    [settings]
  );

  const setLanguage = useCallback(
    async (language: Language) => {
      await updateSettings({ language });
    },
    [updateSettings]
  );

  const updateGoldPrice = useCallback(async (item: GoldPriceItem) => {
    setGoldPrices((prev) => prev.map((g) => (g.id === item.id ? item : g)));
    await saveGoldPrice(item);
  }, []);

  const upsertSilverGrade = useCallback(async (item: SilverGradeItem) => {
    setSilverPrices((prev) => {
      const exists = prev.some((s) => s.id === item.id);
      return exists ? prev.map((s) => (s.id === item.id ? item : s)) : [...prev, item];
    });
    setStock((prev) => {
      if (prev.some((st) => st.gradeId === item.id)) return prev;
      return [...prev, { gradeId: item.id, metal: 'silver', weightGrams: 0, updatedAt: null }];
    });
    await saveSilverGrade(item);
  }, []);

  const removeSilverGrade = useCallback(async (gradeId: string) => {
    setSilverPrices((prev) => prev.filter((s) => s.id !== gradeId));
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
    setGoldPrices(reloaded.goldPrices);
    setSilverPrices(reloaded.silverPrices);
    setStock(reloaded.stock);
    setHistory(reloaded.history);
    setExpenses(reloaded.expenses);
    setSettings(reloaded.settings);
  }, []);

  const clearAllData = useCallback(async () => {
    const fresh = await resetAllLocalData();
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
