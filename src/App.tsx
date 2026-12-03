import { useState } from 'react';
import { FloatingAiBot } from './components/AiBotPanel';
import { LayoutShell } from './components/LayoutShell';
import { MetalCalculatorView } from './components/MetalCalculatorView';
import { AppProvider, useApp } from './context/AppContext';
import { AiBotPage } from './pages/AiBotPage';
import { BackupPage } from './pages/BackupPage';
import { CrudeOilPricePage } from './pages/CrudeOilPricePage';
import { DashboardPage } from './pages/DashboardPage';
import { FinancialPage } from './pages/FinancialPage';
import { GoldPricePage } from './pages/GoldPricePage';
import { HelpPage } from './pages/HelpPage';
import { HistoryPage } from './pages/HistoryPage';
import { MarketGraphPage } from './pages/MarketGraphPage';
import { ReceiptPage } from './pages/ReceiptPage';
import { SettingsPage } from './pages/SettingsPage';
import { SilverPricePage } from './pages/SilverPricePage';
import { StockPage } from './pages/StockPage';
import { WeightConverterPage } from './pages/WeightConverterPage';
import type { NavSection, ReceiptDraftPayload, ReceiptLineItem } from './types/jewellery';
import type { ChartAsset } from './utils/bajus.mjs';

function AppRouter() {
  const { loading, storageError, t } = useApp();
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [chartAsset, setChartAsset] = useState<ChartAsset>('gold');
  const [receiptDraft, setReceiptDraft] = useState<ReceiptDraftPayload | null>(null);

  const handleNavigate = (section: NavSection, nextChartAsset?: ChartAsset) => {
    if (nextChartAsset) {
      setChartAsset(nextChartAsset);
    }
    setActiveSection(section);
  };

  const handleCreateReceiptFromCalc = (item: ReceiptLineItem) => {
    setReceiptDraft({ item });
    setActiveSection('receipt');
  };

  const handleCreateReceiptFromAi = (draft: ReceiptDraftPayload) => {
    setReceiptDraft(draft);
    setActiveSection('receipt');
  };

  if (loading) {
    return (
      <div className="min-h-dvh bg-[#0A0A0C] text-[#E5C158] flex items-center justify-center p-6">
        <div className="gold-card rounded-2xl px-8 py-6 text-center">
          <p className="font-semibold text-base">{t.common.loading}</p>
        </div>
      </div>
    );
  }

  const renderSection = () => {
    switch (activeSection) {
      case 'dashboard':
        return <DashboardPage onNavigate={handleNavigate} />;
      case 'gold-price':
        return <GoldPricePage />;
      case 'silver-price':
        return <SilverPricePage />;
      case 'crude-oil-price':
        return <CrudeOilPricePage onNavigate={handleNavigate} />;
      case 'market-graph':
        return <MarketGraphPage initialAsset={chartAsset} />;
      case 'gold-calculator':
        return (
          <MetalCalculatorView
            key="gold-calc"
            metal="gold"
            onNavigate={handleNavigate}
            onCreateReceipt={handleCreateReceiptFromCalc}
          />
        );
      case 'silver-calculator':
        return (
          <MetalCalculatorView
            key="silver-calc"
            metal="silver"
            onNavigate={handleNavigate}
            onCreateReceipt={handleCreateReceiptFromCalc}
          />
        );
      case 'receipt':
        return (
          <ReceiptPage
            incomingDraft={receiptDraft}
            onConsumeIncomingDraft={() => setReceiptDraft(null)}
          />
        );
      case 'ai-bot':
        return (
          <AiBotPage
            onNavigate={handleNavigate}
            onCreateReceipt={handleCreateReceiptFromAi}
          />
        );
      case 'weight-converter':
        return <WeightConverterPage />;
      case 'history':
        return <HistoryPage />;
      case 'stock':
        return <StockPage />;
      case 'financial':
        return <FinancialPage />;
      case 'backup':
        return <BackupPage />;
      case 'settings':
        return <SettingsPage onNavigate={handleNavigate} />;
      case 'help':
        return <HelpPage onNavigate={handleNavigate} />;
      default:
        return <DashboardPage onNavigate={handleNavigate} />;
    }
  };

  return (
    <LayoutShell activeSection={activeSection} onNavigate={setActiveSection}>
      {storageError && (
        <div className="mb-4 rounded-2xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-300">
          {t.common.errorTitle}: {storageError}
        </div>
      )}
      {renderSection()}
      <FloatingAiBot
        activeSection={activeSection}
        onNavigate={handleNavigate}
        onCreateReceipt={handleCreateReceiptFromAi}
      />
    </LayoutShell>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppRouter />
    </AppProvider>
  );
}
