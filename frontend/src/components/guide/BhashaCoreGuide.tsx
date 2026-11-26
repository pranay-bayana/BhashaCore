import React, { useState, useEffect, useRef } from 'react';
import { useLanguage } from '@/localization/LanguageContext';
import { LanguageCode } from '@/types/api';
import { GuideMessage, GuideCategory, GuideTopic } from '@/types/guide';
import {
  GUIDE_TOPICS,
  GUIDE_CATEGORIES,
  GUIDE_UI_LABELS,
  findGuideAnswer,
  getLocalizedGreeting,
} from './guideData';
import {
  Sparkles,
  X,
  Send,
  ArrowRight,
  RotateCcw,
  BookOpen,
  Languages,
  Cpu,
  Users,
  FlaskConical,
  ShieldCheck,
  GripVertical,
  MessageCircleQuestion,
} from 'lucide-react';

interface BhashaCoreGuideProps {
  onNavigate: (route: string) => void;
  onOpenAuthModal: () => void;
}

const CATEGORY_ICONS: Record<GuideCategory, React.ComponentType<{ className?: string }>> = {
  getting_started: BookOpen,
  languages: Languages,
  rag_citations: Cpu,
  trial_accounts: Users,
  research: FlaskConical,
  limitations: ShieldCheck,
};

export const BhashaCoreGuide: React.FC<BhashaCoreGuideProps> = ({
  onNavigate,
  onOpenAuthModal,
}) => {
  // 1. Single Global Website Language Source of Truth
  const { language: globalLanguage, t } = useLanguage();
  const globalLang = (globalLanguage || 'en') as LanguageCode;
  const effectiveGuideLang: LanguageCode = globalLang;

  // 2. Reactive UI labels combining catalog translations and localized guide dataset
  const fallbackUI = GUIDE_UI_LABELS[effectiveGuideLang] || GUIDE_UI_LABELS.en;
  const ui = {
    title: t('guide_title') || fallbackUI.title,
    subtitle: fallbackUI.subtitle,
    badge: t('guide_badge') || fallbackUI.badge,
    placeholder: t('guide_placeholder') || fallbackUI.placeholder,
    needHelp: t('guide_need_help') || fallbackUI.needHelp,
    restartTooltip: t('guide_restart_tooltip') || fallbackUI.restartTooltip,
    closeTooltip: t('guide_close_tooltip') || fallbackUI.closeTooltip,
    sendTooltip: t('guide_send_tooltip') || fallbackUI.sendTooltip,
    readyStatus: t('guide_ready_status') || fallbackUI.readyStatus,
    dragHint: t('guide_drag_hint') || fallbackUI.dragHint,
    categoriesLabel: t('guide_categories_label') || fallbackUI.categoriesLabel,
    quickQuestionsLabel: t('guide_suggested_label') || fallbackUI.quickQuestionsLabel,
    clearChat: fallbackUI.clearChat,
  };

  // 3. Guide dialog and interaction state
  const [isOpen, setIsOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<GuideCategory>('getting_started');
  const [inputQuery, setInputQuery] = useState('');
  const [messages, setMessages] = useState<GuideMessage[]>(() => [
    {
      id: 'initial-greeting',
      sender: 'guide',
      text: getLocalizedGreeting(effectiveGuideLang),
      timestamp: Date.now(),
    },
  ]);

  // 4. Movable Launcher Position & Drag State
  const [launcherPos, setLauncherPos] = useState<{ x: number; y: number } | null>(null);
  const launcherRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const dragStartRef = useRef<{ clientX: number; clientY: number } | null>(null);
  const elementStartRef = useRef<{ x: number; y: number } | null>(null);
  const hasMovedRef = useRef<boolean>(false);
  const isDraggingRef = useRef<boolean>(false);

  // Initialize and clamp launcher position from localStorage or default
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const clampPos = (x: number, y: number) => {
      const btnW = 180;
      const btnH = 52;
      const minX = 12;
      const maxX = Math.max(12, window.innerWidth - btnW - 12);
      const minY = 12;
      const maxY = Math.max(12, window.innerHeight - btnH - 12);
      return {
        x: Math.max(minX, Math.min(x, maxX)),
        y: Math.max(minY, Math.min(y, maxY)),
      };
    };

    const saved = localStorage.getItem('bhashacore_guide_launcher_pos');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
          setLauncherPos(clampPos(parsed.x, parsed.y));
          return;
        }
      } catch (_) {}
    }

    // Default position: bottom-right corner with 24px margin
    setLauncherPos(clampPos(window.innerWidth - 200, window.innerHeight - 84));

    const handleResize = () => {
      setLauncherPos((prev) => (prev ? clampPos(prev.x, prev.y) : null));
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Update initial greeting when global website language changes (if conversation has not started yet)
  useEffect(() => {
    if (messages.length === 1 && messages[0].id.includes('greeting')) {
      setMessages([
        {
          id: `initial-greeting-${effectiveGuideLang}`,
          sender: 'guide',
          text: getLocalizedGreeting(effectiveGuideLang),
          timestamp: Date.now(),
        },
      ]);
    }
  }, [effectiveGuideLang]);

  // Auto-scroll messages
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  // Focus input when guide opens
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [isOpen]);

  // Pointer Drag Handlers (Mouse + Touch)
  const handlePointerDown = (e: React.PointerEvent) => {
    // Only primary button or touch
    if (e.button !== 0) return;

    dragStartRef.current = { clientX: e.clientX, clientY: e.clientY };
    elementStartRef.current = launcherPos
      ? { ...launcherPos }
      : { x: window.innerWidth - 200, y: window.innerHeight - 84 };
    hasMovedRef.current = false;
    isDraggingRef.current = false;

    const onPointerMove = (moveEv: PointerEvent) => {
      if (!dragStartRef.current || !elementStartRef.current) return;
      const dx = moveEv.clientX - dragStartRef.current.clientX;
      const dy = moveEv.clientY - dragStartRef.current.clientY;

      if (!hasMovedRef.current && Math.hypot(dx, dy) > 5) {
        hasMovedRef.current = true;
        isDraggingRef.current = true;
      }

      if (hasMovedRef.current) {
        const btnW = launcherRef.current?.offsetWidth || 180;
        const btnH = launcherRef.current?.offsetHeight || 52;
        const minX = 12;
        const maxX = Math.max(12, window.innerWidth - btnW - 12);
        const minY = 12;
        const maxY = Math.max(12, window.innerHeight - btnH - 12);

        const newX = Math.max(minX, Math.min(elementStartRef.current.x + dx, maxX));
        const newY = Math.max(minY, Math.min(elementStartRef.current.y + dy, maxY));

        setLauncherPos({ x: newX, y: newY });
      }
    };

    const onPointerUp = () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);

      if (hasMovedRef.current) {
        setLauncherPos((current) => {
          if (current) {
            try {
              localStorage.setItem('bhashacore_guide_launcher_pos', JSON.stringify(current));
            } catch (_) {}
          }
          return current;
        });
      }

      // Small cooldown to prevent accidental open/close after dragging
      setTimeout(() => {
        hasMovedRef.current = false;
        isDraggingRef.current = false;
      }, 50);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
  };

  const handleLauncherClick = (e: React.MouseEvent) => {
    if (hasMovedRef.current || isDraggingRef.current) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    setIsOpen(true);
  };

  const handleAsk = (queryText: string) => {
    const trimmed = queryText.trim();
    if (!trimmed) return;

    const userMsg: GuideMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      timestamp: Date.now(),
    };

    // Find intelligent answer using effective language
    const result = findGuideAnswer(trimmed, effectiveGuideLang);

    const guideMsg: GuideMessage = {
      id: `guide-${Date.now() + 1}`,
      sender: 'guide',
      text: result.replyText,
      timestamp: Date.now() + 1,
      action: result.action
        ? {
            type: result.action.type,
            target: result.action.target,
            label: result.action.label[effectiveGuideLang] || result.action.label.en,
          }
        : undefined,
    };

    setMessages((prev) => [...prev, userMsg, guideMsg]);
    setInputQuery('');
  };

  const handleSelectTopic = (topic: GuideTopic) => {
    const q = topic.question[effectiveGuideLang] || topic.question.en;
    handleAsk(q);
  };

  const handleActionClick = (action: { type: string; target: string }) => {
    if (action.type === 'navigate') {
      onNavigate(action.target);
    } else if (action.type === 'open_auth') {
      onOpenAuthModal();
    }
  };

  const handleResetChat = () => {
    setMessages([
      {
        id: `greeting-${Date.now()}`,
        sender: 'guide',
        text: getLocalizedGreeting(effectiveGuideLang),
        timestamp: Date.now(),
      },
    ]);
  };

  const filteredTopics = GUIDE_TOPICS.filter((t) => t.category === activeCategory);

  // Calculate intelligent panel placement relative to launcher
  const getPanelStyle = (): React.CSSProperties => {
    if (typeof window === 'undefined') return {};

    const isMobile = window.innerWidth < 640;
    if (isMobile) {
      return {
        position: 'fixed',
        left: '12px',
        right: '12px',
        bottom: '12px',
        width: 'calc(100vw - 24px)',
        height: `${Math.min(590, window.innerHeight - 36)}px`,
        maxHeight: '88vh',
        zIndex: 50,
      };
    }

    const panelW = 420;
    const panelH = Math.min(610, window.innerHeight - 40);
    const curX = launcherPos ? launcherPos.x : window.innerWidth - 200;
    const curY = launcherPos ? launcherPos.y : window.innerHeight - 84;

    // Anchor near launcher coordinates, clamped safely inside viewport
    let targetLeft = curX + 180 - panelW;
    let targetTop = curY - panelH + 50;

    targetLeft = Math.max(16, Math.min(targetLeft, window.innerWidth - panelW - 16));
    targetTop = Math.max(16, Math.min(targetTop, window.innerHeight - panelH - 16));

    return {
      position: 'fixed',
      left: `${targetLeft}px`,
      top: `${targetTop}px`,
      width: `${panelW}px`,
      height: `${panelH}px`,
      maxHeight: '88vh',
      zIndex: 50,
    };
  };

  return (
    <>
      {/* 1. MOVABLE FLOATING LAUNCHER BUTTON */}
      {!isOpen && (
        <div
          ref={launcherRef}
          onPointerDown={handlePointerDown}
          style={{
            position: 'fixed',
            left: launcherPos ? `${launcherPos.x}px` : undefined,
            top: launcherPos ? `${launcherPos.y}px` : undefined,
            bottom: !launcherPos ? '20px' : undefined,
            right: !launcherPos ? '20px' : undefined,
            touchAction: 'none',
            zIndex: 45,
          }}
          className="select-none"
        >
          <button
            type="button"
            onClick={handleLauncherClick}
            className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-full bg-[#0D1518]/95 text-text-primary border border-emerald-500/40 hover:border-accent-lime shadow-[0_10px_32px_rgba(0,0,0,0.7),0_0_24px_rgba(45,212,191,0.22)] hover:shadow-[0_12px_40px_rgba(0,0,0,0.8),0_0_32px_rgba(183,255,114,0.32)] transition-all cursor-grab active:cursor-grabbing backdrop-blur-xl group"
            title={`${ui.title} (${ui.dragHint})`}
            aria-label={`${ui.title} - ${ui.dragHint}`}
          >
            {/* Drag Handle Indicator */}
            <div className="text-white/30 group-hover:text-accent-lime transition-colors -ml-0.5">
              <GripVertical className="w-3.5 h-3.5" />
            </div>

            {/* Glowing Sparkles Avatar */}
            <div className="relative flex items-center justify-center w-7 h-7 rounded-full bg-gradient-to-br from-accent-lime/25 to-teal-500/20 border border-accent-lime/50 text-accent-lime shadow-[0_0_12px_rgba(183,255,114,0.3)]">
              <Sparkles className="w-4 h-4 animate-pulse text-accent-lime" />
            </div>

            {/* Text Identity */}
            <div className="flex flex-col text-left pr-1">
              <span className="text-xs font-bold text-white tracking-tight flex items-center gap-1">
                {ui.title}
              </span>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] text-accent-lime font-medium">
                  {ui.needHelp}
                </span>
                <span className="w-1.5 h-1.5 rounded-full bg-accent-lime/80 animate-ping" />
              </div>
            </div>
          </button>
        </div>
      )}

      {/* 2. PREMIUM REDESIGNED GUIDE CHAT PANEL */}
      {isOpen && (
        <div
          ref={panelRef}
          style={{
            background: 'radial-gradient(125% 125% at 50% 0%, #121D21 0%, #0D1619 38%, #081012 72%, #050A0B 100%)',
            ...getPanelStyle(),
          }}
          className="flex flex-col rounded-3xl border border-emerald-500/25 dark:border-accent-lime/25 shadow-[0_24px_70px_-12px_rgba(0,0,0,0.9),0_0_40px_rgba(45,212,191,0.15)] backdrop-blur-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        >
          {/* Subtle Ambient Glow Layers */}
          <div className="absolute top-0 inset-x-0 h-44 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-teal-500/12 via-accent-lime/05 to-transparent pointer-events-none" />
          <div className="absolute bottom-0 right-0 w-64 h-64 bg-[radial-gradient(circle_at_bottom_right,_var(--tw-gradient-stops))] from-cyan-500/08 via-emerald-500/04 to-transparent pointer-events-none" />
          <div className="absolute inset-0 bg-[radial-gradient(#2dd4bf_1px,transparent_1px)] [background-size:24px_24px] opacity-[0.03] pointer-events-none" />

          {/* Polished Header with Guide Identity & Language Selector */}
          <div className="relative z-30 flex items-center justify-between px-4 py-3.5 border-b border-white/10 bg-[#10191C]/80 backdrop-blur-md">
            <div className="flex items-center gap-2.5">
              <div className="relative w-8 h-8 rounded-full bg-gradient-to-br from-accent-lime/30 to-teal-500/20 border border-accent-lime/50 flex items-center justify-center text-accent-lime shadow-[0_0_12px_rgba(183,255,114,0.25)]">
                <Sparkles className="w-4 h-4 text-accent-lime" />
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-accent-lime border-2 border-[#10191C]" />
              </div>
              <div className="flex flex-col">
                <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
                  <span>{ui.title}</span>
                  <span className="px-1.5 py-0.5 rounded-full text-[9px] font-mono bg-accent-lime/15 text-accent-lime border border-accent-lime/30">
                    {ui.badge}
                  </span>
                </h3>
                <div className="flex items-center gap-1 text-[10px] text-text-secondary">
                  <span className="w-1.5 h-1.5 rounded-full bg-accent-emerald inline-block" />
                  <span>{ui.readyStatus}</span>
                  <span className="text-white/20">·</span>
                  <span className="text-accent-lime/90 font-mono text-[9px]">
                    {effectiveGuideLang.toUpperCase()}
                  </span>
                </div>
              </div>
            </div>

            {/* Header Right Controls */}
            <div className="flex items-center gap-2">
              {/* Synchronized Global Language Indicator */}
              <div
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl glass-subtle border border-accent-lime/30 bg-accent-lime/10 text-accent-lime text-xs font-semibold"
                title={`Global Language: ${effectiveGuideLang.toUpperCase()}`}
                aria-label={`Active Global Language ${effectiveGuideLang.toUpperCase()}`}
              >
                <Languages className="w-3.5 h-3.5 text-accent-lime" />
                <span className="font-mono text-[11px] font-bold">{effectiveGuideLang.toUpperCase()}</span>
              </div>

              {/* Reset Conversation Button */}
              <button
                type="button"
                onClick={handleResetChat}
                className="p-1.5 rounded-xl hover:bg-white/10 text-text-secondary hover:text-white transition-colors cursor-pointer"
                title={ui.restartTooltip}
                aria-label={ui.restartTooltip}
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>

              {/* Close Guide Button */}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-xl hover:bg-white/10 text-text-secondary hover:text-white transition-colors cursor-pointer"
                title={ui.closeTooltip}
                aria-label={ui.closeTooltip}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Conversation Thread */}
          <div className="relative z-10 flex-1 overflow-y-auto p-4 space-y-3.5 text-xs leading-relaxed custom-scrollbar">
            {messages.map((msg) => {
              if (msg.sender === 'user') {
                return (
                  <div key={msg.id} className="flex justify-end">
                    <div className="max-w-[85%] rounded-2xl rounded-tr-xs px-3.5 py-2.5 bg-gradient-to-r from-accent-lime to-[#36D69A] text-[#05140E] font-medium shadow-md shadow-accent-lime/10">
                      <p className="whitespace-pre-wrap">{msg.text}</p>
                    </div>
                  </div>
                );
              }

              // Guide Message Card
              const isGreeting = msg.id.includes('greeting');
              return (
                <div key={msg.id} className="flex items-start gap-2.5 max-w-[90%]">
                  <div className="w-6 h-6 rounded-full bg-accent-lime/15 border border-accent-lime/30 flex items-center justify-center shrink-0 mt-0.5 text-accent-lime">
                    <Sparkles className="w-3.5 h-3.5" />
                  </div>
                  <div className="flex flex-col items-start space-y-2">
                    <div
                      className={`rounded-2xl rounded-tl-xs px-3.5 py-2.5 text-xs leading-relaxed shadow-sm ${
                        isGreeting
                          ? 'bg-gradient-to-b from-white/[0.07] to-emerald-950/30 border border-emerald-500/25 text-[#E6EEF1]'
                          : 'bg-[#142024]/90 border border-white/10 text-[#E5ECEF]'
                      }`}
                    >
                      <p className="whitespace-pre-wrap">{msg.text}</p>
                    </div>

                    {/* Direct Action Link if present */}
                    {msg.action && (
                      <button
                        type="button"
                        onClick={() => handleActionClick(msg.action!)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-accent-lime/15 hover:bg-accent-lime/25 border border-accent-lime/40 text-accent-lime text-[11px] font-semibold transition-all cursor-pointer active:scale-95 shadow-xs"
                      >
                        <span>{msg.action.label}</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Categories & Topic Chips */}
          <div className="relative z-10 px-3.5 pt-2.5 pb-2 border-t border-white/10 bg-[#0B1214]/85 backdrop-blur-md space-y-2">
            {/* Category Selector Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              {GUIDE_CATEGORIES.map((cat) => {
                const IconComponent = CATEGORY_ICONS[cat.id] || BookOpen;
                const isActive = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveCategory(cat.id)}
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[10px] font-medium whitespace-nowrap transition-all shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-accent-lime/20 border border-accent-lime/50 text-accent-lime font-bold shadow-xs'
                        : 'text-text-secondary hover:text-white bg-white/05 border border-white/05 hover:border-white/15'
                    }`}
                  >
                    <IconComponent className="w-3 h-3" />
                    <span>{cat.label[effectiveGuideLang] || cat.label.en}</span>
                  </button>
                );
              })}
            </div>

            {/* Suggested Topic Questions in Selected Category */}
            <div className="flex items-center gap-1.5 overflow-x-auto py-0.5 no-scrollbar">
              {filteredTopics.map((top) => (
                <button
                  key={top.id}
                  type="button"
                  onClick={() => handleSelectTopic(top)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-normal text-text-primary bg-white/05 hover:bg-accent-lime/15 hover:border-accent-lime/40 border border-white/10 whitespace-nowrap transition-all shrink-0 cursor-pointer active:scale-95 shadow-2xs"
                >
                  <MessageCircleQuestion className="w-3 h-3 text-accent-lime shrink-0" />
                  <span className="truncate max-w-[240px]">
                    {top.title[effectiveGuideLang] || top.title.en}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Premium Input Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAsk(inputQuery);
            }}
            className="relative z-10 p-3 border-t border-white/10 bg-[#091012]/90 backdrop-blur-md flex items-center gap-2"
          >
            <div className="flex-1 flex items-center bg-[#0C1417] border border-white/15 focus-within:border-accent-lime/60 rounded-xl px-3 py-1.5 transition-all shadow-inner focus-within:ring-1 focus-within:ring-accent-lime/30">
              <input
                ref={inputRef}
                type="text"
                value={inputQuery}
                onChange={(e) => setInputQuery(e.target.value)}
                placeholder={ui.placeholder}
                className="w-full bg-transparent text-xs text-text-primary placeholder:text-text-muted focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={!inputQuery.trim()}
              className="p-2.5 rounded-xl bg-accent-lime hover:bg-accent-lime/90 disabled:opacity-25 disabled:cursor-not-allowed text-black transition-all cursor-pointer active:scale-90 shrink-0 font-bold shadow-md shadow-accent-lime/20"
              title={ui.sendTooltip}
              aria-label={ui.sendTooltip}
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}
    </>
  );
};
