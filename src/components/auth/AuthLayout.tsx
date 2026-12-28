import { ReactNode, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Language } from '../../types';
import { AuthStrings } from '../../i18n/authTranslations';
import { BrandMark } from './BrandMark';

interface AuthLayoutProps {
  strings: AuthStrings;
  language: Language;
  onToggleLanguage: () => void;
  children: ReactNode;
}

const AUTH_IMAGE = '/src/assets/images/hero_paddy_field_1798466090185.jpg';

export function AuthLayout({
  strings,
  language,
  onToggleLanguage,
  children,
}: AuthLayoutProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const [pointerOffset, setPointerOffset] = useState({ x: 0, y: 0 });
  const [prefersReduced, setPrefersReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReduced(mq.matches);
    const listener = (e: MediaQueryListEvent) => setPrefersReduced(e.matches);
    mq.addEventListener('change', listener);
    return () => mq.removeEventListener('change', listener);
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (prefersReduced) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width - 0.5;
    const relY = (e.clientY - rect.top) / rect.height - 0.5;
    setPointerOffset({
      x: Number((-relX * 14).toFixed(2)),
      y: Number((-relY * 14).toFixed(2)),
    });
  };

  const handleMouseLeave = () => {
    setPointerOffset({ x: 0, y: 0 });
  };

  return (
    <div className="min-h-screen w-full bg-[#F8F8F4] text-[#202820] lg:grid lg:grid-cols-[52%_48%]">
      {/* Left 52% Panel — Editorial Indian Farming Photography */}
      <aside
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className="relative hidden lg:flex flex-col justify-between min-h-screen overflow-hidden bg-[#1D3C2B] text-white"
      >
        {!imageFailed && (
          <motion.div
            animate={
              prefersReduced
                ? { scale: 1.04 }
                : {
                    x: pointerOffset.x,
                    y: pointerOffset.y,
                    scale: 1.08,
                  }
            }
            transition={{ type: 'spring', stiffness: 45, damping: 24, mass: 1 }}
            className="absolute inset-0 will-change-transform"
          >
            <img
              src={AUTH_IMAGE}
              alt={strings.leftPanel.imageAlt}
              referrerPolicy="no-referrer"
              onError={() => setImageFailed(true)}
              className="w-full h-full object-cover object-center"
            />
          </motion.div>
        )}

        {/* Measured contrast scrim for crisp WCAG AA legibility */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#11261B]/90 via-[#163022]/42 to-[#163022]/32"
        />

        {/* Subtle botanical line texture */}
        <svg
          aria-hidden="true"
          viewBox="0 0 600 600"
          fill="none"
          className="absolute -right-24 top-1/4 w-[420px] h-[420px] text-white/[0.08] pointer-events-none"
        >
          <path
            d="M80 520C180 390 290 260 520 80"
            stroke="currentColor"
            strokeWidth="1.2"
          />
          <path
            d="M230 355C230 270 300 215 390 215"
            stroke="currentColor"
            strokeWidth="1"
          />
          <path
            d="M295 280C215 280 160 220 160 130"
            stroke="currentColor"
            strokeWidth="1"
          />
          <circle cx="520" cy="80" r="3" fill="currentColor" />
        </svg>

        {/* Top Brand Identity */}
        <div className="relative z-10 px-12 pt-11 flex items-center gap-2.5">
          <BrandMark className="w-6 h-6 text-[#D5A85C]" />
          <span className="font-display text-xl font-semibold tracking-tight whitespace-nowrap">
            {strings.brand}
          </span>
        </div>

        {/* Bottom Editorial Statement */}
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 px-12 pb-12 max-w-[560px] space-y-5"
        >
          <div className="w-10 h-[1px] bg-[#D5A85C]/80" aria-hidden="true" />
          <h1 className="font-display text-[clamp(2rem,3vw,2.75rem)] leading-[1.15] font-semibold tracking-tight text-white">
            {strings.leftPanel.headline}
          </h1>
          <p className="text-[15px] leading-relaxed text-white/85 max-w-[46ch]">
            {strings.leftPanel.description}
          </p>
          <p className="pt-3 text-xs tracking-wide text-[#E7CFA2]">
            {strings.leftPanel.tagline}
          </p>
        </motion.div>
      </aside>

      {/* Right 48% Panel — Minimalist Authentication Surface */}
      <main className="min-h-screen flex flex-col bg-[#F8F8F4]">
        {/* Mobile visual header strip */}
        <div className="lg:hidden relative h-40 overflow-hidden bg-[#1D3C2B] text-white flex flex-col justify-end px-6 pb-5">
          {!imageFailed && (
            <img
              src={AUTH_IMAGE}
              alt={strings.leftPanel.imageAlt}
              referrerPolicy="no-referrer"
              onError={() => setImageFailed(true)}
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
          )}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#11261B]/90 via-[#163022]/55 to-[#163022]/25"
          />
          <div className="relative z-10 space-y-1">
            <p className="text-xs text-[#E7CFA2]">{strings.leftPanel.tagline}</p>
            <p className="font-display text-xl font-semibold leading-snug">
              {strings.leftPanel.headline}
            </p>
          </div>
        </div>

        {/* Top Bar inside Right Panel */}
        <div className="px-6 sm:px-10 pt-6 pb-2 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-[#234B36]">
            <BrandMark className="w-5 h-5" />
            <span className="font-display text-base font-semibold tracking-tight whitespace-nowrap">
              {strings.brand}
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleLanguage}
            aria-label={
              language === 'en'
                ? 'Switch language to Telugu'
                : 'Switch language to English'
            }
            className="min-h-[38px] px-3.5 py-1.5 text-xs font-medium text-[#234B36] bg-[#FFFFFF] border border-[#DCE0D5] rounded-lg hover:bg-[#EFF1EA] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            {strings.switchLangLabel}
          </button>
        </div>

        {/* Centered Form Viewport */}
        <div className="flex-1 flex items-center justify-center px-6 sm:px-10 py-8 sm:py-10">
          <div className="w-full max-w-[420px]">{children}</div>
        </div>

        {/* Quiet Bottom Footer */}
        <footer className="px-6 sm:px-10 py-5 text-center lg:text-left text-xs text-[#565E55]">
          {strings.onboardingGate.footerNote}
        </footer>
      </main>
    </div>
  );
}
