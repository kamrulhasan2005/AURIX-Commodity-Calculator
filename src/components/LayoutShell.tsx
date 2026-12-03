import React, { useEffect, useState } from 'react';
import {
  Bot,
  Calculator,
  Coins,
  DatabaseBackup,
  Droplets,
  HelpCircle,
  History,
  LayoutDashboard,
  Menu,
  Package,
  Receipt,
  Scale,
  Settings,
  Sparkles,
  TrendingUp,
  Wallet,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { NavSection } from '../types/jewellery';
import { BrandLogo } from './BrandLogo';

interface LayoutShellProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: NavSection; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', icon: LayoutDashboard },
  { id: 'gold-price', icon: Coins },
  { id: 'silver-price', icon: Sparkles },
  { id: 'crude-oil-price', icon: Droplets },
  { id: 'market-graph', icon: TrendingUp },
  { id: 'gold-calculator', icon: Calculator },
  { id: 'silver-calculator', icon: Calculator },
  { id: 'receipt', icon: Receipt },
  { id: 'ai-bot', icon: Bot },
  { id: 'weight-converter', icon: Scale },
  { id: 'history', icon: History },
  { id: 'stock', icon: Package },
  { id: 'financial', icon: Wallet },
  { id: 'backup', icon: DatabaseBackup },
  { id: 'settings', icon: Settings },
  { id: 'help', icon: HelpCircle },
];

const MOBILE_BOTTOM_ITEMS: NavSection[] = [
  'dashboard',
  'gold-calculator',
  'silver-calculator',
  'receipt',
  'stock',
];

export const LayoutShell: React.FC<LayoutShellProps> = ({
  activeSection,
  onNavigate,
  children,
}) => {
  const { t, lang, setLanguage, isOnline, settings } = useApp();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const isChampagne = settings.accentTheme === 'champagne-gold';

  const formattedDate = new Intl.DateTimeFormat(lang === 'bn' ? 'bn-BD' : 'en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(now);

  const formattedTime = new Intl.DateTimeFormat(lang === 'bn' ? 'bn-BD' : 'en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(now);

  const handleSelect = (id: NavSection) => {
    onNavigate(id);
    setDrawerOpen(false);
  };

  return (
    <div
      className={`min-h-dvh flex bg-[#0A0A0C] text-[#F5EFE6] ${
        isChampagne ? 'theme-champagne selection:bg-[#F3E5AB]/30' : ''
      }`}
    >
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-72 lg:flex-col lg:fixed lg:inset-y-0 border-r border-[#D4AF37]/20 bg-[#0D0D10]/95 backdrop-blur-md z-30 no-print">
        <div className="p-5 border-b border-[#D4AF37]/15 flex items-center gap-3">
          <BrandLogo size={44} />
          <div className="min-w-0">
            <h1 className="font-display text-base font-bold gold-gradient-text leading-tight">
              {t.appName}
            </h1>
            <p className="text-xs text-[#94A3B8] truncate mt-0.5">{t.appTagline}</p>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-0.5" aria-label="Main navigation">
          {NAV_ITEMS.map(({ id, icon: Icon }) => {
            const active = activeSection === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSelect(id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-sm font-medium transition cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-[#D4AF37] to-[#B38B22] text-[#0A0A0C] font-semibold shadow-md shadow-[#D4AF37]/20'
                    : 'text-[#CBD5E1] hover:bg-[#18181F] hover:text-[#F8E7A6]'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#0A0A0C]' : 'text-[#D4AF37]'}`} />
                <span className="truncate">{t.nav[id]}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#D4AF37]/15 space-y-2">
          <div
            className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium border ${
              isOnline
                ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300'
                : 'bg-amber-500/10 border-amber-500/25 text-amber-300'
            }`}
          >
            {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            <span>{isOnline ? t.onlineBadge : t.offlineBadge}</span>
          </div>
        </div>
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#0E0E12] border-r border-[#D4AF37]/25 flex flex-col h-full z-10 animate-fade-in-up">
            <div className="p-4 border-b border-[#D4AF37]/15 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <BrandLogo size={38} />
                <div className="min-w-0">
                  <p className="font-display text-base font-bold gold-gradient-text leading-tight">
                    {t.appName}
                  </p>
                  <p className="text-[11px] text-[#94A3B8] truncate">{t.appTagline}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="p-2 rounded-xl bg-[#18181F] text-[#CBD5E1] hover:text-white cursor-pointer"
                aria-label={t.common.close}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-1">
              {NAV_ITEMS.map(({ id, icon: Icon }) => {
                const active = activeSection === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleSelect(id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium transition cursor-pointer ${
                      active
                        ? 'bg-gradient-to-r from-[#D4AF37] to-[#B38B22] text-[#0A0A0C] font-semibold'
                        : 'text-[#CBD5E1] hover:bg-[#18181F]'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${active ? 'text-[#0A0A0C]' : 'text-[#D4AF37]'}`}
                    />
                    <span>{t.nav[id]}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-72 flex flex-col min-w-0 print-main">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 border-b border-[#D4AF37]/15 bg-[#0A0A0C]/90 backdrop-blur-md px-4 sm:px-6 py-3 no-print">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="lg:hidden p-2.5 rounded-xl border border-[#D4AF37]/25 bg-[#14141A] text-[#E5C158] hover:bg-[#1C1C24] cursor-pointer"
                aria-label="Open menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="lg:hidden flex items-center gap-2 min-w-0">
                <BrandLogo size={32} />
                <span className="font-display font-bold text-sm sm:text-base gold-gradient-text leading-tight line-clamp-2">
                  {t.appName}
                </span>
              </div>
              <div className="hidden lg:block">
                <h2 className="text-lg font-bold text-[#F5EFE6]">{t.nav[activeSection]}</h2>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              {/* Live Date & Time */}
              <div className="hidden sm:flex flex-col items-end text-right px-3 py-1 rounded-xl bg-[#131318] border border-[#D4AF37]/15">
                <span className="text-[11px] text-[#94A3B8] leading-tight">{formattedDate}</span>
                <span className="text-xs font-semibold text-[#E5C158] tabular-nums leading-tight">
                  {formattedTime}
                </span>
              </div>

              {/* Online/Offline Pill on Mobile */}
              <span
                className={`lg:hidden inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-medium border ${
                  isOnline
                    ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300'
                    : 'bg-amber-500/10 border-amber-500/25 text-amber-300'
                }`}
                title={isOnline ? t.onlineBadge : t.offlineBadge}
              >
                {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
              </span>

              {/* Language Switcher */}
              <div
                className="inline-flex rounded-xl bg-[#14141A] border border-[#D4AF37]/25 p-0.5"
                role="group"
                aria-label={t.languageLabel}
              >
                <button
                  type="button"
                  onClick={() => setLanguage('bn')}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    lang === 'bn'
                      ? 'bg-[#D4AF37] text-[#0A0A0C]'
                      : 'text-[#CBD5E1] hover:text-white'
                  }`}
                >
                  বাংলা
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('en')}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    lang === 'en'
                      ? 'bg-[#D4AF37] text-[#0A0A0C]'
                      : 'text-[#CBD5E1] hover:text-white'
                  }`}
                >
                  EN
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 px-4 sm:px-6 py-5 pb-24 lg:pb-8 max-w-7xl w-full mx-auto print-main">
          {children}
        </main>

        {/* Mobile Bottom Quick Navigation */}
        <nav
          className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[#D4AF37]/20 bg-[#0D0D11]/95 backdrop-blur-md px-1.5 py-1.5 no-print"
          aria-label="Quick navigation"
        >
          <div className="grid grid-cols-5 gap-1">
            {MOBILE_BOTTOM_ITEMS.map((id) => {
              const item = NAV_ITEMS.find((n) => n.id === id)!;
              const Icon = item.icon;
              const active = activeSection === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleSelect(id)}
                  className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-xl text-[10px] font-medium transition cursor-pointer ${
                    active ? 'bg-[#D4AF37]/20 text-[#F4D77B]' : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  <Icon className={`w-4 h-4 mb-0.5 ${active ? 'text-[#E5C158]' : ''}`} />
                  <span className="truncate max-w-full">{t.nav[id].split(' ')[0]}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
};
