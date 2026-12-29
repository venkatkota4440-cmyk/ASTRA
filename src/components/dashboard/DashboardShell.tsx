import { ReactNode, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  CloudSun,
  History,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  ScanLine,
  Settings,
  Sprout,
  Tractor,
  User,
  X,
} from 'lucide-react';
import { Language } from '../../types';
import { DashboardSection } from '../../types/dashboard';
import { FarmerProfile } from '../../types/onboarding';
import { DashboardStrings } from '../../i18n/dashboardTranslations';
import { FieldNote } from '../../lib/weatherCodes';
import { BrandMark } from '../auth/BrandMark';

interface DashboardShellProps {
  activeSection: DashboardSection;
  onSelectSection: (section: DashboardSection) => void;
  profile: FarmerProfile;
  language: Language;
  onLanguageChange: (lang: Language) => void;
  onLogout: () => Promise<void>;
  alerts: FieldNote[];
  strings: DashboardStrings;
  children: ReactNode;
}

export function DashboardShell({
  activeSection,
  onSelectSection,
  profile,
  language,
  onLanguageChange,
  onLogout,
  alerts,
  strings,
  children,
}: DashboardShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const navItems: { id: DashboardSection; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: strings.nav.overview, icon: LayoutDashboard },
    { id: 'farms', label: strings.nav.farms, icon: Tractor },
    { id: 'scanner', label: strings.nav.scanner, icon: ScanLine },
    { id: 'weather', label: strings.nav.weather, icon: CloudSun },
    { id: 'market', label: strings.nav.market, icon: IndianRupee },
    { id: 'recommendations', label: strings.nav.recommendations, icon: Sprout },
    { id: 'assistant', label: strings.nav.assistant, icon: MessageSquareText },
    { id: 'history', label: strings.nav.history, icon: History },
    { id: 'settings', label: strings.nav.settings, icon: Settings },
  ];

  const handleNav = (id: DashboardSection) => {
    onSelectSection(id);
    setDrawerOpen(false);
    setProfileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSignOut = async () => {
    setLoggingOut(true);
    try {
      await onLogout();
    } finally {
      setLoggingOut(false);
    }
  };

  const initials = (profile.full_name || profile.email || 'F')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#FFFFFF] border-r border-[#E8EAE3]">
      {/* Brand */}
      <div className="h-16 px-6 flex items-center justify-between border-b border-[#E8EAE3] shrink-0">
        <button
          type="button"
          onClick={() => handleNav('overview')}
          className="flex items-center gap-2.5 text-[#234B36] cursor-pointer whitespace-nowrap"
        >
          <BrandMark className="w-5 h-5" />
          <span className="font-display text-lg font-semibold tracking-tight">
            {strings.brand}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          aria-label={strings.topBar.closeMenu}
          className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center text-[#565E55] hover:text-[#202820] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Primary Sidebar Navigation */}
      <nav aria-label="Sidebar navigation" className="flex-1 overflow-y-auto px-3 py-5 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-lg flex items-center gap-3 text-sm font-medium transition-colors cursor-pointer text-left ${
                active
                  ? 'bg-[#EFF4F0] text-[#234B36]'
                  : 'text-[#565E55] hover:bg-[#F8F8F4] hover:text-[#202820]'
              }`}
            >
              <Icon
                className="w-[18px] h-[18px] shrink-0"
                strokeWidth={active ? 2.1 : 1.7}
              />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Sidebar Logout Footer */}
      <div className="p-3 border-t border-[#E8EAE3] shrink-0">
        <button
          type="button"
          onClick={handleSignOut}
          disabled={loggingOut}
          className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg flex items-center gap-3 text-sm font-medium text-[#565E55] hover:bg-[#FDF4F4] hover:text-[#8A2C2C] transition-colors cursor-pointer disabled:opacity-60"
        >
          <LogOut className="w-[18px] h-[18px] shrink-0" strokeWidth={1.7} />
          <span>{strings.nav.logout}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8F8F4] text-[#202820]">
      {/* Desktop Fixed Left Sidebar (250px) */}
      <aside className="hidden lg:block w-[250px] shrink-0 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Collapsible Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 bg-[#14231A]/40 backdrop-blur-[1px]"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 w-[264px] max-w-[82vw] h-full shadow-xl"
            >
              {SidebarContent}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Right Main Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Utility Header */}
        <header className="sticky top-0 z-30 h-16 bg-[#F8F8F4]/95 backdrop-blur-md border-b border-[#E8EAE3] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label={strings.topBar.openMenu}
              className="lg:hidden min-h-[42px] min-w-[42px] -ml-2 flex items-center justify-center rounded-lg text-[#202820] hover:bg-[#EFF1EA] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex lg:hidden items-center gap-2 text-[#234B36]">
              <BrandMark className="w-5 h-5" />
              <span className="font-display text-base font-semibold whitespace-nowrap">
                {strings.brand}
              </span>
            </div>
            <p className="hidden lg:block text-sm font-medium text-[#202820] truncate">
              {navItems.find((n) => n.id === activeSection)?.label}
            </p>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Language Switcher */}
            <button
              type="button"
              onClick={() => onLanguageChange(language === 'en' ? 'te' : 'en')}
              aria-label={strings.topBar.languageLabel}
              className="min-h-[38px] px-3 py-1.5 bg-[#FFFFFF] border border-[#DCE0D5] rounded-lg text-xs font-medium text-[#234B36] hover:bg-[#EFF1EA] cursor-pointer transition-colors whitespace-nowrap"
            >
              {strings.topBar.switchLang}
            </button>

            {/* Notifications (Real live Open-Meteo alerts only) */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((p) => !p);
                  setProfileMenuOpen(false);
                }}
                aria-label={strings.topBar.notifications}
                className="relative min-h-[40px] min-w-[40px] flex items-center justify-center bg-[#FFFFFF] border border-[#DCE0D5] rounded-lg text-[#202820] hover:bg-[#EFF1EA] cursor-pointer transition-colors"
              >
                <Bell className="w-4 h-4" strokeWidth={1.8} />
                {alerts.length > 0 && (
                  <span
                    aria-label={`${alerts.length} alerts`}
                    className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#D5A85C] text-[#202820] text-[10px] font-semibold flex items-center justify-center tabular-nums"
                  >
                    {alerts.length}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.16 }}
                    className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl shadow-lg shadow-[#14231A]/8 p-4 space-y-3 z-40"
                  >
                    <p className="text-xs font-semibold text-[#202820]">
                      {strings.topBar.notifications}
                    </p>
                    {alerts.length === 0 ? (
                      <p className="text-xs text-[#565E55] leading-relaxed">
                        {strings.topBar.noAlerts}
                      </p>
                    ) : (
                      <ul className="divide-y divide-[#E8EAE3]">
                        {alerts.map((a, i) => (
                          <li key={i} className="py-2.5 first:pt-0 last:pb-0 space-y-1">
                            <p className="text-xs font-semibold text-[#234B36]">
                              {a.title}
                            </p>
                            <p className="text-xs text-[#565E55] leading-relaxed">
                              {a.body}
                            </p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Farmer Profile Menu */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen((p) => !p);
                  setNotifOpen(false);
                }}
                aria-label={strings.topBar.profileMenu}
                className="min-h-[40px] px-2.5 py-1.5 bg-[#FFFFFF] border border-[#DCE0D5] rounded-lg inline-flex items-center gap-2 hover:bg-[#EFF1EA] cursor-pointer transition-colors"
              >
                <span className="w-6 h-6 rounded-full bg-[#234B36] text-white text-[11px] font-semibold flex items-center justify-center shrink-0">
                  {initials || <User className="w-3.5 h-3.5" />}
                </span>
                <span className="hidden sm:inline text-xs font-medium text-[#202820] max-w-[120px] truncate">
                  {profile.full_name || profile.email}
                </span>
              </button>

              <AnimatePresence>
                {profileMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.16 }}
                    className="absolute right-0 mt-2 w-56 bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl shadow-lg shadow-[#14231A]/8 py-2 z-40"
                  >
                    <div className="px-4 py-2 border-b border-[#E8EAE3]">
                      <p className="text-xs font-semibold text-[#202820] truncate">
                        {profile.full_name || profile.email}
                      </p>
                      <p className="text-[11px] text-[#565E55] truncate">
                        {profile.email}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleNav('settings')}
                      className="w-full px-4 py-2.5 text-left text-xs text-[#202820] hover:bg-[#F8F8F4] cursor-pointer"
                    >
                      {strings.topBar.viewSettings}
                    </button>
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="w-full px-4 py-2.5 text-left text-xs text-[#8A2C2C] hover:bg-[#FDF4F4] cursor-pointer"
                    >
                      {strings.topBar.signOut}
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Scrollable Workspace Content */}
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-9 pb-20 lg:pb-12">
          {children}
        </main>

        {/* Touch-friendly Mobile Bottom Navigation (4 core destinations + More drawer) */}
        <nav
          aria-label="Mobile quick navigation"
          className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-14 bg-[#F8F8F4]/95 backdrop-blur-md border-t border-[#E8EAE3] pb-[env(safe-area-inset-bottom)]"
        >
          <div className="grid grid-cols-5 h-full items-center">
            {[
              { id: 'overview' as DashboardSection, icon: LayoutDashboard, label: strings.nav.overview },
              { id: 'farms' as DashboardSection, icon: Tractor, label: strings.nav.farms },
              { id: 'scanner' as DashboardSection, icon: ScanLine, label: strings.nav.scanner },
              { id: 'weather' as DashboardSection, icon: CloudSun, label: strings.nav.weather },
            ].map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`flex flex-col items-center justify-center h-full px-1 cursor-pointer ${
                    active ? 'text-[#234B36]' : 'text-[#565E55]'
                  }`}
                >
                  <Icon className="w-[18px] h-[18px]" strokeWidth={active ? 2.1 : 1.7} />
                  <span className="text-[10px] font-medium mt-0.5 truncate max-w-full">
                    {item.label}
                  </span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="flex flex-col items-center justify-center h-full px-1 text-[#565E55] cursor-pointer"
            >
              <Menu className="w-[18px] h-[18px]" strokeWidth={1.7} />
              <span className="text-[10px] font-medium mt-0.5 truncate max-w-full">
                {strings.topBar.more}
              </span>
            </button>
          </div>
        </nav>
      </div>
    </div>
  );
}
