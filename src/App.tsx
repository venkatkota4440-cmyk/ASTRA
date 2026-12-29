import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Session, SupabaseClient } from '@supabase/supabase-js';
import { AlertTriangle, ArrowLeft, IndianRupee, Loader2, LogOut, RefreshCw } from 'lucide-react';
import { Language } from './types';
import { AuthConfig, AuthScreen } from './types/auth';
import { DashboardSection } from './types/dashboard';
import { FarmerProfile } from './types/onboarding';
import { AUTH_STRINGS } from './i18n/authTranslations';
import {
  buildDisplayProfileFromUser,
  ensureFarmerProfile,
  fetchAuthConfig,
  getSupabaseClient,
  verifySessionWithBackend,
} from './lib/supabaseClient';
import {
  navigateToPath,
  parseAppRoute,
  pathForAuthScreen,
  pathForDashboardSection,
} from './lib/routes';
import { AuthLayout } from './components/auth/AuthLayout';
import { LoginForm } from './components/auth/LoginForm';
import { SignupForm } from './components/auth/SignupForm';
import { ForgotPasswordForm } from './components/auth/ForgotPasswordForm';
import { ResetPasswordForm } from './components/auth/ResetPasswordForm';
import { TermsModal } from './components/auth/TermsModal';
import { OnboardingWizard } from './components/onboarding/OnboardingWizard';
import { FarmerDashboard } from './components/onboarding/FarmerDashboard';
import { MarketPricesView } from './components/market/MarketPricesView';
import { BrandMark } from './components/auth/BrandMark';

const LANGUAGE_STORAGE_KEY = 'pantamitra_language';

function readInitialLanguage(): Language {
  try {
    const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (saved === 'en' || saved === 'te') return saved;
  } catch {
    // Ignore storage access errors
  }
  return 'en';
}

export default function App() {
  const [language, setLanguage] = useState<Language>(readInitialLanguage);
  const [screen, setScreen] = useState<AuthScreen>(() => {
    const m = parseAppRoute(window.location.pathname);
    return m.kind === 'auth' ? m.screen : 'login';
  });
  const [dashboardSection, setDashboardSection] = useState<DashboardSection>(() => {
    const m = parseAppRoute(window.location.pathname);
    return m.kind === 'dashboard' ? m.section : 'overview';
  });
  const [publicMarketOpen, setPublicMarketOpen] = useState<boolean>(() => {
    const m = parseAppRoute(window.location.pathname);
    return m.kind === 'dashboard' && m.section === 'market';
  });
  const [termsOpen, setTermsOpen] = useState(false);

  const [booting, setBooting] = useState(true);
  const [bootError, setBootError] = useState<string | null>(null);
  const [authConfig, setAuthConfig] = useState<AuthConfig>({
    configured: false,
    supabaseUrl: '',
    supabaseAnonKey: '',
    googleEnabled: false,
    phoneAuthEnabled: false,
  });
  const [supabase, setSupabase] = useState<SupabaseClient | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<FarmerProfile | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [schemaMissing, setSchemaMissing] = useState(false);
  const [allowSetupDashboard, setAllowSetupDashboard] = useState(false);
  const [sessionExpiredNotice, setSessionExpiredNotice] = useState<string | null>(null);
  const [inRecoveryMode, setInRecoveryMode] = useState(false);
  const [editingOnboarding, setEditingOnboarding] = useState(false);

  // Deduplicate concurrent & back-to-back JWT verification/profile fetches triggered by
  // signInWithPassword + onAuthStateChange('SIGNED_IN') firing together
  const verifyingTokenRef = useRef<string | null>(null);
  const verifiedTokenRef = useRef<string | null>(null);
  const mountedRef = useRef(true);
  const languageRef = useRef<Language>(language);

  const strings = AUTH_STRINGS[language];

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    languageRef.current = language;
    document.documentElement.lang = language;
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    } catch {
      // Ignore storage access errors
    }
  }, [language]);

  const clearAuthState = useCallback((notice?: string) => {
    try {
      window.localStorage.removeItem('pantamitra_remember_me');
      window.sessionStorage.removeItem('pantamitra_tab_alive');
    } catch {
      // Ignore storage error
    }
    verifyingTokenRef.current = null;
    verifiedTokenRef.current = null;
    setSession(null);
    setProfile(null);
    setProfileError(null);
    setSchemaMissing(false);
    setAllowSetupDashboard(false);
    setInRecoveryMode(false);
    setEditingOnboarding(false);
    setSessionExpiredNotice(notice ?? null);
    setScreen('login');
    navigateToPath('/login', true);
  }, []);

  const handleSignOut = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut().catch(() => {});
    }
    clearAuthState();
  }, [supabase, clearAuthState]);

  /**
   * Verifies the Supabase session JWT on the backend (/api/auth/me),
   * retrieves/ensures the farmer profile under RLS, and routes deterministically.
   */
  const verifyAndRouteSession = useCallback(
    async (
      client: SupabaseClient,
      activeSession: Session,
      options?: { force?: boolean; currentPath?: string }
    ) => {
      const tokenKey = `${activeSession.user.id}:${activeSession.access_token.slice(-16)}`;
      if (
        !options?.force &&
        (verifyingTokenRef.current === tokenKey ||
          verifiedTokenRef.current === tokenKey)
      ) {
        return;
      }
      verifyingTokenRef.current = tokenKey;

      try {
        setProfileError(null);
        const targetPath = options?.currentPath ?? window.location.pathname;
        const routeMatch = parseAppRoute(targetPath);

        // Step 1: Verify JWT strictly on the backend (/api/auth/me)
        const verification = await verifySessionWithBackend(
          activeSession.access_token
        );

        if (!mountedRef.current) return;

        // Invalid or expired token -> sign out and redirect to /login
        if (verification.status === 401) {
          await client.auth.signOut().catch(() => {});
          if (!mountedRef.current) return;
          clearAuthState(
            languageRef.current === 'te'
              ? 'మీ సెషన్ గడువు ముగిసింది. దయచేసి మళ్లీ సైన్ ఇన్ చేయండి.'
              : 'Your session expired or is invalid. Please sign in again.'
          );
          return;
        }

        // Valid Supabase session object confirmed
        setSession(activeSession);
        setSessionExpiredNotice(null);

        // Schema missing (PGRST205): database tables not yet created in Supabase SQL Editor
        if (verification.schemaMissing) {
          setSchemaMissing(true);
          setProfile(null);
          // If the farmer directly opened a dashboard route, let them view setup-mode dashboard
          if (routeMatch.kind === 'dashboard') {
            setDashboardSection(routeMatch.section);
            setAllowSetupDashboard(true);
          }
          return;
        }

        setSchemaMissing(false);
        setAllowSetupDashboard(false);

        let loadedProfile = verification.profile;

        // If backend succeeded and profile row doesn't exist yet, create it idempotently under RLS
        if (!loadedProfile && verification.ok && !verification.profileErrorCode) {
          const ensured = await ensureFarmerProfile(client, activeSession.user);
          if (!mountedRef.current) return;
          if (ensured.errorCode === 'PGRST205') {
            setSchemaMissing(true);
            setProfile(null);
            if (routeMatch.kind === 'dashboard') {
              setDashboardSection(routeMatch.section);
              setAllowSetupDashboard(true);
            }
            return;
          }
          if (ensured.error) {
            setProfileError(ensured.error);
            return;
          }
          loadedProfile = ensured.profile;
        }

        // Any other backend/database failure: show clear error with Retry (never silently swallow)
        if (!loadedProfile) {
          setProfileError(
            verification.profileErrorMessage ||
              verification.error ||
              (languageRef.current === 'te'
                ? 'రైతు ప్రొఫైల్ లోడ్ కాలేదు. దయచేసి మళ్లీ ప్రయత్నించండి.'
                : 'Could not retrieve your farmer profile. Please retry.')
          );
          return;
        }

        verifiedTokenRef.current = tokenKey;
        setProfile(loadedProfile);
        if (
          loadedProfile.preferred_language === 'te' ||
          loadedProfile.preferred_language === 'en'
        ) {
          setLanguage(loadedProfile.preferred_language);
        }

        // Deterministic redirect without infinite loops
        if (loadedProfile.onboarding_completed) {
          if (routeMatch.kind === 'dashboard') {
            setDashboardSection(routeMatch.section);
          } else if (
            routeMatch.kind === 'root' ||
            routeMatch.kind === 'auth' ||
            routeMatch.kind === 'onboarding'
          ) {
            setDashboardSection('overview');
            navigateToPath('/dashboard', true);
          }
        } else {
          if (routeMatch.kind !== 'onboarding') {
            navigateToPath('/onboarding', true);
          }
        }
      } catch (err) {
        if (!mountedRef.current) return;
        const msg = err instanceof Error ? err.message : '';
        setProfileError(
          msg ||
            (languageRef.current === 'te'
              ? 'సెషన్ తనిఖీలో లోపం ఏర్పడింది.'
              : 'An error occurred while verifying your session.')
        );
      } finally {
        if (verifyingTokenRef.current === tokenKey) {
          verifyingTokenRef.current = null;
        }
      }
    },
    [clearAuthState]
  );

  // Listen to browser Back/Forward navigation
  useEffect(() => {
    const onPopState = () => {
      const match = parseAppRoute(window.location.pathname);
      if (match.kind === 'logout') {
        handleSignOut();
        return;
      }
      if (!session && (match.kind === 'dashboard' || match.kind === 'onboarding')) {
        if (match.kind === 'dashboard' && match.section === 'market') {
          setPublicMarketOpen(true);
          return;
        }
        setPublicMarketOpen(false);
        navigateToPath('/login', true);
        setScreen('login');
        return;
      }
      setPublicMarketOpen(false);
      if (match.kind === 'auth') {
        setScreen(match.screen);
      } else if (match.kind === 'dashboard') {
        setDashboardSection(match.section);
      } else if (match.kind === 'onboarding' && session) {
        setEditingOnboarding(true);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [handleSignOut, session]);

  const bootstrap = useCallback(
    async (forceConfigRefresh = false) => {
      setBooting(true);
      setBootError(null);
      try {
        const config = await fetchAuthConfig(forceConfigRefresh);
        if (!mountedRef.current) return;
        setAuthConfig(config);

        const initialMatch = parseAppRoute(window.location.pathname);
        const client = getSupabaseClient(config);

        if (!client) {
          // Keep /market directly accessible; redirect other protected routes to /login
          if (initialMatch.kind === 'dashboard' && initialMatch.section === 'market') {
            setPublicMarketOpen(true);
          } else if (initialMatch.kind === 'dashboard' || initialMatch.kind === 'onboarding') {
            setPublicMarketOpen(false);
            navigateToPath('/login', true);
            setScreen('login');
          } else if (initialMatch.kind === 'auth') {
            setPublicMarketOpen(false);
            setScreen(initialMatch.screen);
          }
          setBooting(false);
          return;
        }

        setSupabase(client);

        if (initialMatch.kind === 'logout') {
          await client.auth.signOut().catch(() => {});
          if (!mountedRef.current) return;
          clearAuthState();
          setBooting(false);
          return;
        }

        const params = new URLSearchParams(window.location.search);
        const hashHasRecovery = window.location.hash.includes('type=recovery');
        if (
          params.get('recovery') === '1' ||
          hashHasRecovery ||
          (initialMatch.kind === 'auth' && initialMatch.screen === 'reset')
        ) {
          setInRecoveryMode(true);
          setScreen('reset');
          setBooting(false);
          return;
        }

        try {
          const rememberPref = window.localStorage.getItem('pantamitra_remember_me');
          const tabAlive = window.sessionStorage.getItem('pantamitra_tab_alive');
          if (rememberPref === '0' && !tabAlive && !hashHasRecovery) {
            await client.auth.signOut().catch(() => {});
            window.localStorage.removeItem('pantamitra_remember_me');
          }
        } catch {
          // Ignore storage errors
        }

        const {
          data: { session: initialSession },
          error: sessionError,
        } = await client.auth.getSession();

        if (!mountedRef.current) return;

        if (sessionError) {
          await client.auth.signOut().catch(() => {});
          clearAuthState(sessionError.message);
          setBooting(false);
          return;
        }

        if (initialSession) {
          await verifyAndRouteSession(client, initialSession, {
            currentPath: window.location.pathname,
            force: true,
          });
        } else {
          // Unauthenticated user: allow direct public access to /market, redirect other protected URLs to /login
          if (initialMatch.kind === 'dashboard' && initialMatch.section === 'market') {
            setPublicMarketOpen(true);
          } else if (
            initialMatch.kind === 'dashboard' ||
            initialMatch.kind === 'onboarding' ||
            initialMatch.kind === 'root'
          ) {
            setPublicMarketOpen(false);
            navigateToPath('/login', true);
            setScreen('login');
          } else if (initialMatch.kind === 'auth') {
            setPublicMarketOpen(false);
            setScreen(initialMatch.screen);
          }
        }
      } catch (err) {
        if (!mountedRef.current) return;
        const msg = err instanceof Error ? err.message : '';
        setBootError(
          msg ||
            'Unable to initialize PantaMitra AI. Please check your connection and retry.'
        );
      } finally {
        if (mountedRef.current) {
          setBooting(false);
        }
      }
    },
    [clearAuthState, verifyAndRouteSession]
  );

  // Initial app boot + Supabase auth state listener
  useEffect(() => {
    bootstrap(false);
  }, [bootstrap]);

  useEffect(() => {
    if (!supabase) return;
    const { data: listener } = supabase.auth.onAuthStateChange(
      async (event, nextSession) => {
        if (!mountedRef.current) return;
        if (event === 'PASSWORD_RECOVERY') {
          setInRecoveryMode(true);
          setSession(nextSession);
          setScreen('reset');
          navigateToPath('/reset-password', true);
          return;
        }
        if (event === 'SIGNED_OUT' || !nextSession) {
          clearAuthState();
          return;
        }
        setSession(nextSession);
        if (event === 'SIGNED_IN') {
          await verifyAndRouteSession(supabase, nextSession);
        }
      }
    );
    return () => listener.subscription.unsubscribe();
  }, [supabase, clearAuthState, verifyAndRouteSession]);

  const handleAuthScreenSwitch = useCallback((next: AuthScreen) => {
    setSessionExpiredNotice(null);
    setScreen(next);
    navigateToPath(pathForAuthScreen(next));
  }, []);

  const handleDashboardSectionChange = useCallback((next: DashboardSection) => {
    setDashboardSection(next);
    navigateToPath(pathForDashboardSection(next));
  }, []);

  const handleAuthenticated = useCallback(async () => {
    if (!supabase) return;
    const {
      data: { session: current },
    } = await supabase.auth.getSession();
    if (current) {
      setInRecoveryMode(false);
      await verifyAndRouteSession(supabase, current, { force: false });
    }
  }, [supabase, verifyAndRouteSession]);

  const handleRetryProfile = useCallback(async () => {
    if (!supabase || !session) {
      await bootstrap(true);
      return;
    }
    await verifyAndRouteSession(supabase, session, { force: true });
  }, [supabase, session, bootstrap, verifyAndRouteSession]);

  const handleSessionExpired = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut().catch(() => {});
    }
    clearAuthState(
      languageRef.current === 'te'
        ? 'మీ సెషన్ గడువు ముగిసింది. దయచేసి మళ్లీ సైన్ ఇన్ చేయండి.'
        : 'Your session expired. Please sign in again.'
    );
  }, [supabase, clearAuthState]);

  // 1. Booting spinner (guaranteed to terminate via try/catch/finally)
  if (booting) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F8F8F4] text-[#234B36] gap-3">
        <Loader2 className="w-6 h-6 animate-spin" />
        <p className="text-sm text-[#565E55]">{strings.loadingSession}</p>
      </div>
    );
  }

  // 2. Boot failure screen with Retry control
  if (bootError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F8F4] px-4 text-[#202820]">
        <div className="max-w-md w-full bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-8 space-y-5 text-center">
          <div className="flex justify-center text-[#234B36]">
            <BrandMark className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-semibold">
              {language === 'te' ? 'ప్రారంభించడంలో లోపం' : 'Unable to start PantaMitra AI'}
            </h1>
            <p className="text-sm text-[#565E55] leading-relaxed">{bootError}</p>
          </div>
          <button
            type="button"
            onClick={() => bootstrap(true)}
            className="min-h-[44px] w-full px-5 py-2.5 bg-[#234B36] text-white text-sm font-medium rounded-lg hover:bg-[#1B3B2A] inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            {language === 'te' ? 'మళ్లీ ప్రయత్నించండి' : 'Retry'}
          </button>
        </div>
      </div>
    );
  }

  // 3. Authenticated farmer flow (real Supabase Auth + verified backend JWT)
  if (session && supabase && !inRecoveryMode) {
    // Profile fetch error (non-PGRST205): never fail silently or loop
    if (profileError && !schemaMissing) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F8F8F4] px-4 text-[#202820]">
          <div className="max-w-md w-full bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-8 space-y-5">
            <div className="flex items-center gap-2.5 text-[#8A2C2C]">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h1 className="font-display text-xl font-semibold text-[#202820]">
                {language === 'te' ? 'ప్రొఫైల్ లోడ్ కాలేదు' : 'Could not load farmer profile'}
              </h1>
            </div>
            <p className="text-sm text-[#565E55] leading-relaxed">{profileError}</p>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={handleRetryProfile}
                className="flex-1 min-h-[44px] px-4 py-2 bg-[#234B36] text-white text-sm font-medium rounded-lg hover:bg-[#1B3B2A] inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                {language === 'te' ? 'మళ్లీ ప్రయత్నించండి' : 'Retry'}
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="min-h-[44px] px-4 py-2 border border-[#D4D9CD] text-[#202820] text-sm font-medium rounded-lg hover:bg-[#EFF1EA] inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                {language === 'te' ? 'సైన్ అవుట్' : 'Logout'}
              </button>
            </div>
          </div>
        </div>
      );
    }

    // Supabase schema not yet initialized (PGRST205): never trap the verified farmer
    if (schemaMissing && !allowSetupDashboard) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F8F8F4] px-4 text-[#202820]">
          <div className="max-w-lg w-full bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-8 space-y-6">
            <div className="flex items-center gap-2.5 text-[#234B36]">
              <BrandMark className="w-6 h-6" />
              <span className="font-display text-lg font-semibold">
                {strings.brand}
              </span>
            </div>
            <div className="space-y-2">
              <h1 className="font-display text-2xl font-semibold text-[#202820]">
                {language === 'te'
                  ? 'Supabase డేటాబేస్ సెటప్ అవసరం'
                  : 'Supabase database setup needed'}
              </h1>
              <p className="text-sm text-[#565E55] leading-relaxed">
                {language === 'te'
                  ? `మీ ఖాతా (${session.user.email}) విజయవంతంగా ధృవీకరించబడింది, కానీ మీ Supabase ప్రాజెక్ట్‌లో farmer_profiles మరియు పొలం పట్టికలు ఇంకా సృష్టించబడలేదు. దయచేసి Supabase SQL Editor లో supabase/schema.sql ను రన్ చేసి "మళ్లీ తనిఖీ చేయండి" క్లిక్ చేయండి.`
                  : `Your account (${session.user.email}) is verified, but the farmer_profiles and farm tables have not been created in your Supabase project yet. Run supabase/schema.sql in your Supabase SQL Editor, then click Retry connection.`}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={handleRetryProfile}
                className="flex-1 min-h-[46px] px-4 py-2.5 bg-[#234B36] text-white text-sm font-medium rounded-lg hover:bg-[#1B3B2A] inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                {language === 'te' ? 'మళ్లీ తనిఖీ చేయండి' : 'Retry connection'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setAllowSetupDashboard(true);
                  setDashboardSection('overview');
                  navigateToPath('/dashboard', true);
                }}
                className="flex-1 min-h-[46px] px-4 py-2.5 bg-[#FFFFFF] border border-[#D4D9CD] text-[#234B36] text-sm font-medium rounded-lg hover:bg-[#EFF1EA] cursor-pointer"
              >
                {language === 'te' ? 'డ్యాష్‌బోర్డ్ తెరవండి' : 'Open Dashboard'}
              </button>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="text-xs font-medium text-[#565E55] hover:text-[#8A2C2C] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              {language === 'te' ? 'సైన్ అవుట్' : 'Logout'}
            </button>
          </div>
        </div>
      );
    }

    // Verified farmer enters Farmer Dashboard (either completed onboarding OR explicit setup-mode when PGRST205)
    if (
      (profile?.onboarding_completed && !editingOnboarding) ||
      (schemaMissing && allowSetupDashboard && !editingOnboarding)
    ) {
      const activeProfile =
        profile ?? buildDisplayProfileFromUser(session.user, language);
      return (
        <FarmerDashboard
          supabase={supabase}
          session={session}
          profile={activeProfile}
          language={language}
          initialSection={dashboardSection}
          schemaSetupMode={schemaMissing}
          onSectionChange={handleDashboardSectionChange}
          onRetryProfile={handleRetryProfile}
          onSessionExpired={handleSessionExpired}
          onLanguageChange={setLanguage}
          onEditOnboarding={() => {
            setEditingOnboarding(true);
            navigateToPath('/onboarding');
          }}
          onSignOut={handleSignOut}
        />
      );
    }

    // Still waiting for profile immediately after auth transition
    if (!profile && !schemaMissing) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-[#F8F8F4] text-[#234B36] gap-3">
          <Loader2 className="w-6 h-6 animate-spin" />
          <p className="text-sm text-[#565E55]">{strings.loadingSession}</p>
        </div>
      );
    }

    // New farmer onboarding flow
    return (
      <OnboardingWizard
        supabase={supabase}
        session={session}
        profile={profile}
        language={language}
        isEditing={editingOnboarding}
        onLanguageChange={setLanguage}
        onCompleted={(updatedProfile) => {
          setProfile(updatedProfile);
          setEditingOnboarding(false);
          setSchemaMissing(false);
          setDashboardSection('overview');
          navigateToPath('/dashboard', true);
        }}
        onSignOut={handleSignOut}
      />
    );
  }

  // 3b. Direct public Live Mandi Market Prices page (/market, /prices)
  if (publicMarketOpen) {
    return (
      <div className="min-h-screen bg-[#F8F8F4] text-[#202820]">
        <header className="sticky top-0 z-20 bg-[#F8F8F4]/95 backdrop-blur-sm border-b border-[#E8EAE3]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-[#234B36]">
              <BrandMark className="w-6 h-6" />
              <span className="font-display text-lg font-semibold tracking-tight">
                {strings.brand}
              </span>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => setLanguage((prev) => (prev === 'en' ? 'te' : 'en'))}
                className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#DCE0D5] bg-[#FFFFFF] text-xs font-medium text-[#234B36] hover:bg-[#EFF4F0] cursor-pointer"
              >
                {language === 'en' ? 'తెలుగు' : 'English'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPublicMarketOpen(false);
                  setScreen('login');
                  navigateToPath('/login');
                }}
                className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#234B36] text-white text-xs font-medium hover:bg-[#1B3B2A] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{language === 'te' ? 'లాగిన్' : 'Sign In'}</span>
              </button>
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
          <MarketPricesView language={language} />
        </main>
      </div>
    );
  }

  // 4. Unauthenticated Auth Views (/login, /register, /forgot-password, /reset-password)
  const showModeTabs = screen === 'login' || screen === 'signup';

  return (
    <>
      <AuthLayout
        strings={strings}
        language={language}
        onToggleLanguage={() =>
          setLanguage((prev) => (prev === 'en' ? 'te' : 'en'))
        }
      >
        <div className="space-y-6">
          {sessionExpiredNotice && (
            <div
              role="alert"
              className="bg-[#FDF9F0] border border-[#D5A85C] rounded-lg px-4 py-3 text-xs font-medium text-[#5E4212] leading-relaxed"
            >
              {sessionExpiredNotice}
            </div>
          )}

          {showModeTabs && (
            <div
              role="tablist"
              aria-label="Authentication mode"
              className="grid grid-cols-2 gap-1 p-1 bg-[#EFF1EA] border border-[#E8EAE3] rounded-lg"
            >
              {(
                [
                  { id: 'login' as AuthScreen, label: strings.tabs.login },
                  { id: 'signup' as AuthScreen, label: strings.tabs.signup },
                ] as const
              ).map((tab) => {
                const active = screen === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleAuthScreenSwitch(tab.id)}
                    className={`min-h-[42px] px-3 py-2 text-sm font-medium rounded-md transition-all cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#FFFFFF] text-[#234B36] shadow-xs'
                        : 'text-[#565E55] hover:text-[#202820]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          )}

          <AnimatePresence mode="wait">
            <motion.div
              key={screen}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            >
              {screen === 'login' && (
                <LoginForm
                  supabase={supabase}
                  authConfig={authConfig}
                  strings={strings}
                  onSwitchToSignup={() => handleAuthScreenSwitch('signup')}
                  onSwitchToForgot={() => handleAuthScreenSwitch('forgot')}
                  onAuthenticated={handleAuthenticated}
                />
              )}

              {screen === 'signup' && (
                <SignupForm
                  supabase={supabase}
                  authConfig={authConfig}
                  strings={strings}
                  defaultLanguage={language}
                  onLanguageChange={setLanguage}
                  onSwitchToLogin={() => handleAuthScreenSwitch('login')}
                  onOpenTerms={() => setTermsOpen(true)}
                  onAuthenticated={handleAuthenticated}
                />
              )}

              {screen === 'forgot' && (
                <ForgotPasswordForm
                  supabase={supabase}
                  authConfig={authConfig}
                  strings={strings}
                  onBackToLogin={() => handleAuthScreenSwitch('login')}
                />
              )}

              {screen === 'reset' &&
                (supabase ? (
                  <ResetPasswordForm
                    supabase={supabase}
                    strings={strings}
                    onComplete={() => {
                      setInRecoveryMode(false);
                      navigateToPath('/login', true);
                      if (!session) setScreen('login');
                    }}
                  />
                ) : (
                  <ForgotPasswordForm
                    supabase={supabase}
                    authConfig={authConfig}
                    strings={strings}
                    onBackToLogin={() => handleAuthScreenSwitch('login')}
                  />
                ))}
            </motion.div>
          </AnimatePresence>
          <div className="pt-2 border-t border-[#E8EAE3] flex justify-center">
            <button
              type="button"
              onClick={() => {
                setPublicMarketOpen(true);
                navigateToPath('/market');
              }}
              className="min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-medium text-[#234B36] hover:bg-[#EFF4F0] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <IndianRupee className="w-3.5 h-3.5" />
              <span>
                {language === 'te'
                  ? 'ప్రత్యక్ష మండి మార్కెట్ ధరలు చూడండి'
                  : 'View Live Mandi Market Prices'}
              </span>
            </button>
          </div>
        </div>
      </AuthLayout>

      <TermsModal
        open={termsOpen}
        onClose={() => setTermsOpen(false)}
        strings={strings.termsModal}
      />
    </>
  );
}
