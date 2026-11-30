import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Download, Globe, Sparkles, Volume2, ShieldCheck, CheckCircle2, ArrowRight } from 'lucide-react';
import { useLanguage } from '@/localization/LanguageContext';

interface ExtensionModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ExtensionModal: React.FC<ExtensionModalProps> = ({ isOpen, onClose }) => {
  const { t } = useLanguage();

  // Close on Escape key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleDownload = () => {
    // Triggers direct browser download of the packaged zip
    window.location.href = '/api/extension/download';
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-[#091210] border border-accent-lime/40 shadow-[0_24px_64px_rgba(0,0,0,0.8),0_0_32px_rgba(183,255,114,0.15)] text-text-primary p-6 sm:p-8 animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Ambient Top Glow */}
        <div className="absolute -top-20 -right-20 w-64 h-64 bg-accent-lime/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 -left-20 w-64 h-64 bg-accent-emerald/15 rounded-full blur-3xl pointer-events-none" />

        {/* Modal Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-xl text-text-muted hover:text-text-primary hover:bg-white/[0.08] transition-colors cursor-pointer"
          aria-label="Close dialog"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header Branding */}
        <div className="flex items-center gap-3.5 mb-5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#B7FF72] to-[#36D69A] flex items-center justify-center text-[#050706] font-extrabold text-xl shadow-[0_0_20px_rgba(183,255,114,0.4)] shrink-0">
            B
          </div>
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-accent-lime/10 text-accent-lime border border-accent-lime/30 text-[10px] font-bold uppercase tracking-wider mb-1">
              <Sparkles className="w-3 h-3" />
              <span>{t('extension_badge') || 'Chrome Manifest V3 Extension'}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary">
              {t('extension_modal_title') || 'BhashaCore Web Translator'}
            </h2>
          </div>
        </div>

        <p className="text-xs sm:text-sm text-text-secondary leading-relaxed mb-6">
          {t('extension_modal_desc') ||
            'Translate any website on the internet (Wikipedia, government portals, news, and research articles) into 6 Indian languages with real-time DOM translation, selection lookup, and audio pronunciation.'}
        </p>

        {/* Key Feature Highlights */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
          <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-border-subtle flex items-start gap-3">
            <Globe className="w-4 h-4 text-accent-lime shrink-0 mt-0.5" />
            <div className="text-xs">
              <span className="font-semibold text-text-primary block">
                {t('extension_feat_universal') || 'Universal Web Support'}
              </span>
              <span className="text-text-muted text-[11px]">
                Translates visible text on any website while preserving styling and formatting.
              </span>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-border-subtle flex items-start gap-3">
            <Sparkles className="w-4 h-4 text-accent-emerald shrink-0 mt-0.5" />
            <div className="text-xs">
              <span className="font-semibold text-text-primary block">
                {t('extension_feat_selection') || 'Selection Quick-Translate'}
              </span>
              <span className="text-text-muted text-[11px]">
                Highlight words or sentences anywhere for an instant translation bubble.
              </span>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-border-subtle flex items-start gap-3">
            <Volume2 className="w-4 h-4 text-accent-lime shrink-0 mt-0.5" />
            <div className="text-xs">
              <span className="font-semibold text-text-primary block">
                {t('extension_feat_audio') || 'Speech & Pronunciation (TTS)'}
              </span>
              <span className="text-text-muted text-[11px]">
                Listen to translated sentences in native Indic speech accents.
              </span>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-border-subtle flex items-start gap-3">
            <ShieldCheck className="w-4 h-4 text-accent-emerald shrink-0 mt-0.5" />
            <div className="text-xs">
              <span className="font-semibold text-text-primary block">
                {t('extension_feat_safe') || 'Privacy & 1-Click Restore'}
              </span>
              <span className="text-text-muted text-[11px]">
                Zero secret exposure; hover to view originals and restore anytime.
              </span>
            </div>
          </div>
        </div>

        {/* 3-Step Setup Instructions */}
        <div className="rounded-2xl p-4 bg-black/40 border border-border-subtle text-xs space-y-2.5 mb-6">
          <div className="font-semibold text-accent-lime text-[11px] uppercase tracking-wider flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{t('extension_install_steps') || 'Quick 3-Step Installation'}</span>
          </div>
          <ol className="list-decimal list-inside space-y-1.5 text-text-secondary text-[11px] leading-relaxed">
            <li>
              Click <strong className="text-text-primary">Download Extension (.zip)</strong> below and unzip the archive.
            </li>
            <li>
              In Chrome / Brave / Edge, visit <code className="px-1.5 py-0.5 rounded bg-white/[0.08] text-accent-lime">chrome://extensions</code> and turn on <strong className="text-text-primary">Developer mode</strong> (top-right).
            </li>
            <li>
              Click <strong className="text-text-primary">Load unpacked</strong> and select the unzipped folder. That is it!
            </li>
          </ol>
        </div>

        {/* Footer CTAs */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
          {/* 6 Supported Languages Chips */}
          <div className="flex items-center gap-1.5 text-[10px] text-text-muted font-medium">
            <span>Supported:</span>
            <span className="text-accent-lime">हिन्दी</span> ·
            <span className="text-accent-lime">తెలుగు</span> ·
            <span className="text-accent-lime">தமிழ்</span> ·
            <span className="text-accent-lime">ಕನ್ನಡ</span> ·
            <span className="text-accent-lime">മലയാളം</span> ·
            <span>English</span>
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={handleDownload}
              className="w-full sm:w-auto px-5 py-2.5 rounded-2xl btn-lime-glass flex items-center justify-center gap-2 text-xs font-bold shadow-md cursor-pointer active:scale-95 hover:scale-105 transition-all text-[#050706]"
            >
              <Download className="w-4 h-4" />
              <span>{t('download_extension_btn') || 'Download Extension (.zip)'}</span>
              <ArrowRight className="w-3.5 h-3.5 ml-0.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
};
