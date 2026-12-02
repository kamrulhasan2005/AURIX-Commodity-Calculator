# AURIX Commodity Calculator

An offline-first, mobile-friendly Progressive Web App (PWA) for commodity & jewellery shops in Bangladesh — built with **React, TypeScript, Vite, Tailwind CSS, and IndexedDB** with zero external database, backend, or login setup required.

---

## Important Limitations (স্পষ্ট সীমাবদ্ধতা)

1. **No Automatic Cloud Sync:** Because this app runs 100% locally in your browser without a backend server or external database, data is stored on each device separately using **IndexedDB** (plus small UI preferences in LocalStorage). Automatic phone-to-laptop synchronization is **not** available. To move data between devices, use **Backup & Restore** to export a `.json` file and import it on the other device.
2. **Manual Market Prices:** No fabricated or guessed market prices are included. Enter real market rates (such as latest BAJUS rates) manually in **Gold Price** and **Silver Price** sections.
3. **Notebook / Buy-Sell Ledger Disabled:** Buy/Sell transaction recording, customer records, receipt uploads, and automatic transaction-based profit/loss calculation are intentionally disabled in this version. Stock quantities are updated manually, and Financial Overview shows estimated stock valuation plus manually entered expenses and notes (no fake profit/loss).

---

## Project Folder Structure

```text
Fahad Jewellery/
├── public/
│   └── icons/
│       ├── logo.svg
│       ├── icon-192.png
│       └── icon-512.png
├── src/
│   ├── components/
│   │   ├── BrandLogo.tsx
│   │   ├── CalculatorHelpers.tsx
│   │   ├── ConfirmModal.tsx
│   │   ├── LayoutShell.tsx
│   │   └── MetalCalculatorView.tsx
│   ├── context/
│   │   └── AppContext.tsx
│   ├── db/
│   │   ├── backup.ts
│   │   ├── backup.test.ts
│   │   ├── defaults.ts
│   │   └── indexedDb.ts
│   ├── i18n/
│   │   └── translations.ts
│   ├── pages/
│   │   ├── BackupPage.tsx
│   │   ├── DashboardPage.tsx
│   │   ├── FinancialPage.tsx
│   │   ├── GoldPricePage.tsx
│   │   ├── HistoryPage.tsx
│   │   ├── SettingsPage.tsx
│   │   ├── SilverPricePage.tsx
│   │   ├── StockPage.tsx
│   │   └── WeightConverterPage.tsx
│   ├── types/
│   │   └── jewellery.ts
│   ├── utils/
│   │   ├── weight.ts
│   │   └── weight.test.ts
│   ├── App.tsx
│   ├── index.css
│   ├── main.tsx
│   └── vite-env.d.ts
├── index.html
├── package.json
├── tsconfig.json
├── tsconfig.app.json
├── tsconfig.node.json
├── vercel.json
└── vite.config.ts
```

---

## Commands

### Run Locally
```bash
npm install
npm run dev
```

### Run Automated Tests
```bash
npm test
```

### Production Build
```bash
npm run build
```

### Preview Production Build Locally
```bash
npm run preview
```

---

## Deploy to Vercel

1. Push the project folder to a GitHub repository (or upload via Vercel CLI).
2. Go to [vercel.com](https://vercel.com) → **Add New Project** → select your repository.
3. Keep default Vite settings:
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Click **Deploy**. No environment variables or database configuration are needed.

---

## Install as App (PWA)

- **Android (Chrome):** Open the deployed link in Google Chrome → tap the `⋮` menu → tap **Install app** / **Add to Home screen**.
- **Windows (Chrome / Edge):** Open the deployed link → click the **Install** icon in the right side of the address bar → click **Install**.
- Once installed and opened once while online, calculators, converter, saved prices, stock, and history continue working offline.
