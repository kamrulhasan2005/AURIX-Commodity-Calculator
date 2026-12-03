import React from 'react';
import { Bot } from 'lucide-react';
import { AiBotPanel } from '../components/AiBotPanel';
import { useApp } from '../context/AppContext';
import type { NavSection, ReceiptDraftPayload } from '../types/jewellery';

interface AiBotPageProps {
  onNavigate: (section: NavSection) => void;
  onCreateReceipt: (draft: ReceiptDraftPayload) => void;
}

export const AiBotPage: React.FC<AiBotPageProps> = ({ onNavigate, onCreateReceipt }) => {
  const { lang } = useApp();

  return (
    <div className="space-y-4 animate-fade-in-up">
      <div className="flex items-center gap-3">
        <div className="p-3 rounded-2xl bg-[#D4AF37]/15 text-[#E5C158]">
          <Bot className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-2xl font-bold gold-gradient-text font-display">
            {lang === 'bn' ? 'AURIX AI বট (সহকারী)' : 'AURIX AI Bot'}
          </h2>
          <p className="text-sm text-[#94A3B8]">
            {lang === 'bn'
              ? 'সোনার/রুপার দাম, ওজন হিসাব, স্টক তথ্য ও দ্রুত স্লিপ তৈরির স্মার্ট সহকারী'
              : 'Smart assistant for live metal prices, weight calculations, stock & quick receipts'}
          </p>
        </div>
      </div>

      <AiBotPanel onNavigate={onNavigate} onCreateReceipt={onCreateReceipt} />
    </div>
  );
};
