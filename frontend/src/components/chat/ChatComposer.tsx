import React, { useState, useRef, useEffect, KeyboardEvent } from 'react';
import { useLanguage } from '@/localization/LanguageContext';
import { LanguageCode, SUPPORTED_LANGUAGES } from '@/types/api';
import {
  Send,
  Square,
  Paperclip,
  Mic,
  MicOff,
  RotateCcw,
  Sparkles,
  FileText,
  X,
  AlertCircle
} from 'lucide-react';

interface ChatComposerProps {
  onSendMessage: (
    question: string,
    options: { inputLang: string; inputStyle: string; answerLang: string | null; answerScript: string }
  ) => void;
  onStop: () => void;
  onRetry?: () => void;
  isStreaming: boolean;
  disabled?: boolean;
  isGuestQuotaReached?: boolean;
  onOpenAuthModal?: () => void;
  activeSessionId?: string;
}

interface AttachedDoc {
  name: string;
  size: string;
  content: string;
}

export const ChatComposer: React.FC<ChatComposerProps> = ({
  onSendMessage,
  onStop,
  onRetry,
  isStreaming,
  disabled = false,
  isGuestQuotaReached = false,
  onOpenAuthModal,
  activeSessionId,
}) => {
  const { t } = useLanguage();
  const [question, setQuestion] = useState('');
  const [inputLang, setInputLang] = useState<string>('auto');
  const [inputStyle, setInputStyle] = useState<string>('auto');
  const [answerLang, setAnswerLang] = useState<string>('auto');
  
  // Voice & File Upload States
  const [isListening, setIsListening] = useState<boolean>(false);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const [attachedFile, setAttachedFile] = useState<AttachedDoc | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);

  const isEffectivelyDisabled = disabled || isGuestQuotaReached;

  // Language code to Web Speech Recognition BCP-47 locale map
  const langToSpeechLocale: Record<string, string> = {
    en: 'en-IN',
    hi: 'hi-IN',
    te: 'te-IN',
    ta: 'ta-IN',
    kn: 'kn-IN',
    ml: 'ml-IN',
    auto: 'en-IN',
  };

  // Clean up speech recognition when unmounting or switching conversations
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  // Clear draft, attached file, and auto-focus textarea when conversation changes
  useEffect(() => {
    setQuestion('');
    setAttachedFile(null);
    if (isListening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
    }
    if (textareaRef.current) {
      textareaRef.current.style.height = '40px';
      if (!isEffectivelyDisabled) {
        textareaRef.current.focus();
      }
    }
  }, [activeSessionId, isEffectivelyDisabled]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      const scrollHeight = textareaRef.current.scrollHeight;
      textareaRef.current.style.height = `${Math.min(Math.max(scrollHeight, 40), 160)}px`;
    }
  }, [question]);

  // Toggle Microphone Speech-to-Text
  const handleToggleVoice = () => {
    if (isEffectivelyDisabled) return;

    if (isListening) {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
      setIsListening(false);
      setVoiceNotice(null);
      return;
    }

    // Check browser support for Web Speech API
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceNotice('Speech recognition is not supported in this browser. Please use Chrome or Edge.');
      setTimeout(() => setVoiceNotice(null), 4000);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognitionRef.current = recognition;

      const locale = langToSpeechLocale[inputLang] || 'en-IN';
      recognition.lang = locale;
      recognition.continuous = true;
      recognition.interimResults = true;

      recognition.onstart = () => {
        setIsListening(true);
        const langLabel = SUPPORTED_LANGUAGES.find((l) => l.code === inputLang)?.nativeName || 'English';
        setVoiceNotice(`Listening (${langLabel})... Speak now`);
      };

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      recognition.onresult = (event: any) => {
        let transcript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          if (event.results[i].isFinal) {
            transcript += event.results[i][0].transcript;
          }
        }
        if (transcript) {
          setQuestion((prev) => (prev ? `${prev.trim()} ${transcript.trim()}` : transcript.trim()));
        }
      };

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      recognition.onerror = (event: any) => {
        console.warn('Speech recognition error:', event.error);
        setIsListening(false);
        if (event.error === 'not-allowed') {
          setVoiceNotice('Microphone access was denied. Please allow microphone permissions.');
        } else {
          setVoiceNotice(null);
        }
        setTimeout(() => setVoiceNotice(null), 4000);
      };

      recognition.onend = () => {
        setIsListening(false);
        setVoiceNotice(null);
      };

      recognition.start();
    } catch (err) {
      console.error('Failed to start speech recognition:', err);
      setIsListening(false);
      setVoiceNotice('Failed to start microphone. Please check permissions.');
      setTimeout(() => setVoiceNotice(null), 4000);
    }
  };

  // Trigger File Input Click
  const handlePaperclipClick = () => {
    if (isEffectivelyDisabled) return;
    fileInputRef.current?.click();
  };

  // Process Uploaded File
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Reset input value so re-selecting same file triggers change
    e.target.value = '';

    // File size limit: 5MB
    if (file.size > 5 * 1024 * 1024) {
      alert('File size exceeds the 5MB limit. Please attach a smaller document.');
      return;
    }

    const formatSize = (bytes: number) => {
      if (bytes < 1024) return `${bytes} B`;
      if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
      return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    };

    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      // Limit context to first ~60KB to keep within prompt budget
      const truncatedText = text.slice(0, 60000);
      setAttachedFile({
        name: file.name,
        size: formatSize(file.size),
        content: truncatedText,
      });
      // Auto-focus textarea
      textareaRef.current?.focus();
    };

    reader.onerror = () => {
      alert('Failed to read the attached file. Please try another text or document file.');
    };

    // Read as plain text (supports .txt, .csv, .json, .md, code, or plaintext docs)
    reader.readAsText(file);
  };

  const handleRemoveFile = () => {
    setAttachedFile(null);
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if ((!question.trim() && !attachedFile) || isStreaming || isEffectivelyDisabled) return;

    // Stop active speech recognition on submit
    if (isListening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
      setVoiceNotice(null);
    }

    // Construct final prompt payload, injecting document context if attached
    let finalQuery = question.trim();
    if (attachedFile) {
      const docHeader = `[Attached Document: ${attachedFile.name} (${attachedFile.size})]\n"""\n${attachedFile.content}\n"""\n\n`;
      finalQuery = finalQuery ? `${docHeader}${finalQuery}` : `${docHeader}Please analyze and summarize this attached document.`;
    }

    onSendMessage(finalQuery, {
      inputLang,
      inputStyle,
      answerLang: answerLang === 'auto' ? (inputLang === 'auto' ? null : inputLang) : answerLang,
      answerScript: 'native',
    });

    setQuestion('');
    setAttachedFile(null);
    if (textareaRef.current) {
      textareaRef.current.style.height = '40px';
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-4 pb-4">
      {/* Hidden File Picker Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".txt,.csv,.json,.md,.html,.xml,.doc,.docx,.pdf"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Single Consolidated Language & Input Controls Bar */}
      <div className="flex items-center justify-between gap-2 px-1 mb-2 text-xs flex-wrap">
        {/* Horizontal Language Selection Pills */}
        <div className="horizontal-lang-bar flex items-center gap-1.5 flex-wrap overflow-x-auto py-0.5">
          <button
            type="button"
            data-lang="auto"
            aria-pressed={inputLang === 'auto' ? 'true' : 'false'}
            onClick={() => setInputLang('auto')}
            className={`lang-btn px-2.5 py-1 rounded-xl text-xs font-medium border transition-all flex items-center gap-1 shrink-0 cursor-pointer active:scale-95 ${
              inputLang === 'auto'
                ? 'bg-accent-lime-surface border-accent-lime/60 text-accent-lime font-semibold shadow-[0_0_12px_rgba(183,255,114,0.25)] ring-1 ring-accent-lime/40'
                : 'glass-subtle border-border-subtle text-text-secondary hover:text-text-primary hover:border-accent-lime/40'
            }`}
          >
            <Sparkles className="w-3 h-3 text-accent-lime" />
            <span>{t('auto_detect_label') || 'Auto-detect'}</span>
          </button>
          {SUPPORTED_LANGUAGES.map((l) => (
            <button
              key={l.code}
              type="button"
              data-lang={l.code}
              aria-pressed={inputLang === l.code ? 'true' : 'false'}
              onClick={() => setInputLang(l.code)}
              className={`lang-btn px-2.5 py-1 rounded-xl text-xs font-medium border transition-all flex items-center gap-1 shrink-0 cursor-pointer active:scale-95 ${
                inputLang === l.code
                  ? 'bg-accent-lime-surface border-accent-lime/60 text-accent-lime font-semibold shadow-[0_0_12px_rgba(183,255,114,0.25)] ring-1 ring-accent-lime/40'
                  : 'glass-subtle border-border-subtle text-text-secondary hover:text-text-primary hover:border-accent-lime/40'
              }`}
            >
              <span>{l.nativeName}</span>
              <span className="lang-sub-code font-mono text-[9px] text-text-muted font-bold opacity-80">
                {l.code.toUpperCase()}
              </span>
            </button>
          ))}
        </div>

        {/* Script Style Selector & Retry */}
        <div className="flex items-center gap-2 shrink-0 ml-auto">
          <div className="inline-flex rounded-xl glass-subtle border border-border-subtle p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setInputStyle('auto')}
              className={`px-2 py-0.5 rounded-lg transition-all cursor-pointer active:scale-95 ${
                inputStyle === 'auto'
                  ? 'bg-accent-lime-surface text-accent-lime font-semibold border border-accent-lime/30 shadow-xs'
                  : 'text-text-muted hover:text-text-primary hover:bg-black/05 dark:hover:bg-white/05'
              }`}
            >
              Auto
            </button>
            <button
              type="button"
              onClick={() => setInputStyle('native')}
              className={`px-2 py-0.5 rounded-lg transition-all cursor-pointer active:scale-95 ${
                inputStyle === 'native'
                  ? 'bg-accent-lime-surface text-accent-lime font-semibold border border-accent-lime/30 shadow-xs'
                  : 'text-text-muted hover:text-text-primary hover:bg-black/05 dark:hover:bg-white/05'
              }`}
            >
              Native
            </button>
            <button
              type="button"
              onClick={() => setInputStyle('romanized')}
              className={`px-2 py-0.5 rounded-lg transition-all cursor-pointer active:scale-95 ${
                inputStyle === 'romanized'
                  ? 'bg-accent-lime-surface text-accent-lime font-semibold border border-accent-lime/30 shadow-xs'
                  : 'text-text-muted hover:text-text-primary hover:bg-black/05 dark:hover:bg-white/05'
              }`}
            >
              Romanized
            </button>
          </div>

          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="p-1.5 rounded-xl glass-subtle border border-border-subtle text-text-muted hover:text-text-primary hover:border-accent-lime/40 cursor-pointer active:scale-95 transition-all"
              title={t('chat_retry') || 'Retry last question'}
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Voice Recognition Status Banner with Live Waveform */}
      {voiceNotice && (
        <div id="voiceNoticeBanner" className="flex items-center justify-between px-3.5 py-1.5 rounded-xl bg-accent-lime/10 border border-accent-lime/30 text-xs text-accent-lime mb-2 shadow-xs animate-in fade-in duration-200">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
            <span className="font-medium">{voiceNotice}</span>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Live Animated Audio Waveform Equalizer */}
            <div id="voiceWaveformBars" className="flex items-center gap-1 px-2 py-0.5 rounded-lg bg-black/20 dark:bg-black/40 border border-accent-lime/30 h-6">
              <span className="w-1 rounded-full bg-accent-lime animate-wave-1" />
              <span className="w-1 rounded-full bg-accent-emerald animate-wave-2" />
              <span className="w-1 rounded-full bg-accent-lime animate-wave-3" />
              <span className="w-1 rounded-full bg-accent-emerald animate-wave-4" />
              <span className="w-1 rounded-full bg-accent-lime animate-wave-5" />
              <span className="w-1 rounded-full bg-accent-emerald animate-wave-6" />
              <span className="w-1 rounded-full bg-accent-lime animate-wave-7" />
            </div>

            <button
              type="button"
              onClick={() => setVoiceNotice(null)}
              className="text-text-muted hover:text-text-primary p-0.5 cursor-pointer"
              title="Close notice"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Guest Trial Limit Banner */}
      {isGuestQuotaReached && (
        <div className="flex items-center justify-between px-4 py-2 rounded-2xl glass-elevated border border-accent-lime/40 text-xs text-text-primary mb-2 shadow-sm animate-in fade-in duration-200">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-accent-lime shrink-0" />
            <span className="font-medium text-text-secondary">
              {t('guest_limit_composer_placeholder') || 'Trial limit reached (3/3) · Sign in to continue asking questions'}
            </span>
          </div>
          {onOpenAuthModal && (
            <button
              type="button"
              id="composerGuestSignInBtn"
              onClick={onOpenAuthModal}
              className="font-bold text-accent-lime hover:underline ml-2 shrink-0 flex items-center gap-1"
            >
              <span>{t('auth_sign_in') || 'Sign In'}</span>
              <span>→</span>
            </button>
          )}
        </div>
      )}

      {/* Main Composer Capsule */}
      <div className={`composer-capsule relative glass-panel rounded-3xl border border-border-subtle p-2 shadow-glass-lg ${
        isEffectivelyDisabled
          ? 'opacity-80'
          : 'focus-within:border-accent-lime/60 focus-within:ring-2 focus-within:ring-accent-lime/25 shadow-glass-elevated'
      } transition-all duration-200`}>
        {/* Attached Document Pill Tray */}
        {attachedFile && (
          <div className="flex items-center justify-between px-3 py-1.5 mb-1.5 mx-1 rounded-2xl bg-black/10 dark:bg-white/[0.04] border border-accent-lime/30 text-xs animate-in fade-in duration-150">
            <div className="flex items-center gap-2 truncate">
              <FileText className="w-4 h-4 text-accent-lime shrink-0" />
              <span className="font-semibold text-text-primary truncate max-w-[200px] sm:max-w-md">
                {attachedFile.name}
              </span>
              <span className="text-[10px] font-mono text-text-muted shrink-0">
                ({attachedFile.size})
              </span>
            </div>
            <button
              type="button"
              onClick={handleRemoveFile}
              className="p-1 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 text-text-muted hover:text-red-400 transition-colors ml-2"
              title="Remove attachment"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex items-end gap-2">
          {/* Attachment Paperclip Button */}
          <button
            type="button"
            onClick={handlePaperclipClick}
            disabled={isEffectivelyDisabled}
            className={`p-2.5 rounded-2xl transition-all shrink-0 cursor-pointer active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed ${
              attachedFile
                ? 'bg-accent-lime/20 text-accent-lime border border-accent-lime/50 shadow-xs'
                : 'glass-subtle hover:bg-black/05 dark:hover:bg-white/10 text-text-muted hover:text-text-primary hover:border-accent-lime/30'
            }`}
            title={attachedFile ? `Attached: ${attachedFile.name}` : (t('chat_attach_file') || 'Attach document')}
          >
            <Paperclip className="w-4 h-4" />
          </button>

          {/* Multiline Textarea */}
          <textarea
            id="questionInput"
            ref={textareaRef}
            rows={1}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isEffectivelyDisabled}
            placeholder={
              isGuestQuotaReached
                ? (t('guest_limit_composer_placeholder') || 'Trial limit reached (3/3) · Sign in to continue asking questions')
                : (isListening ? (t('chat_listening') || 'Listening... Speak now') : (t('chat_input_placeholder') || 'Type your question here...'))
            }
            className="flex-1 bg-transparent border-none outline-none resize-none py-2 px-1 text-sm text-text-primary placeholder:text-text-muted leading-relaxed max-h-40 overflow-y-auto disabled:cursor-not-allowed"
          />

          {/* Mini Waveform Bars beside Mic when Recording */}
          {isListening && (
            <div id="composerLiveWaveform" className="flex items-center gap-0.5 px-2 py-2 rounded-2xl bg-red-500/10 border border-red-500/30 h-10 shrink-0">
              <span className="w-1 rounded-full bg-red-500 animate-wave-1" />
              <span className="w-1 rounded-full bg-red-400 animate-wave-2" />
              <span className="w-1 rounded-full bg-red-500 animate-wave-3" />
              <span className="w-1 rounded-full bg-red-400 animate-wave-4" />
              <span className="w-1 rounded-full bg-red-500 animate-wave-5" />
            </div>
          )}

          {/* Microphone Voice Button */}
          <button
            id="micBtn"
            type="button"
            onClick={handleToggleVoice}
            disabled={isEffectivelyDisabled}
            className={`p-2.5 rounded-2xl transition-all shrink-0 cursor-pointer active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed ${
              isListening
                ? 'bg-red-500/20 text-red-500 border border-red-500/50 ring-2 ring-red-500/30 animate-pulse'
                : 'glass-subtle hover:bg-black/05 dark:hover:bg-white/10 text-text-muted hover:text-text-primary hover:border-accent-lime/30'
            }`}
            title={isListening ? (t('chat_stop_listening') || 'Stop listening') : (t('chat_voice') || 'Voice input')}
          >
            {isListening ? <MicOff className="w-4 h-4 text-red-500" /> : <Mic className="w-4 h-4" />}
          </button>

          {/* Stop / Send Button */}
          {isStreaming ? (
            <button
              id="stopBtn"
              type="button"
              onClick={onStop}
              className="w-10 h-10 rounded-2xl bg-red-500/20 border border-red-500/40 text-red-500 hover:bg-red-500/30 cursor-pointer active:scale-95 flex items-center justify-center transition-all shrink-0"
              title={t('chat_stop') || 'Stop generation'}
            >
              <Square className="w-4 h-4 fill-current" />
            </button>
          ) : null}

          {/* Permanent Send Button */}
          <button
            id="sendBtn"
            type="submit"
            disabled={isStreaming || isEffectivelyDisabled || (!question.trim() && !attachedFile)}
            style={isStreaming ? { display: 'none' } : undefined}
            className="w-10 h-10 rounded-2xl btn-lime-glass flex items-center justify-center transition-all cursor-pointer active:scale-95 hover:scale-105 disabled:opacity-40 disabled:cursor-not-allowed shrink-0 shadow-sm"
            title="Send message (Enter)"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>

      {/* Sub-composer Hint */}
      <div className="text-center mt-2 text-[11px] text-text-muted">
        {t('chat_hint') || 'Enter sends · Shift+Enter adds a newline · grounded in IndicQA + IndicCorp v2 corpus'}
      </div>
    </div>
  );
};

export default ChatComposer;
