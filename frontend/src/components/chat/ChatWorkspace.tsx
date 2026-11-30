import React, { useRef, useEffect, useState } from 'react';
import { useLanguage } from '@/localization/LanguageContext';
import { ChatMessage, SUPPORTED_LANGUAGES } from '@/types/api';
import { AIThinkingOrb } from '@/components/ui/AIThinkingOrb';
import {
  Globe,
  Sparkles,
  Copy,
  Check,
  ChevronDown,
  ChevronRight,
  BookOpen,
  MessageSquare,
  Cpu,
  Layers,
  Database,
  Plus,
  Volume2,
  VolumeX,
  Pause,
  Play,
  Square,
  Download,
  FileCode,
  FileText,
  Printer,
  Gauge
} from 'lucide-react';

interface ChatWorkspaceProps {
  messages: ChatMessage[];
  title: string;
  isStreaming: boolean;
  onSelectPromptStarter: (question: string, langCode: string) => void;
  onNewChat?: () => void;
  onToggleSidebar?: () => void;
  sidebarCollapsed?: boolean;
  isGuestQuotaReached?: boolean;
  onOpenAuthModal?: () => void;
  user?: { name: string; email: string } | null;
}

export const ChatWorkspace: React.FC<ChatWorkspaceProps> = ({
  messages,
  title,
  isStreaming,
  onSelectPromptStarter,
  onNewChat,
  onToggleSidebar,
  sidebarCollapsed,
  isGuestQuotaReached = false,
  onOpenAuthModal,
  user,
}) => {
  const { t, language } = useLanguage();
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const exportMenuRef = useRef<HTMLDivElement>(null);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);
  const speechAbortControllerRef = useRef<AbortController | null>(null);
  const speechSessionIdRef = useRef<number>(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedSources, setExpandedSources] = useState<Record<string, boolean>>({});
  const [speakingIndex, setSpeakingIndex] = useState<number | null>(null);
  const [speechState, setSpeechState] = useState<'idle' | 'speaking' | 'paused'>('idle');
  const [speechRate, setSpeechRate] = useState<number>(1.0);
  const [exportMenuOpen, setExportMenuOpen] = useState<boolean>(false);

  const speechRates = [1.0, 1.25, 1.5, 0.75];

  // Stop any active or in-flight speech cleanly: no repeats, no fallback restarts
  const stopAllSpeech = () => {
    // Increment session ID so pending promises and fetches are invalidated
    speechSessionIdRef.current += 1;

    // Abort pending network fetch if any
    if (speechAbortControllerRef.current) {
      try {
        speechAbortControllerRef.current.abort();
      } catch (_) {}
      speechAbortControllerRef.current = null;
    }

    // Stop active audio element and clear callbacks so no abort event triggers fallback
    if (activeAudioRef.current) {
      try {
        activeAudioRef.current.onended = null;
        activeAudioRef.current.onerror = null;
        activeAudioRef.current.pause();
        activeAudioRef.current.currentTime = 0;
        activeAudioRef.current.src = '';
      } catch (_) {}
      activeAudioRef.current = null;
    }

    // Cancel browser speech synthesis cleanly
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch (_) {}
    }

    setSpeakingIndex(null);
    setSpeechState('idle');
  };

  // Pause speech cleanly at the current word
  const pauseSpeech = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.pause();
      } catch (_) {}
    }
    if (activeAudioRef.current) {
      try {
        activeAudioRef.current.pause();
      } catch (_) {}
    }
    setSpeechState('paused');
  };

  // Resume speech from where it was paused
  const resumeSpeech = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.resume();
      } catch (_) {}
    }
    if (activeAudioRef.current) {
      try {
        activeAudioRef.current.play().catch(() => {});
      } catch (_) {}
    }
    setSpeechState('speaking');
  };

  // Preload speech synthesis voices for crisp, natural pronunciation across all 6 languages
  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
      const onVoicesChanged = () => {
        window.speechSynthesis.getVoices();
      };
      window.speechSynthesis.addEventListener('voiceschanged', onVoicesChanged);
      return () => {
        window.speechSynthesis.removeEventListener('voiceschanged', onVoicesChanged);
      };
    }
  }, []);

  // Close export menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(event.target as Node)) {
        setExportMenuOpen(false);
      }
    };
    if (exportMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [exportMenuOpen]);

  // Stop active speech when switching chats or unmounting
  useEffect(() => {
    return () => {
      stopAllSpeech();
    };
  }, [title]);

  // Instant speech execution:
  // Starts speaking via window.speechSynthesis IMMEDIATELY (< 20ms, zero network lag)
  // Supports full Pause, Resume, and Stop controls!
  // If the browser lacks an offline voice for this language, smoothly requests concise neural TTS
  const handleSpeak = (text: string, index: number, langCode?: string, overrideRate?: number) => {
    // If user clicked the same speaker button that is already active:
    // Toggle Pause <-> Resume on demand!
    if (speakingIndex === index && overrideRate === undefined) {
      if (speechState === 'speaking') {
        pauseSpeech();
        return;
      } else if (speechState === 'paused') {
        resumeSpeech();
        return;
      }
    }

    // Always stop previous speech before starting a new one
    stopAllSpeech();

    // Clean citation marks, markdown asterisks, URLs, and hashtags for clean, fluent speech
    const cleanText = text
      .replace(/\[\d+\]/g, '') // strip [1], [2] citations
      .replace(/[*_#`~>]/g, '') // strip markdown markers
      .replace(/https?:\/\/\S+/g, '') // strip bare links
      .replace(/•|\-/g, ' ')
      .trim();

    if (!cleanText) return;

    // Map language code or detect script
    const langMap: Record<string, string> = {
      hi: 'hi-IN',
      te: 'te-IN',
      ta: 'ta-IN',
      kn: 'kn-IN',
      ml: 'ml-IN',
      en: 'en-IN',
    };

    let targetLocale = langCode && langMap[langCode] ? langMap[langCode] : 'en-IN';
    if (/[\u0900-\u097F]/.test(cleanText)) targetLocale = 'hi-IN';
    else if (/[\u0C00-\u0C7F]/.test(cleanText)) targetLocale = 'te-IN';
    else if (/[\u0B80-\u0BFF]/.test(cleanText)) targetLocale = 'ta-IN';
    else if (/[\u0C80-\u0CFF]/.test(cleanText)) targetLocale = 'kn-IN';
    else if (/[\u0D00-\u0D7F]/.test(cleanText)) targetLocale = 'ml-IN';

    const activeRate = overrideRate !== undefined ? overrideRate : speechRate;
    const currentSessionId = speechSessionIdRef.current;
    const abortController = new AbortController();
    speechAbortControllerRef.current = abortController;

    // Set UI to speaking state
    setSpeakingIndex(index);
    setSpeechState('speaking');

    // 1. FAST PATH: Instant speech via window.speechSynthesis (starts in < 20ms, zero lag!)
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(cleanText);
        utterance.lang = targetLocale;
        utterance.rate = Math.max(0.5, Math.min(2.0, activeRate * 0.95));
        utterance.pitch = 1.0;

        const voices = window.speechSynthesis.getVoices() || [];
        const prefix = targetLocale.split('-')[0].toLowerCase();
        const matchedVoice = voices.find((v) => v.lang.toLowerCase() === targetLocale.toLowerCase())
          || voices.find((v) => v.lang.toLowerCase().startsWith(prefix))
          || voices.find((v) => v.name.toLowerCase().includes(targetLocale.toLowerCase()));
        if (matchedVoice) {
          utterance.voice = matchedVoice;
        }

        utterance.onend = () => {
          if (speechSessionIdRef.current === currentSessionId) {
            setSpeakingIndex(null);
            setSpeechState('idle');
          }
        };

        utterance.onerror = () => {
          if (speechSessionIdRef.current === currentSessionId) {
            setSpeakingIndex(null);
            setSpeechState('idle');
          }
        };

        // Instant voice playback outside!
        window.speechSynthesis.speak(utterance);
        return;
      } catch (_) {
        // Fallback to neural TTS below if synthesis fails
      }
    }

    // 2. BACKUP PATH: Concise Neural TTS via /api/tts (used ONLY if browser lacks speech synthesis)
    const langShort = targetLocale.split('-')[0];
    fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-BhashaCore-Extension': '1' },
      body: JSON.stringify({ text: cleanText.slice(0, 180), lang: langShort }),
      signal: abortController.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (speechSessionIdRef.current !== currentSessionId) return;

        if (data && data.audio) {
          const audio = new Audio('data:audio/wav;base64,' + data.audio);
          audio.playbackRate = Math.max(0.5, Math.min(2.0, activeRate));
          activeAudioRef.current = audio;

          audio.onended = () => {
            if (speechSessionIdRef.current === currentSessionId) {
              activeAudioRef.current = null;
              setSpeakingIndex(null);
              setSpeechState('idle');
            }
          };

          audio.onerror = () => {
            if (speechSessionIdRef.current === currentSessionId) {
              activeAudioRef.current = null;
              setSpeakingIndex(null);
              setSpeechState('idle');
            }
          };

          audio.play().catch(() => {});
        } else {
          setSpeakingIndex(null);
          setSpeechState('idle');
        }
      })
      .catch(() => {
        if (speechSessionIdRef.current === currentSessionId) {
          setSpeakingIndex(null);
          setSpeechState('idle');
        }
      });
  };

  // Cycle speech playback speed: 1.0x -> 1.25x -> 1.5x -> 0.75x -> 1.0x
  const cycleSpeechRate = () => {
    setSpeechRate((prevRate) => {
      const idx = speechRates.indexOf(prevRate);
      const nextRate = speechRates[(idx + 1) % speechRates.length];
      if (speakingIndex !== null && messages[speakingIndex]) {
        handleSpeak(messages[speakingIndex].content, speakingIndex, messages[speakingIndex].answer_lang || messages[speakingIndex].lang, nextRate);
      }
      return nextRate;
    });
  };

  // 1-Click Transcript Export (Markdown, Text, Print/PDF)
  const handleExportChat = (format: 'markdown' | 'text' | 'print') => {
    if (messages.length === 0) return;

    if (format === 'print') {
      window.print();
      return;
    }

    const conversationTitle = title || 'bhashacore-chat';
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const safeTitle = conversationTitle.toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/(^-|-$)/g, '');

    if (format === 'markdown') {
      let md = `# ${conversationTitle}\n\n`;
      md += `*Exported from BhashaCore Multilingual Research Platform on ${new Date().toLocaleString()}*\n`;
      md += `*Model: sarvam-105b-conversations | RAG Grounded IndicQA & IndicCorp v2*\n\n`;
      md += `---\n\n`;

      messages.forEach((msg) => {
        if (msg.role === 'user') {
          md += `### 👤 User\n\n${msg.content}\n\n`;
        } else {
          md += `### 🤖 BhashaCore Assistant\n\n${msg.content}\n\n`;
          if (msg.citations && msg.citations.length > 0) {
            md += `#### 📚 Sources & Citations:\n`;
            msg.citations.forEach((c, ci) => {
              const scoreText = c.score !== undefined ? ` (BM25: ${typeof c.score === 'number' ? c.score.toFixed(2) : c.score})` : '';
              md += `- **[${ci + 1}] ${c.pid || c.id || `doc_${ci + 1}`}**${scoreText}: ${c.text}\n`;
            });
            md += `\n`;
          }
        }
        md += `---\n\n`;
      });

      const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${safeTitle || 'bhashacore-chat'}-${timestamp.slice(0, 10)}.md`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } else if (format === 'text') {
      let txt = `=========================================================\n`;
      txt += `BHASHACORE MULTILINGUAL RESEARCH CHAT: ${conversationTitle.toUpperCase()}\n`;
      txt += `Exported: ${new Date().toLocaleString()}\n`;
      txt += `=========================================================\n\n`;

      messages.forEach((msg) => {
        if (msg.role === 'user') {
          txt += `[YOU]:\n${msg.content}\n\n`;
        } else {
          txt += `[BHASHACORE ASSISTANT]:\n${msg.content}\n\n`;
          if (msg.citations && msg.citations.length > 0) {
            txt += `[SOURCES & CITATIONS]:\n`;
            msg.citations.forEach((c, ci) => {
              const scoreText = c.score !== undefined ? ` [BM25: ${typeof c.score === 'number' ? c.score.toFixed(2) : c.score}]` : '';
              txt += `  (${ci + 1}) ${c.pid || c.id || `doc_${ci + 1}`}${scoreText}: ${c.text}\n`;
            });
            txt += `\n`;
          }
        }
        txt += `---------------------------------------------------------\n\n`;
      });

      const blob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${safeTitle || 'bhashacore-chat'}-${timestamp.slice(0, 10)}.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  };

  // Auto-scroll on new messages, streaming chunks, or guest limit card appearance
  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
    }
  }, [messages, isStreaming, isGuestQuotaReached]);

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const toggleSources = (msgIndex: number) => {
    setExpandedSources(prev => ({
      ...prev,
      [msgIndex]: !prev[msgIndex],
    }));
  };

  const starterQuestions = [
    { text: t('chat_sample_q1') || 'What is photosynthesis?', lang: language, label: '1' },
    { text: t('chat_sample_q2') || 'List major government schemes in India', lang: language, label: '2' },
    { text: t('chat_sample_q3') || 'How to maintain a healthy lifestyle?', lang: language, label: '3' },
    { text: t('chat_sample_q4') || 'Explain climate change in simple terms', lang: language, label: '4' },
  ];

  const isEmpty = messages.length === 0;

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden relative">
      {/* Top Workspace Toolbar */}
      <div className="h-12 border-b border-border-subtle bg-bg/70 backdrop-blur-md px-4 flex items-center justify-between shrink-0 z-10">
        <div className="flex items-center gap-3 truncate">
          {onToggleSidebar && (
            <button
              id="chatSidebarToggleBtn"
              onClick={onToggleSidebar}
              className="p-1.5 rounded-lg glass-subtle hover:bg-black/05 dark:hover:bg-white/10 text-text-secondary hover:text-text-primary transition-colors border border-border-subtle"
              title={t('chat_toggle_sidebar') || 'Toggle conversation sidebar'}
            >
              <MessageSquare className="w-4 h-4 text-accent-lime" />
            </button>
          )}

          {/* Active conversation title capsule */}
          <div id="currentChatTitleBadge" className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass-subtle border border-border-subtle text-xs font-medium text-text-primary truncate max-w-sm">
            <span className="w-2 h-2 rounded-full bg-accent-lime shadow-sm shrink-0" />
            <span id="currentChatTitle" className="truncate font-semibold">{title || t('nav_new_chat') || 'New chat'}</span>
          </div>

          {/* Model Status Badge */}
          <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/05 dark:bg-white/[0.03] border border-border-subtle text-[11px] text-text-muted">
            <span className="w-1.5 h-1.5 rounded-full bg-accent-emerald shrink-0" />
            <span>RAG GROUNDED · sarvam-105b-conversations</span>
          </div>
        </div>

        {/* Action Controls on Toolbar Right */}
        <div className="flex items-center gap-2">
          {/* 1-Click Transcript Export Dropdown */}
          <div className="relative" ref={exportMenuRef}>
            <button
              id="toolbarExportBtn"
              type="button"
              onClick={() => setExportMenuOpen(!exportMenuOpen)}
              disabled={isEmpty}
              className={`px-2.5 py-1 rounded-xl glass-subtle border border-border-subtle hover:border-accent-lime/40 flex items-center gap-1.5 text-xs font-medium transition-all active:scale-95 cursor-pointer ${
                isEmpty
                  ? 'opacity-40 cursor-not-allowed text-text-muted'
                  : 'text-text-secondary hover:text-text-primary hover:bg-black/05 dark:hover:bg-white/05'
              }`}
              title={isEmpty ? (t('chat_export_empty') || 'No messages to export') : (t('chat_export') || 'Export transcript')}
            >
              <Download className="w-3.5 h-3.5 text-accent-lime" />
              <span className="hidden sm:inline">{t('chat_export') || 'Export'}</span>
              <ChevronDown className={`w-3 h-3 text-text-muted transition-transform duration-200 ${exportMenuOpen ? 'rotate-180 text-accent-lime' : ''}`} />
            </button>

            {exportMenuOpen && (
              <div
                id="exportDropdownMenu"
                className="absolute right-0 mt-1.5 w-52 rounded-xl glass-panel border border-border-subtle shadow-glass-md py-1.5 z-50 animate-in fade-in slide-in-from-top-1 duration-150 backdrop-blur-xl bg-bg/95"
              >
                <div className="px-3 py-1.5 text-[10px] font-bold text-accent-lime uppercase tracking-wider border-b border-border-subtle">
                  {t('chat_export_title') || 'Export Conversation'}
                </div>
                <button
                  id="exportMarkdownBtn"
                  type="button"
                  onClick={() => { handleExportChat('markdown'); setExportMenuOpen(false); }}
                  className="w-full text-left px-3 py-2 text-xs text-text-secondary hover:text-text-primary hover:bg-accent-lime/10 flex items-center gap-2 cursor-pointer transition-colors"
                >
                  <FileCode className="w-3.5 h-3.5 text-accent-lime" />
                  <span>{t('export_markdown') || 'Markdown (.md)'}</span>
                </button>
                <button
                  id="exportTextBtn"
                  type="button"
                  onClick={() => { handleExportChat('text'); setExportMenuOpen(false); }}
                  className="w-full text-left px-3 py-2 text-xs text-text-secondary hover:text-text-primary hover:bg-accent-lime/10 flex items-center gap-2 cursor-pointer transition-colors"
                >
                  <FileText className="w-3.5 h-3.5 text-accent-emerald" />
                  <span>{t('export_text') || 'Plain Text (.txt)'}</span>
                </button>
                <div className="my-1 border-t border-border-subtle" />
                <button
                  id="exportPrintBtn"
                  type="button"
                  onClick={() => { handleExportChat('print'); setExportMenuOpen(false); }}
                  className="w-full text-left px-3 py-2 text-xs text-text-secondary hover:text-text-primary hover:bg-accent-lime/10 flex items-center gap-2 cursor-pointer transition-colors"
                >
                  <Printer className="w-3.5 h-3.5 text-accent-teal" />
                  <span>{t('export_print') || 'Print / Save as PDF'}</span>
                </button>
              </div>
            )}
          </div>

          {onNewChat && (
            <button
              id="toolbarNewChatBtn"
              type="button"
              onClick={onNewChat}
              className="px-2.5 py-1 rounded-xl btn-lime-glass flex items-center gap-1.5 text-xs font-semibold shadow-xs"
              title="New chat (⌘K)"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t('nav_new_chat') || 'New chat'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Messages & Empty State Viewport */}
      <div
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto px-4 py-6 md:px-8 space-y-6"
      >
        {isEmpty ? (
          /* Empty Chat Hero State */
          <div className="max-w-3xl lg:max-w-4xl mx-auto w-full flex flex-col items-center justify-center min-h-[65vh] text-center space-y-7 animate-in fade-in duration-300">
            {/* 3D Floating Language Emblem */}
            <div className="relative group">
              <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-accent-lime/20 to-accent-emerald/10 border border-accent-lime/40 flex items-center justify-center shadow-lg backdrop-blur-md">
                <Globe className="w-8 h-8 text-accent-lime animate-pulse-subtle" />
              </div>
              <div className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-bg border border-border-subtle flex items-center justify-center text-[10px] font-bold text-accent-emerald shadow-sm">
                अ
              </div>
            </div>

            {/* Headline & Subtitle */}
            <div className="space-y-2 max-w-xl">
              <h1 className="hero-headline-center text-2xl sm:text-3xl font-extrabold text-text-primary tracking-tight">
                {t('chat_hero_headline_plain') || 'Ask anything in your language'}
              </h1>
              <p className="text-xs sm:text-sm text-text-secondary leading-relaxed">
                {t('chat_hero_subheadline') || 'A multilingual, research-backed chatbot for Indian languages'}
              </p>
            </div>

            {/* 6 Supported Language Chips */}
            <div className="flex flex-wrap items-center justify-center gap-2 max-w-2xl">
              {SUPPORTED_LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  id={`heroLangChip-${l.code}`}
                  onClick={() => onSelectPromptStarter(l.sampleQuestion, l.code)}
                  className="px-3.5 py-1.5 rounded-2xl glass-subtle hover:glass-elevated border border-border-subtle hover:border-accent-lime/50 text-xs text-text-secondary hover:text-text-primary active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <span className="font-semibold text-accent-lime">{l.nativeName}</span>
                  <span className="text-[10px] text-text-muted">({l.code.toUpperCase()})</span>
                </button>
              ))}
            </div>

            {/* "Try asking" Prompt Starter Cards */}
            <div className="w-full space-y-3">
              <div className="try-asking-header flex items-center justify-center gap-1.5 text-xs font-semibold text-text-muted uppercase tracking-wider">
                <span><Sparkles className="w-3.5 h-3.5 text-accent-lime inline" /></span>
                <span>{t('chat_try_asking') || 'Try asking'}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
                {starterQuestions.map((sq, i) => (
                  <button
                    key={i}
                    id={`heroPromptCard${i + 1}`}
                    onClick={() => onSelectPromptStarter(sq.text, sq.lang)}
                    className="interactive-glass-card p-4 rounded-2xl glass-subtle border border-border-subtle hover:border-accent-lime/50 transition-all text-xs group flex items-start justify-between gap-3 shadow-glass-sm cursor-pointer"
                  >
                    <div>
                      <div className="text-[10px] font-bold text-accent-lime uppercase tracking-wider mb-1 flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-accent-lime" />
                        <span>Prompt {i + 1}</span>
                      </div>
                      <div className="card-text text-text-primary font-medium leading-snug group-hover:text-accent-lime transition-colors">
                        {sq.text}
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-text-muted group-hover:text-accent-lime transition-transform group-hover:translate-x-1 shrink-0 mt-0.5" />
                  </button>
                ))}
              </div>
            </div>

            {/* Metrics Glass Banner */}
            <div className="w-full glass-panel rounded-2xl p-4 border border-border-subtle grid grid-cols-2 sm:grid-cols-4 gap-4 text-center shadow-glass-sm">
              <div>
                <div className="text-base font-bold text-accent-lime">6</div>
                <div className="text-[11px] text-text-secondary">{t('stat_indian_languages') || 'Indian Languages'}</div>
              </div>
              <div>
                <div className="text-base font-bold text-accent-lime">IndicCorp</div>
                <div className="text-[11px] text-text-secondary">(AI4Bharat)</div>
              </div>
              <div>
                <div className="text-base font-bold text-accent-lime">{t('stat_research_backed') || 'Research-Backed'}</div>
                <div className="text-[11px] text-text-secondary">{t('stat_answers') || 'Answers'}</div>
              </div>
              <div>
                <div className="text-base font-bold text-accent-lime">{t('stat_lang_quality') || 'Language Quality'}</div>
                <div className="text-[11px] text-text-secondary">{t('stat_comparison') || 'Comparison'}</div>
              </div>
            </div>
          </div>
        ) : (
          /* Active Messages Thread */
          <div className="max-w-3xl lg:max-w-4xl mx-auto w-full space-y-6 pb-6">
            {messages.map((msg, index) => {
              const isUser = msg.role === 'user';
              const citations = msg.citations || [];
              const hasCitations = citations.length > 0;
              const isSourcesExpanded = expandedSources[index] || false;

              if (isUser) {
                return (
                  <div key={index} className="msg user flex justify-end">
                    <div className="max-w-[85%] sm:max-w-[75%] rounded-2xl rounded-tr-sm bg-accent-lime-surface border border-accent-lime/30 text-text-primary px-4 py-3 text-sm leading-relaxed shadow-sm">
                      <div className="text-xs text-text-secondary font-medium mb-1">{t('chat_you') || 'You'}</div>
                      <div className="whitespace-pre-wrap">{msg.content}</div>
                    </div>
                  </div>
                );
              }

              /* Cohesive Assistant Response Card */
              return (
                <div key={index} className="msg bot w-full">
                  <div className="glass-panel rounded-2xl border border-white/10 dark:border-white/[0.08] p-5 shadow-glass-md transition-all">
                    {/* Card Header: Identity & Status */}
                    <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-border-subtle text-xs">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-[#B7FF72] to-[#36D69A] flex items-center justify-center text-[#050706] font-extrabold text-[11px] shadow-sm">
                          B
                        </div>
                        <span className="font-semibold text-text-primary tracking-tight">BhashaCore</span>
                        <span className="hidden sm:inline-block text-[10px] px-2 py-0.5 rounded-full bg-accent-lime/10 text-accent-lime font-mono font-medium border border-accent-lime/20">
                          sarvam-105b
                        </span>
                      </div>

                      {msg.status && (
                        <div className="flex items-center gap-1.5 text-[11px] font-medium text-accent-lime">
                          <span className="w-1.5 h-1.5 rounded-full bg-accent-lime animate-pulse" />
                          <span className="truncate max-w-[220px] sm:max-w-none">{msg.status}</span>
                        </div>
                      )}
                    </div>

                    {/* Answer Text Body or 3D AI Thinking Animation */}
                    {isStreaming && index === messages.length - 1 && !msg.content ? (
                      <AIThinkingOrb status={msg.status} />
                    ) : (
                      <div className="answer-text text-sm leading-relaxed text-text-primary whitespace-pre-wrap font-sans">
                        {msg.content}
                        {isStreaming && index === messages.length - 1 && (
                          <span className="inline-block w-1.5 h-4 bg-accent-lime ml-1 animate-pulse align-middle" />
                        )}
                      </div>
                    )}

                    {/* Integrated Sources / Citations Accordion */}
                    {hasCitations && (
                      <div className="mt-4 pt-3 border-t border-border-subtle">
                        <button
                          type="button"
                          onClick={() => toggleSources(index)}
                          className="sources-btn inline-flex items-center justify-between w-full px-3 py-2 rounded-xl glass-subtle hover:bg-black/05 dark:hover:bg-white/[0.05] text-xs font-semibold text-text-secondary hover:text-text-primary transition-all border border-border-subtle"
                        >
                          <div className="flex items-center gap-2">
                            <BookOpen className="w-3.5 h-3.5 text-accent-lime" />
                            <span>
                              {(t('citations_heading') && t('citations_heading') !== 'citations_heading' ? t('citations_heading') : 'Sources & Evidence')} ({citations.length})
                            </span>
                          </div>
                          <ChevronDown
                            className={`w-3.5 h-3.5 text-text-muted transition-transform duration-200 ${isSourcesExpanded ? 'rotate-180 text-accent-lime' : ''}`}
                          />
                        </button>

                        {isSourcesExpanded && (
                          <div className="sources-list mt-2.5 space-y-2 animate-in fade-in duration-150">
                            {citations.map((c, ci) => (
                              <div
                                key={ci}
                                className="source-card p-3 rounded-xl bg-black/10 dark:bg-white/[0.02] border border-border-subtle text-xs space-y-1.5"
                              >
                                <div className="flex items-center justify-between text-text-muted font-mono text-[10px]">
                                  <span className="text-accent-lime font-bold">[{ci + 1}] {c.pid || c.id || `doc_${ci + 1}`}</span>
                                  {c.score !== undefined && (
                                    <span className="text-text-secondary">
                                      BM25: {typeof c.score === 'number' ? c.score.toFixed(2) : c.score}
                                    </span>
                                  )}
                                </div>
                                <p className="text-text-secondary text-xs leading-relaxed">
                                  {c.text}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Integrated Footer: Provenance & Copy Action */}
                    {msg.content && (
                      <div className="flex items-center justify-between pt-3 mt-3 border-t border-border-subtle text-[11px] text-text-muted">
                        <span className="text-[10px] text-text-muted">
                          Grounded in IndicQA + IndicCorp v2
                        </span>

                        <div className="flex items-center gap-1.5">
                          {/* Speaker / Read Aloud / Pause / Resume Button */}
                          <button
                            type="button"
                            id={`speakerBtn-${index}`}
                            onClick={() => handleSpeak(msg.content, index, msg.answer_lang || msg.lang)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg transition-colors text-xs cursor-pointer active:scale-95 ${
                              speakingIndex === index
                                ? speechState === 'paused'
                                  ? 'bg-amber-500/20 text-amber-400 font-medium border border-amber-500/40'
                                  : 'bg-accent-lime/20 text-accent-lime font-medium border border-accent-lime/40 animate-pulse'
                                : 'hover:bg-black/05 dark:hover:bg-white/[0.06] hover:text-text-primary text-text-muted'
                            }`}
                            title={
                              speakingIndex === index
                                ? speechState === 'paused'
                                  ? (t('chat_resume_speaking') || 'Resume')
                                  : (t('chat_pause_speaking') || 'Pause')
                                : (t('chat_read_aloud') || 'Read aloud')
                            }
                          >
                            {speakingIndex === index ? (
                              speechState === 'paused' ? (
                                <>
                                  <Play className="w-3.5 h-3.5 text-amber-400 fill-current" />
                                  <span className="text-amber-400">{t('chat_resume_speaking') || 'Resume'}</span>
                                </>
                              ) : (
                                <>
                                  <Pause className="w-3.5 h-3.5 text-accent-lime fill-current" />
                                  <span className="text-accent-lime">{t('chat_pause_speaking') || 'Pause'}</span>
                                </>
                              )
                            ) : (
                              <>
                                <Volume2 className="w-3.5 h-3.5" />
                                <span>{t('chat_read_aloud') || 'Read aloud'}</span>
                              </>
                            )}
                          </button>

                          {/* Dedicated Stop Button (visible whenever speaking or paused) */}
                          {speakingIndex === index && (
                            <button
                              type="button"
                              id={`speakerStopBtn-${index}`}
                              onClick={stopAllSpeech}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium text-red-400 hover:text-red-300 hover:bg-red-500/10 border border-red-500/30 transition-all cursor-pointer active:scale-95"
                              title={t('chat_stop_speaking') || 'Stop'}
                            >
                              <Square className="w-3 h-3 fill-current" />
                              <span>{t('chat_stop_speaking') || 'Stop'}</span>
                            </button>
                          )}

                          {/* Speech Speed Controller Pill */}
                          <button
                            type="button"
                            id={`speechSpeedBtn-${index}`}
                            onClick={cycleSpeechRate}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg glass-subtle border border-border-subtle hover:border-accent-lime/40 hover:text-accent-lime text-text-secondary transition-all active:scale-95 cursor-pointer text-xs font-mono font-semibold"
                            title={`${t('chat_speed_label') || 'Playback speed'}: ${speechRate}x (click to change)`}
                          >
                            <Gauge className="w-3 h-3 text-accent-lime" />
                            <span>{speechRate}x</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleCopy(msg.content, `msg-${index}`)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg hover:bg-black/05 dark:hover:bg-white/[0.06] hover:text-text-primary transition-colors text-xs cursor-pointer active:scale-95"
                            title={t('chat_copy_tooltip') || 'Copy answer'}
                          >
                            {copiedId === `msg-${index}` ? (
                              <>
                                <Check className="w-3 h-3 text-accent-emerald" />
                                <span className="text-accent-emerald font-medium">{t('chat_copied') || 'Copied'}</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>{t('chat_copy') || 'Copy'}</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Compact Glassmorphic Guest Trial Limit Card */}
            {!user && isGuestQuotaReached && (
              <div
                id="guestLimitCard"
                className="glass-panel p-5 rounded-2xl border border-accent-lime/30 shadow-glass-lg space-y-3 animate-in fade-in duration-200"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-accent-lime/15 text-accent-lime border border-accent-lime/30 uppercase tracking-wide">
                        {t('guest_trial_badge') || 'Guest Trial'}
                      </span>
                      <span className="text-xs font-mono text-text-muted">
                        3/3 messages used
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-text-primary">
                      {t('guest_limit_title') || "You've reached the 3-question trial limit"}
                    </h3>
                    <p className="text-xs text-text-secondary leading-relaxed max-w-xl">
                      {t('guest_limit_desc') || "Create a free account or sign in to continue chatting, unlock unlimited questions, and save your conversation history."}
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <button
                      id="guestLimitSignInBtn"
                      onClick={onOpenAuthModal}
                      className="btn-lime-glass px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm"
                    >
                      <span>{t('guest_signin_btn') || 'Sign In'}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      id="guestLimitSignUpBtn"
                      onClick={onOpenAuthModal}
                      className="btn-ghost-glass px-3.5 py-2 rounded-xl text-xs font-semibold text-text-primary hover:border-accent-lime/40 transition-colors"
                    >
                      {t('guest_create_account_btn') || 'Create Account'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
