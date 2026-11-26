import React, { useEffect, useRef, useState } from 'react';
import { useLanguage } from '@/localization/LanguageContext';
import { LanguageCode } from '@/types/api';
import { Sparkles, CheckCircle2 } from 'lucide-react';

interface WelcomeCelebrationProps {
  userName?: string;
  onComplete: () => void;
  durationMs?: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  shape: 'square' | 'circle' | 'sparkle' | 'strip';
  rotation: number;
  vRot: number;
  wobble: number;
  wobbleSpeed: number;
  opacity: number;
}

const PALETTE = [
  '#B7FF72', // BhashaCore Mint Lime
  '#36D69A', // Emerald Teal
  '#38BDF8', // Luminous Cyan
  '#60A5FA', // Soft Sky Blue
  '#A78BFA', // Subtle Lavender
  '#C084FC', // Soft Violet
  '#F472B6', // Rose Accent
];

export const WelcomeCelebration: React.FC<WelcomeCelebrationProps> = ({
  userName,
  onComplete,
  durationMs = 3000,
}) => {
  const { language } = useLanguage();
  const currentLang = language as LanguageCode;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [fadingOut, setFadingOut] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  // Check reduced-motion preference on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      setPrefersReducedMotion(mediaQuery.matches);
    }
  }, []);

  // Timer to initiate fade-out and trigger onComplete
  useEffect(() => {
    const fadeTimer = setTimeout(() => {
      setFadingOut(true);
    }, durationMs - 500);

    const completeTimer = setTimeout(() => {
      onComplete();
    }, durationMs);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(completeTimer);
    };
  }, [durationMs, onComplete]);

  // Canvas particle animation
  useEffect(() => {
    if (prefersReducedMotion) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    const isMobile = width < 640;
    const particleCount = isMobile ? 38 : 75;
    const particles: Particle[] = [];

    // Initialize particles originating from bottom left and right or mid-height
    for (let i = 0; i < particleCount; i++) {
      const fromLeft = i % 2 === 0;
      const originX = fromLeft ? width * 0.15 + (Math.random() * width * 0.1) : width * 0.85 - (Math.random() * width * 0.1);
      const originY = height * 0.75 + Math.random() * 100;
      
      const angle = fromLeft
        ? -Math.PI / 3 + (Math.random() * Math.PI) / 4 // Launch up and right
        : (-2 * Math.PI) / 3 - (Math.random() * Math.PI) / 4; // Launch up and left

      const speed = isMobile ? 8 + Math.random() * 7 : 11 + Math.random() * 10;

      const shapes: Particle['shape'][] = ['square', 'circle', 'sparkle', 'strip'];
      const shape = shapes[Math.floor(Math.random() * shapes.length)];

      particles.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: shape === 'strip' ? (isMobile ? 8 : 12) : (isMobile ? 4 + Math.random() * 4 : 5 + Math.random() * 6),
        color: PALETTE[Math.floor(Math.random() * PALETTE.length)],
        shape,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.12,
        wobble: Math.random() * Math.PI * 2,
        wobbleSpeed: 0.05 + Math.random() * 0.08,
        opacity: 1,
      });
    }

    const startTime = performance.now();

    const render = (now: number) => {
      const elapsed = now - startTime;
      ctx.clearRect(0, 0, width, height);

      const fadeProgress = elapsed > durationMs - 600 ? 1 - (elapsed - (durationMs - 600)) / 600 : 1;
      const globalAlpha = Math.max(0, Math.min(1, fadeProgress));

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        // Apply physics
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.28; // Gravity
        p.vx *= 0.985; // Air drag
        p.vy *= 0.985;
        p.rotation += p.vRot;
        p.wobble += p.wobbleSpeed;
        p.x += Math.sin(p.wobble) * 0.8; // Gentle flutter

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.globalAlpha = p.opacity * globalAlpha;
        ctx.fillStyle = p.color;

        if (p.shape === 'square') {
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
        } else if (p.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === 'strip') {
          ctx.fillRect(-p.size / 4, -p.size, p.size / 2, p.size * 1.5);
        } else if (p.shape === 'sparkle') {
          // 4-point diamond sparkle
          ctx.beginPath();
          ctx.moveTo(0, -p.size);
          ctx.lineTo(p.size * 0.35, -p.size * 0.35);
          ctx.lineTo(p.size, 0);
          ctx.lineTo(p.size * 0.35, p.size * 0.35);
          ctx.lineTo(0, p.size);
          ctx.lineTo(-p.size * 0.35, p.size * 0.35);
          ctx.lineTo(-p.size, 0);
          ctx.lineTo(-p.size * 0.35, -p.size * 0.35);
          ctx.closePath();
          ctx.fill();
        }

        ctx.restore();
      }

      if (elapsed < durationMs) {
        animId = requestAnimationFrame(render);
      }
    };

    animId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
    };
  }, [prefersReducedMotion, durationMs]);

  // Localized Welcome Messages
  const welcomeTitles: Record<LanguageCode, string> = {
    en: userName ? `Welcome back to BhashaCore, ${userName}!` : 'Welcome back to BhashaCore!',
    hi: userName ? `भाषाकोर में आपका स्वागत है, ${userName}!` : 'भाषाकोर में आपका स्वागत है!',
    te: userName ? `భాషాకోర్‌కు తిరిగి స్వాగతం, ${userName}!` : 'భాషాకోర్‌కు తిరిగి స్వాగతం!',
    ta: userName ? `பாஷாகோருக்கு மீண்டும் நல்வரவு, ${userName}!` : 'பாஷாகோருக்கு மீண்டும் நல்வரவு!',
    kn: userName ? `ಭಾಷಾಕೋರ್‌ಗೆ ಸುಸ್ವಾಗತ, ${userName}!` : 'ಭಾಷಾಕೋರ್‌ಗೆ ಸುಸ್ವಾಗತ!',
    ml: userName ? `ഭാഷാകോറിലേക്ക് സ്വാഗതം, ${userName}!` : 'ഭാഷാകോറിലേക്ക് സ്വാഗതം!',
  };

  const welcomeSubtitles: Record<LanguageCode, string> = {
    en: 'Your multilingual AI assistant is ready.',
    hi: 'आपका बहुभाषी AI सहायक तैयार है।',
    te: 'మీ బహుభాషా AI అసిస్టెంట్ సిద్ధంగా ఉంది.',
    ta: 'உங்கள் பன்மொழி AI உதவியாளர் தயாராக உள்ளார்.',
    kn: 'ನಿಮ್ಮ ಬಹುಭಾಷಾ AI ಸಹಾಯಕ ಸಿದ್ಧವಾಗಿದೆ.',
    ml: 'നിങ്ങളുടെ ബഹുഭാഷാ AI അസിസ്റ്റന്റ് തയ്യാറാണ്.',
  };

  return (
    <div
      className={`fixed inset-0 z-50 pointer-events-none transition-opacity duration-500 ease-out ${
        fadingOut ? 'opacity-0' : 'opacity-100'
      }`}
      aria-live="polite"
      role="status"
    >
      {/* 1. Hardware Accelerated Particle Canvas */}
      {!prefersReducedMotion && (
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full pointer-events-none"
        />
      )}

      {/* 2. Soft Ambient Radial Glow Behind Toast */}
      <div className="absolute top-12 sm:top-16 left-1/2 -translate-x-1/2 w-80 sm:w-96 h-28 bg-gradient-to-r from-accent-lime/20 via-cyan-400/20 to-accent-emerald/20 blur-3xl rounded-full pointer-events-none" />

      {/* 3. Floating Glassmorphic Welcome Card */}
      <div className="absolute top-8 sm:top-12 left-1/2 -translate-x-1/2 w-[calc(100vw-32px)] sm:w-auto max-w-lg px-4 pointer-events-none">
        <div
          className={`flex items-center gap-3.5 px-4 sm:px-6 py-3.5 rounded-2xl bg-[#121619]/90 border border-accent-lime/40 backdrop-blur-xl shadow-[0_12px_40px_rgba(0,0,0,0.6),0_0_24px_rgba(183,255,114,0.18)] transition-all duration-300 ${
            prefersReducedMotion
              ? 'animate-in fade-in'
              : 'animate-in fade-in slide-in-from-top-4 zoom-in-95'
          }`}
        >
          {/* Pulsing Luminous Icon Badge */}
          <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-accent-lime/25 via-emerald-400/20 to-cyan-400/25 border border-accent-lime/50 text-accent-lime shrink-0 shadow-[0_0_12px_rgba(183,255,114,0.3)]">
            <Sparkles className="w-5 h-5 animate-pulse text-accent-lime" />
          </div>

          {/* Copy Area */}
          <div className="flex flex-col min-w-0 pr-1">
            <h4 className="text-xs sm:text-sm font-bold text-white tracking-tight truncate flex items-center gap-1.5">
              <span>{welcomeTitles[currentLang] || welcomeTitles.en}</span>
              <CheckCircle2 className="w-3.5 h-3.5 text-accent-lime inline-block shrink-0" />
            </h4>
            <p className="text-[11px] sm:text-xs text-text-secondary truncate mt-0.5 font-normal">
              {welcomeSubtitles[currentLang] || welcomeSubtitles.en}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

