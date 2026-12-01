import type {
  AppSettings,
  BackupDataBundle,
  BackupPayload,
  CalculationHistoryRecord,
  GoldPriceItem,
  ManualExpense,
  SilverGradeItem,
  StockEntry,
} from '../types/jewellery';
import {
  DEFAULT_GOLD_PRICES,
  DEFAULT_SETTINGS,
  DEFAULT_SILVER_PRICES,
  buildDefaultStockEntries,
} from './defaults';
import { createBackupPayload } from './backup';

const DB_NAME = 'fahad_jewellery_db';
const DB_VERSION = 1;

const STORES = {
  goldPrices: 'goldPrices',
  silverPrices: 'silverPrices',
  stock: 'stock',
  history: 'history',
  expenses: 'expenses',
  settings: 'settings',
  // Future extension placeholder: 'notebook' can be added in DB_VERSION = 2 if requested later.
} as const;

const SETTINGS_KEY = 'app_settings';

function requestToPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB request failed'));
  });
}

function transactionDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'));
    tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'));
  });
}

let dbPromise: Promise<IDBDatabase> | null = null;

export function openDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('IndexedDB is not supported in this browser.'));
  }

  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains(STORES.goldPrices)) {
        db.createObjectStore(STORES.goldPrices, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.silverPrices)) {
        db.createObjectStore(STORES.silverPrices, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.stock)) {
        db.createObjectStore(STORES.stock, { keyPath: 'gradeId' });
      }
      if (!db.objectStoreNames.contains(STORES.history)) {
        const historyStore = db.createObjectStore(STORES.history, { keyPath: 'id' });
        historyStore.createIndex('createdAt', 'createdAt', { unique: false });
        historyStore.createIndex('metal', 'metal', { unique: false });
        historyStore.createIndex('fingerprint', 'fingerprint', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORES.expenses)) {
        db.createObjectStore(STORES.expenses, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.settings)) {
        db.createObjectStore(STORES.settings, { keyPath: 'key' });
      }
    };

    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      resolve(db);
    };

    request.onerror = () => {
      dbPromise = null;
      reject(request.error ?? new Error('Failed to open IndexedDB database.'));
    };
  });

  return dbPromise;
}

async function seedIfNeeded(db: IDBDatabase): Promise<void> {
  const tx = db.transaction(
    [STORES.goldPrices, STORES.silverPrices, STORES.stock, STORES.settings],
    'readwrite'
  );

  const goldStore = tx.objectStore(STORES.goldPrices);
  const silverStore = tx.objectStore(STORES.silverPrices);
  const stockStore = tx.objectStore(STORES.stock);
  const settingsStore = tx.objectStore(STORES.settings);

  const [goldCount, silverCount, stockCount, existingSettings] = await Promise.all([
    requestToPromise(goldStore.count()),
    requestToPromise(silverStore.count()),
    requestToPromise(stockStore.count()),
    requestToPromise(settingsStore.get(SETTINGS_KEY)),
  ]);

  if (goldCount === 0) {
    for (const item of DEFAULT_GOLD_PRICES) {
      goldStore.put(item);
    }
  }
  if (silverCount === 0) {
    for (const item of DEFAULT_SILVER_PRICES) {
      silverStore.put(item);
    }
  } else {
    // Ensure all standard BAJUS silver grades exist (e.g. 18K Silver)
    for (const def of DEFAULT_SILVER_PRICES) {
      const existing = await requestToPromise(silverStore.get(def.id));
      if (!existing) {
        silverStore.put(def);
        const existingStock = await requestToPromise(stockStore.get(def.id));
        if (!existingStock) {
          stockStore.put({ gradeId: def.id, metal: 'silver', weightGrams: 0, updatedAt: null });
        }
      }
    }
  }
  if (stockCount === 0) {
    for (const item of buildDefaultStockEntries()) {
      stockStore.put(item);
    }
  }
  if (!existingSettings) {
    const savedLang = typeof localStorage !== 'undefined' ? localStorage.getItem('fj_lang') : null;
    const initialSettings: AppSettings = {
      ...DEFAULT_SETTINGS,
      language: savedLang === 'en' ? 'en' : 'bn',
    };
    settingsStore.put({ key: SETTINGS_KEY, value: initialSettings });
  }

  await transactionDone(tx);
}

export async function loadAllAppData(): Promise<BackupDataBundle> {
  const db = await openDatabase();
  await seedIfNeeded(db);

  const tx = db.transaction(
    [STORES.goldPrices, STORES.silverPrices, STORES.stock, STORES.history, STORES.expenses, STORES.settings],
    'readonly'
  );

  const [goldRaw, silverRaw, stockRaw, historyRaw, expensesRaw, settingsRow] = await Promise.all([
    requestToPromise(tx.objectStore(STORES.goldPrices).getAll()) as Promise<GoldPriceItem[]>,
    requestToPromise(tx.objectStore(STORES.silverPrices).getAll()) as Promise<SilverGradeItem[]>,
    requestToPromise(tx.objectStore(STORES.stock).getAll()) as Promise<StockEntry[]>,
    requestToPromise(tx.objectStore(STORES.history).getAll()) as Promise<CalculationHistoryRecord[]>,
    requestToPromise(tx.objectStore(STORES.expenses).getAll()) as Promise<ManualExpense[]>,
    requestToPromise(tx.objectStore(STORES.settings).get(SETTINGS_KEY)) as Promise<
      { key: string; value: AppSettings } | undefined
    >,
  ]);

  await transactionDone(tx);

  // Preserve consistent grade ordering for gold
  const orderMap = new Map(DEFAULT_GOLD_PRICES.map((g, idx) => [g.id, idx]));
  const goldPrices = [...goldRaw].sort(
    (a, b) => (orderMap.get(a.id) ?? 99) - (orderMap.get(b.id) ?? 99)
  );
  const history = [...historyRaw].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  const expenses = [...expensesRaw].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  return {
    goldPrices,
    silverPrices: silverRaw,
    stock: stockRaw,
    history,
    expenses,
    settings: { ...DEFAULT_SETTINGS, ...(settingsRow?.value ?? {}) },
  };
}

export async function saveGoldPrice(item: GoldPriceItem): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(STORES.goldPrices, 'readwrite');
  tx.objectStore(STORES.goldPrices).put(item);
  await transactionDone(tx);
}

export async function saveSilverGrade(item: SilverGradeItem): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction([STORES.silverPrices, STORES.stock], 'readwrite');
  tx.objectStore(STORES.silverPrices).put(item);
  const stockStore = tx.objectStore(STORES.stock);
  const existingStock = await requestToPromise(stockStore.get(item.id));
  if (!existingStock) {
    stockStore.put({
      gradeId: item.id,
      metal: 'silver',
      weightGrams: 0,
      updatedAt: null,
    } satisfies StockEntry);
  }
  await transactionDone(tx);
}

export async function deleteSilverGrade(gradeId: string): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction([STORES.silverPrices, STORES.stock], 'readwrite');
  tx.objectStore(STORES.silverPrices).delete(gradeId);
  tx.objectStore(STORES.stock).delete(gradeId);
  await transactionDone(tx);
}

export async function saveStockEntry(entry: StockEntry): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(STORES.stock, 'readwrite');
  tx.objectStore(STORES.stock).put(entry);
  await transactionDone(tx);
}

export async function addCalculationHistory(
  record: CalculationHistoryRecord
): Promise<{ added: boolean; duplicate: boolean }> {
  const db = await openDatabase();
  const tx = db.transaction(STORES.history, 'readwrite');
  const store = tx.objectStore(STORES.history);
  const all = (await requestToPromise(store.getAll())) as CalculationHistoryRecord[];

  // Prevent duplicate records with identical fingerprint within 60 seconds or latest identical entry
  const latest = all.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  )[0];
  if (latest && latest.fingerprint === record.fingerprint) {
    await transactionDone(tx);
    return { added: false, duplicate: true };
  }

  store.put(record);
  await transactionDone(tx);
  return { added: true, duplicate: false };
}

export async function deleteCalculationHistory(id: string): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(STORES.history, 'readwrite');
  tx.objectStore(STORES.history).delete(id);
  await transactionDone(tx);
}

export async function clearAllCalculationHistory(): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(STORES.history, 'readwrite');
  tx.objectStore(STORES.history).clear();
  await transactionDone(tx);
}

export async function saveManualExpense(expense: ManualExpense): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(STORES.expenses, 'readwrite');
  tx.objectStore(STORES.expenses).put(expense);
  await transactionDone(tx);
}

export async function deleteManualExpense(id: string): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(STORES.expenses, 'readwrite');
  tx.objectStore(STORES.expenses).delete(id);
  await transactionDone(tx);
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(STORES.settings, 'readwrite');
  tx.objectStore(STORES.settings).put({ key: SETTINGS_KEY, value: settings });
  await transactionDone(tx);
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem('fj_lang', settings.language);
    localStorage.setItem('fj_theme', settings.accentTheme);
  }
}

export async function exportFullBackup(): Promise<BackupPayload> {
  const bundle = await loadAllAppData();
  return createBackupPayload(bundle);
}

export async function restoreFullBackup(payload: BackupPayload): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(
    [STORES.goldPrices, STORES.silverPrices, STORES.stock, STORES.history, STORES.expenses, STORES.settings],
    'readwrite'
  );

  const goldStore = tx.objectStore(STORES.goldPrices);
  const silverStore = tx.objectStore(STORES.silverPrices);
  const stockStore = tx.objectStore(STORES.stock);
  const historyStore = tx.objectStore(STORES.history);
  const expensesStore = tx.objectStore(STORES.expenses);
  const settingsStore = tx.objectStore(STORES.settings);

  goldStore.clear();
  silverStore.clear();
  stockStore.clear();
  historyStore.clear();
  expensesStore.clear();

  for (const item of payload.data.goldPrices) goldStore.put(item);
  for (const item of payload.data.silverPrices) silverStore.put(item);
  for (const item of payload.data.stock) stockStore.put(item);
  for (const item of payload.data.history) historyStore.put(item);
  for (const item of payload.data.expenses) expensesStore.put(item);
  settingsStore.put({ key: SETTINGS_KEY, value: payload.data.settings });

  await transactionDone(tx);

  if (typeof localStorage !== 'undefined') {
    localStorage.setItem('fj_lang', payload.data.settings.language);
    localStorage.setItem('fj_theme', payload.data.settings.accentTheme);
  }
}

export async function resetAllLocalData(): Promise<BackupDataBundle> {
  const db = await openDatabase();
  const tx = db.transaction(
    [STORES.goldPrices, STORES.silverPrices, STORES.stock, STORES.history, STORES.expenses, STORES.settings],
    'readwrite'
  );

  tx.objectStore(STORES.goldPrices).clear();
  tx.objectStore(STORES.silverPrices).clear();
  tx.objectStore(STORES.stock).clear();
  tx.objectStore(STORES.history).clear();
  tx.objectStore(STORES.expenses).clear();
  tx.objectStore(STORES.settings).clear();

  await transactionDone(tx);
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem('fj_lang');
    localStorage.removeItem('fj_theme');
  }
  return loadAllAppData();
}
