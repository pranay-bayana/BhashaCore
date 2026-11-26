import React, { useEffect, useState } from 'react';
import { useLanguage } from '@/localization/LanguageContext';

interface AIThinkingOrbProps {
  status?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const AIThinkingOrb: React.FC<AIThinkingOrbProps> = ({
  status,
  size = 'md',
  className = '',
}) => {
  const { t } = useLanguage();
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      setReducedMotion(mediaQuery.matches);

      const handleChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
      mediaQuery.addEventListener('change', handleChange);
      return () => mediaQuery.removeEventListener('change', handleChange);
    }
  }, []);

  const displayStatus = status || t('status_thinking') || t('thinking_label') || 'Thinking...';
  const ariaLabel = t('ai_thinking_aria') || 'BhashaCore AI is thinking and processing your question';

  // Sizing configurations
  const dimensions = {
    sm: { container: 'w-28 h-28', scene: 'w-24 h-24', core: 'w-8 h-8', r1: 80, r2: 68, r3: 56, r4: 90 },
    md: { container: 'w-36 h-36', scene: 'w-32 h-32', core: 'w-11 h-11', r1: 112, r2: 96, r3: 80, r4: 124 },
    lg: { container: 'w-44 h-44', scene: 'w-40 h-40', core: 'w-14 h-14', r1: 138, r2: 118, r3: 98, r4: 152 },
  }[size];

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={ariaLabel}
      className={`relative flex flex-col items-center justify-center py-4 px-2 my-1 select-none transition-opacity duration-300 animate-fadeIn ${className}`}
    >
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: scale(0.96); }
          to { opacity: 1; transform: scale(1); }
        }
        @keyframes orbSpinCw {
          0% { transform: rotateZ(0deg); }
          100% { transform: rotateZ(360deg); }
        }
        @keyframes orbSpinCcw {
          0% { transform: rotateZ(360deg); }
          100% { transform: rotateZ(0deg); }
        }
        @keyframes orbCoreBreathe {
          0%, 100% {
            transform: translate(-50%, -50%) scale(1);
            filter: drop-shadow(0 0 16px rgba(183, 255, 114, 0.7)) brightness(1);
          }
          50% {
            transform: translate(-50%, -50%) scale(1.08);
            filter: drop-shadow(0 0 26px rgba(54, 214, 154, 0.95)) brightness(1.15);
          }
        }
        @keyframes orbEnergyWave {
          0% {
            transform: translate(-50%, -50%) scale(0.65);
            opacity: 0.8;
          }
          100% {
            transform: translate(-50%, -50%) scale(1.6);
            opacity: 0;
          }
        }
        @keyframes orbShimmerText {
          0%, 100% { opacity: 0.85; }
          50% { opacity: 1; }
        }
        .bhasha-3d-stage {
          perspective: 850px;
          perspective-origin: center center;
          transform-style: preserve-3d;
        }
        .bhasha-3d-world {
          transform-style: preserve-3d;
          transform: rotateX(16deg) rotateY(-10deg);
        }
        .bhasha-reduced-motion * {
          animation: none !important;
        }
      `}</style>

      {/* Atmospheric Ambient Glow Background */}
      <div
        className="absolute inset-0 pointer-events-none flex items-center justify-center"
        aria-hidden="true"
      >
        <div
          className="w-48 h-48 rounded-full blur-2xl opacity-40 transition-all duration-700"
          style={{
            background: 'radial-gradient(circle, rgba(183, 255, 114, 0.22) 0%, rgba(54, 214, 154, 0.1) 45%, transparent 70%)',
          }}
        />
      </div>

      {/* 3D Perspective Stage */}
      <div
        className={`bhasha-3d-stage relative ${dimensions.container} flex items-center justify-center ${
          reducedMotion ? 'bhasha-reduced-motion' : ''
        }`}
        aria-hidden="true"
      >
        <div className={`bhasha-3d-world relative ${dimensions.scene} flex items-center justify-center`}>

          {/* Energy Wave Ring 1 */}
          <div
            className="absolute rounded-full border border-accent-lime/30 pointer-events-none"
            style={{
              width: `${dimensions.r2}px`,
              height: `${dimensions.r2}px`,
              left: '50%',
              top: '50%',
              animation: reducedMotion ? 'none' : 'orbEnergyWave 3s cubic-bezier(0.1, 0.4, 0.6, 1) infinite',
            }}
          />

          {/* Energy Wave Ring 2 (Staggered) */}
          <div
            className="absolute rounded-full border border-accent-emerald/25 pointer-events-none"
            style={{
              width: `${dimensions.r2}px`,
              height: `${dimensions.r2}px`,
              left: '50%',
              top: '50%',
              animation: reducedMotion ? 'none' : 'orbEnergyWave 3s cubic-bezier(0.1, 0.4, 0.6, 1) infinite 1.5s',
            }}
          />

          {/* ========================================================
              Orbital Ring 4: Outer Equatorial Cyan Halo
              ======================================================== */}
          <div
            className="absolute"
            style={{
              width: `${dimensions.r4}px`,
              height: `${dimensions.r4}px`,
              transformStyle: 'preserve-3d',
              transform: 'rotateX(82deg) rotateZ(35deg)',
            }}
          >
            <div
              className="relative w-full h-full rounded-full"
              style={{
                border: '1px solid rgba(56, 189, 248, 0.3)',
                boxShadow: '0 0 10px rgba(56, 189, 248, 0.15)',
                transformStyle: 'preserve-3d',
                animation: reducedMotion ? 'none' : 'orbSpinCcw 13s linear infinite',
              }}
            >
              {/* Cyan Energy Node */}
              <div
                className="absolute w-2 h-2 rounded-full"
                style={{
                  top: '0%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  background: '#FFFFFF',
                  boxShadow: '0 0 8px #38BDF8, 0 0 16px #0284C7',
                }}
              />
            </div>
          </div>

          {/* ========================================================
              Orbital Ring 1: Primary Tilted Inclined Orbit (Lime)
              ======================================================== */}
          <div
            className="absolute"
            style={{
              width: `${dimensions.r1}px`,
              height: `${dimensions.r1}px`,
              transformStyle: 'preserve-3d',
              transform: 'rotateX(68deg) rotateY(22deg)',
            }}
          >
            <div
              className="relative w-full h-full rounded-full"
              style={{
                border: '1.5px solid rgba(183, 255, 114, 0.6)',
                boxShadow: '0 0 10px rgba(183, 255, 114, 0.35)',
                transformStyle: 'preserve-3d',
                animation: reducedMotion ? 'none' : 'orbSpinCw 8.5s linear infinite',
              }}
            >
              {/* Primary Node 1 (0 deg) */}
              <div
                className="absolute w-2.5 h-2.5 rounded-full"
                style={{
                  top: '0%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  background: '#FFFFFF',
                  boxShadow: '0 0 10px #B7FF72, 0 0 20px #36D69A',
                }}
              />
              {/* Counter Node 2 (180 deg) */}
              <div
                className="absolute w-2 h-2 rounded-full"
                style={{
                  bottom: '0%',
                  left: '50%',
                  transform: 'translate(-50%, 50%)',
                  background: '#B7FF72',
                  boxShadow: '0 0 8px #36D69A, 0 0 14px #10B981',
                }}
              />
            </div>
          </div>

          {/* ========================================================
              Orbital Ring 2: Counter-Rotating Orthogonal Orbit (Teal)
              ======================================================== */}
          <div
            className="absolute"
            style={{
              width: `${dimensions.r2}px`,
              height: `${dimensions.r2}px`,
              transformStyle: 'preserve-3d',
              transform: 'rotateX(58deg) rotateY(-40deg)',
            }}
          >
            <div
              className="relative w-full h-full rounded-full"
              style={{
                border: '1.5px solid rgba(54, 214, 154, 0.55)',
                boxShadow: '0 0 8px rgba(54, 214, 154, 0.3)',
                transformStyle: 'preserve-3d',
                animation: reducedMotion ? 'none' : 'orbSpinCcw 6.8s linear infinite',
              }}
            >
              {/* Node A (90 deg) */}
              <div
                className="absolute w-2 h-2 rounded-full"
                style={{
                  top: '50%',
                  right: '0%',
                  transform: 'translate(50%, -50%)',
                  background: '#FFFFFF',
                  boxShadow: '0 0 10px #36D69A, 0 0 18px #10B981',
                }}
              />
              {/* Node B (270 deg) */}
              <div
                className="absolute w-1.5 h-1.5 rounded-full"
                style={{
                  top: '50%',
                  left: '0%',
                  transform: 'translate(-50%, -50%)',
                  background: '#36D69A',
                  boxShadow: '0 0 6px #B7FF72',
                }}
              />
            </div>
          </div>

          {/* ========================================================
              Orbital Ring 3: Steep Transverse Orbit (Dashed Core)
              ======================================================== */}
          <div
            className="absolute"
            style={{
              width: `${dimensions.r3}px`,
              height: `${dimensions.r3}px`,
              transformStyle: 'preserve-3d',
              transform: 'rotateX(28deg) rotateY(65deg)',
            }}
          >
            <div
              className="relative w-full h-full rounded-full"
              style={{
                border: '1px dashed rgba(183, 255, 114, 0.65)',
                boxShadow: '0 0 8px rgba(183, 255, 114, 0.25)',
                transformStyle: 'preserve-3d',
                animation: reducedMotion ? 'none' : 'orbSpinCw 5.2s linear infinite',
              }}
            >
              {/* Fast Transverse Node */}
              <div
                className="absolute w-2 h-2 rounded-full"
                style={{
                  top: '0%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  background: '#FFFFFF',
                  boxShadow: '0 0 10px #B7FF72, 0 0 18px #38BDF8',
                }}
              />
            </div>
          </div>

          {/* ========================================================
              Central Luminous Spherical Core
              ======================================================== */}
          <div
            className="absolute rounded-full pointer-events-none"
            style={{
              width: `${dimensions.core.split(' ')[0].replace('w-', '') === '8' ? 32 : dimensions.core.split(' ')[0].replace('w-', '') === '11' ? 44 : 56}px`,
              height: `${dimensions.core.split(' ')[0].replace('w-', '') === '8' ? 32 : dimensions.core.split(' ')[0].replace('w-', '') === '11' ? 44 : 56}px`,
              left: '50%',
              top: '50%',
              transform: 'translate(-50%, -50%)',
              background: 'radial-gradient(circle at 32% 30%, #FFFFFF 0%, #E8FFA6 16%, #B7FF72 40%, #36D69A 72%, #064E3B 100%)',
              boxShadow: `
                0 0 24px rgba(183, 255, 114, 0.75),
                0 0 44px rgba(54, 214, 154, 0.45),
                inset -3px -3px 8px rgba(6, 78, 59, 0.7),
                inset 2px 2px 6px rgba(255, 255, 255, 0.9)
              `,
              animation: reducedMotion ? 'none' : 'orbCoreBreathe 3.2s ease-in-out infinite',
            }}
          >
            {/* Core Volumetric Specular Glint */}
            <div
              className="absolute w-3 h-3 rounded-full opacity-90"
              style={{
                top: '18%',
                left: '20%',
                background: 'radial-gradient(circle, #FFFFFF 30%, rgba(255,255,255,0) 80%)',
              }}
            />
          </div>

        </div>
      </div>

      {/* Stage-Aware Status Label & Indicator */}
      <div
        className="mt-2.5 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/40 dark:bg-black/50 border border-white/10 dark:border-white/[0.08] backdrop-blur-md shadow-glass-sm max-w-[90%] sm:max-w-md transition-all duration-300"
      >
        <span className="relative flex h-2 w-2 flex-shrink-0">
          <span
            className={`absolute inline-flex h-full w-full rounded-full bg-accent-lime ${
              reducedMotion ? 'opacity-80' : 'animate-ping opacity-75'
            }`}
          />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-accent-lime shadow-[0_0_8px_#B7FF72]" />
        </span>

        <span
          className="text-xs font-semibold tracking-wide text-text-primary truncate"
          style={{
            animation: reducedMotion ? 'none' : 'orbShimmerText 2s ease-in-out infinite',
          }}
        >
          {displayStatus}
        </span>
      </div>
    </div>
  );
};

export default AIThinkingOrb;
