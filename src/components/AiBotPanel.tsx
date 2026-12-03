import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  Maximize2,
  Receipt,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { NavSection, ReceiptDraftPayload } from '../types/jewellery';
import {
  buildAiContextSnapshot,
  solveLocalAiQuery,
  type AiAction,
  type AiQueryContext,
} from '../utils/aiAssistant';

export interface ChatMessage {
  id: string;
  role: 'user' | 'bot';
  text: string;
  actions?: AiAction[];
  provider?: string | null;
}

const CHAT_STORAGE_KEY = 'aurix_ai_chat_v1';

interface AiBotPanelProps {
  compact?: boolean;
  onClose?: () => void;
  onExpand?: () => void;
  onNavigate: (section: NavSection) => void;
  onCreateReceipt: (draft: ReceiptDraftPayload) => void;
}

function loadMessages(): ChatMessage[] {
  if (typeof sessionStorage === 'undefined') return [];
  try {
    const raw = sessionStorage.getItem(CHAT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ChatMessage[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export const AiBotPanel: React.FC<AiBotPanelProps> = ({
  compact = false,
  onClose,
  onExpand,
  onNavigate,
  onCreateReceipt,
}) => {
  const {
    lang,
    isOnline,
    goldPrices,
    silverPrices,
    stock,
    history,
    expenses,
    settings,
    bajusRateDate,
    fetchLatestBajusPrices,
  } = useApp();

  const [messages, setMessages] = useState<ChatMessage[]>(loadMessages);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const aiCtx: AiQueryContext = useMemo(
    () => ({
      lang,
      goldPrices,
      silverPrices,
      stock,
      history,
      expenses,
      settings,
      bajusRateDate,
    }),
    [lang, goldPrices, silverPrices, stock, history, expenses, settings, bajusRateDate]
  );

  useEffect(() => {
    if (typeof sessionStorage === 'undefined') return;
    try {
      sessionStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(messages.slice(-30)));
    } catch {
      // Ignore quota errors
    }
  }, [messages]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, thinking]);

  const quickPrompts = useMemo(
    () =>
      lang === 'bn'
        ? [
            'আজকের সোনার দাম কত?',
            '২ ভরি ২২K সোনার দাম কত?',
            '১০০ ডলার = কত টাকা?',
            'আমার মোট স্টক কত?',
            'করিম, ০১৭১১০০০০০০, ১ ভরি ২২K সোনা, মজুরি ৩০০০ স্লিপ বানাও',
          ]
        : [
            "Today's gold price?",
            '2 bhori 22K gold price',
            '100 USD to BDT',
            'My total stock?',
            'Make slip: Karim, 01711000000, 1 bhori 22K gold, making 3000',
          ],
    [lang]
  );

  const sendQuery = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || thinking) return;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setInput('');

    const localResult = solveLocalAiQuery(trimmed, aiCtx);
    if (localResult.handledLocally || !isOnline) {
      setMessages((prev) => [
        ...prev,
        {
          id: `b_${Date.now()}`,
          role: 'bot',
          text: localResult.reply,
          actions: localResult.actions,
        },
      ]);
      return;
    }

    // Try optional serverless Cloud AI if configured on Vercel; gracefully fall back to local result
    setThinking(true);
    try {
      const res = await fetch('/api/ai-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: updatedMessages.slice(-8).map((m) => ({ role: m.role, text: m.text })),
          contextSnapshot: buildAiContextSnapshot(aiCtx),
          lang,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          configured?: boolean;
          reply?: string | null;
          provider?: string | null;
        };
        if (data.configured && data.reply) {
          setMessages((prev) => [
            ...prev,
            {
              id: `b_${Date.now()}`,
              role: 'bot',
              text: data.reply!,
              provider: data.provider ?? 'cloud',
              actions: localResult.actions,
            },
          ]);
          return;
        }
      }
    } catch {
      // Fall back silently to local smart assistant
    } finally {
      setThinking(false);
    }

    setMessages((prev) => [
      ...prev,
      {
        id: `b_${Date.now()}`,
        role: 'bot',
        text: localResult.reply,
        actions: localResult.actions,
      },
    ]);
  };

  const handleActionClick = async (action: AiAction) => {
    if (action.type === 'create-receipt') {
      onCreateReceipt(action.draft);
      onClose?.();
      return;
    }
    if (action.type === 'navigate') {
      onNavigate(action.section);
      onClose?.();
      return;
    }
    if (action.type === 'refresh-prices') {
      setThinking(true);
      const res = await fetchLatestBajusPrices(true);
      setThinking(false);
      setMessages((prev) => [
        ...prev,
        {
          id: `b_${Date.now()}`,
          role: 'bot',
          text: res.ok
            ? lang === 'bn'
              ? `সর্বশেষ দাম আপডেট হয়েছে${res.rateDate ? ` (BAJUS: ${res.rateDate})` : ''}।`
              : `Latest prices updated${res.rateDate ? ` (BAJUS: ${res.rateDate})` : ''}.`
            : lang === 'bn'
              ? 'অনলাইন থেকে দাম আনা যায়নি। ইন্টারনেট সংযোগ পরীক্ষা করুন।'
              : 'Could not fetch live prices. Please check your internet connection.',
        },
      ]);
    }
  };

  return (
    <div
      className={`flex flex-col bg-[#101015] border border-[#D4AF37]/30 overflow-hidden ${
        compact ? 'rounded-2xl shadow-2xl h-[70vh] max-h-[540px]' : 'rounded-2xl gold-card h-[calc(100dvh-230px)] min-h-[460px]'
      }`}
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-[#D4AF37]/20 bg-[#14141B] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-2 rounded-xl bg-gradient-to-br from-[#D4AF37]/25 to-[#8A6612]/25 text-[#F8E7A6] shrink-0">
            <Bot className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-[#F5EFE6] truncate">
              {lang === 'bn' ? 'AURIX AI সহকারী' : 'AURIX AI Assistant'}
            </h3>
            <p className="text-[10px] text-[#94A3B8] truncate">
              {lang === 'bn'
                ? 'দাম, ওজন হিসাব, স্টক ও দ্রুত রিসিট তৈরি'
                : 'Live rates, weight math, stock & instant slips'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => setMessages([])}
              title={lang === 'bn' ? 'চ্যাট মুছুন' : 'Clear chat'}
              className="p-1.5 rounded-lg text-[#94A3B8] hover:text-red-300 hover:bg-red-500/10 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
          {onExpand && (
            <button
              type="button"
              onClick={onExpand}
              title={lang === 'bn' ? 'বড় স্ক্রিনে দেখুন' : 'Expand'}
              className="p-1.5 rounded-lg text-[#CBD5E1] hover:text-[#F8E7A6] hover:bg-white/5 cursor-pointer"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              title={lang === 'bn' ? 'বন্ধ করুন' : 'Close'}
              className="p-1.5 rounded-lg text-[#CBD5E1] hover:text-white hover:bg-white/5 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 && (
          <div className="rounded-2xl bg-[#16161E] border border-[#D4AF37]/20 p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-[#F8E7A6]">
              <Sparkles className="w-4 h-4 text-[#D4AF37]" />
              <span>
                {lang === 'bn'
                  ? 'যেভাবে প্রশ্ন করতে পারেন:'
                  : 'Try asking me:'}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {quickPrompts.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => void sendQuery(p)}
                  className="text-left px-3 py-1.5 rounded-xl bg-[#0B0B0F] hover:bg-[#D4AF37]/15 border border-[#D4AF37]/25 text-[11px] text-[#CBD5E1] hover:text-[#F8E7A6] transition cursor-pointer"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm whitespace-pre-line leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-gradient-to-r from-[#D4AF37] to-[#B38B22] text-[#0A0A0C] font-semibold'
                  : 'bg-[#171720] border border-white/10 text-[#F5EFE6]'
              }`}
            >
              <p>{msg.text.replace(/\*\*/g, '')}</p>

              {msg.actions && msg.actions.length > 0 && (
                <div className="mt-2.5 pt-2 border-t border-white/10 flex flex-wrap gap-1.5">
                  {msg.actions.map((act, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => void handleActionClick(act)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition ${
                        act.type === 'create-receipt'
                          ? 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/35'
                          : 'bg-[#D4AF37]/20 hover:bg-[#D4AF37]/30 text-[#F8E7A6] border border-[#D4AF37]/35'
                      }`}
                    >
                      {act.type === 'create-receipt' && <Receipt className="w-3.5 h-3.5" />}
                      {act.type === 'refresh-prices' && <RefreshCw className="w-3.5 h-3.5" />}
                      <span>{lang === 'bn' ? act.labelBn : act.labelEn}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {thinking && (
          <div className="flex justify-start">
            <div className="rounded-2xl px-4 py-2.5 bg-[#171720] border border-white/10 text-xs text-[#94A3B8]">
              {lang === 'bn' ? 'চিন্তা করছি...' : 'Thinking...'}
            </div>
          </div>
        )}
      </div>

      {/* Quick Suggestions Strip when chat already started */}
      {messages.length > 0 && (
        <div className="px-3 py-1.5 border-t border-white/5 flex gap-1.5 overflow-x-auto">
          {quickPrompts.slice(0, 3).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => void sendQuery(p)}
              className="px-2.5 py-1 rounded-lg bg-[#16161E] hover:bg-[#D4AF37]/15 border border-white/10 text-[10px] text-[#94A3B8] hover:text-[#F8E7A6] whitespace-nowrap cursor-pointer"
            >
              {p}
            </button>
          ))}
        </div>
      )}

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendQuery(input);
        }}
        className="p-3 border-t border-[#D4AF37]/20 bg-[#121218] flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            lang === 'bn'
              ? 'দাম, ওজন হিসাব বা স্লিপ বানাতে লিখুন...'
              : 'Ask about prices, weights, stock, or slip...'
          }
          className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#0A0A0D] border border-[#D4AF37]/25 focus:border-[#E5C158] outline-none text-xs sm:text-sm text-[#F5EFE6]"
        />
        <button
          type="submit"
          disabled={!input.trim() || thinking}
          className="p-2.5 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#B38B22] hover:brightness-110 disabled:opacity-40 text-[#0A0A0C] cursor-pointer shrink-0"
          aria-label="Send"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};

interface FloatingAiBotProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  onCreateReceipt: (draft: ReceiptDraftPayload) => void;
}

export const FloatingAiBot: React.FC<FloatingAiBotProps> = ({
  activeSection,
  onNavigate,
  onCreateReceipt,
}) => {
  const { lang } = useApp();
  const [open, setOpen] = useState(false);

  if (activeSection === 'ai-bot') {
    return null;
  }

  return (
    <div className="fixed bottom-20 lg:bottom-6 right-4 z-40 no-print">
      {open ? (
        <div className="w-[calc(100vw-2rem)] sm:w-96 animate-fade-in-up">
          <AiBotPanel
            compact
            onClose={() => setOpen(false)}
            onExpand={() => {
              setOpen(false);
              onNavigate('ai-bot');
            }}
            onNavigate={onNavigate}
            onCreateReceipt={onCreateReceipt}
          />
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="px-4 py-3 rounded-full bg-gradient-to-r from-[#D4AF37] to-[#B38B22] hover:brightness-110 text-[#0A0A0C] font-bold text-xs sm:text-sm shadow-xl shadow-[#D4AF37]/25 inline-flex items-center gap-2 cursor-pointer transition hover:scale-105"
          aria-label="Open AI Bot"
        >
          <Bot className="w-5 h-5" />
          <span>{lang === 'bn' ? 'AI বট' : 'AI Bot'}</span>
        </button>
      )}
    </div>
  );
};
