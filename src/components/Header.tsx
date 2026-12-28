import { CloudSun, FolderLock, Home, ScanLine, Sprout } from 'lucide-react';
import { AppView, Language } from '../types';
import { TranslationDict } from '../i18n/translations';

interface HeaderProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  language: Language;
  onToggleLanguage: () => void;
  t: TranslationDict;
}

export function Header({
  activeView,
  onNavigate,
  language,
  onToggleLanguage,
  t,
}: HeaderProps) {
  const navItems: { id: AppView; label: string; icon: typeof Home }[] = [
    { id: 'home', label: t.nav.home, icon: Home },
    { id: 'inspect', label: t.nav.inspect, icon: ScanLine },
    { id: 'weather', label: t.nav.weather, icon: CloudSun },
    { id: 'guide', label: t.nav.guide, icon: Sprout },
    { id: 'records', label: t.nav.records, icon: FolderLock },
  ];

  return (
    <>
      {/* Desktop & Mobile Top Bar: strict 3-zone contract */}
      <header className="sticky top-0 z-30 bg-[#F8F8F4]/95 backdrop-blur-md border-b border-[#E8EAE3]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-14 md:h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line brand wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="font-display text-lg sm:text-xl font-semibold tracking-tight text-[#234B36] whitespace-nowrap shrink-0 cursor-pointer hover:opacity-85 transition-opacity"
          >
            {t.brand}
          </button>

          {/* Zone 2: Clean single-line text navigation links (desktop) */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#565E55]"
          >
            {navItems.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    isActive
                      ? 'text-[#234B36]'
                      : 'text-[#565E55] hover:text-[#202820]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 right-0 -bottom-[2px] h-[2px] bg-[#234B36]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary language switch action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onToggleLanguage}
              aria-label={
                language === 'en'
                  ? 'Switch language to Telugu'
                  : 'Switch language to English'
              }
              className="min-h-[38px] md:min-h-[40px] px-4 py-1.5 text-sm font-medium text-[#234B36] border border-[#D4D9CD] bg-[#FFFFFF] rounded-lg hover:bg-[#EFF1EA] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.langToggleLabel}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Tab Navigation (compact 56px height to respect mobile sticky budget) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#F8F8F4]/95 backdrop-blur-md border-t border-[#E8EAE3] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-5 h-14 items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex flex-col items-center justify-center h-full min-w-[44px] px-1 transition-colors cursor-pointer ${
                  isActive ? 'text-[#234B36]' : 'text-[#565E55]'
                }`}
              >
                <Icon className="w-[19px] h-[19px]" strokeWidth={isActive ? 2.1 : 1.7} />
                <span className="text-[10px] font-medium mt-0.5 truncate max-w-full leading-tight">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
