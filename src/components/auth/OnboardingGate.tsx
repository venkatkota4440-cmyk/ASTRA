import { useState } from 'react';
import { motion } from 'framer-motion';
import { Session, SupabaseClient } from '@supabase/supabase-js';
import { Check, Loader2, LogOut, ShieldCheck } from 'lucide-react';
import { Language } from '../../types';
import { FarmerProfile } from '../../types/auth';
import { AuthStrings } from '../../i18n/authTranslations';
import { BrandMark } from './BrandMark';

interface OnboardingGateProps {
  supabase: SupabaseClient;
  session: Session;
  profile: FarmerProfile | null;
  language: Language;
  strings: AuthStrings;
  onLanguageChange: (lang: Language) => void;
  onProfileUpdated: (profile: FarmerProfile) => void;
  onSignedOut: () => void;
}

/**
 * Protected post-authentication screen for Module 01.
 * Only rendered when a real Supabase Auth session is active.
 */
export function OnboardingGate({
  supabase,
  session,
  profile,
  language,
  strings,
  onLanguageChange,
  onProfileUpdated,
  onSignedOut,
}: OnboardingGateProps) {
  const [signingOut, setSigningOut] = useState(false);
  const [savingLang, setSavingLang] = useState(false);
  const [langFeedback, setLangFeedback] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [verifyMessage, setVerifyMessage] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  const displayName =
    profile?.full_name ||
    (session.user.user_metadata?.full_name as string | undefined) ||
    session.user.email ||
    '';

  const locationText = [profile?.village, profile?.district, profile?.state]
    .filter(Boolean)
    .join(', ');

  const handleLanguageSave = async (nextLang: Language) => {
    onLanguageChange(nextLang);
    setLangFeedback(null);
    setSavingLang(true);
    try {
      const { data, error } = await supabase
        .from('farmer_profiles')
        .update({ preferred_language: nextLang })
        .eq('id', session.user.id)
        .select(
          'id, full_name, email, phone, preferred_language, village, district, state, created_at'
        )
        .maybeSingle();

      if (!error && data) {
        onProfileUpdated(data as FarmerProfile);
        setLangFeedback(strings.onboardingGate.savedLanguageNote);
      }
    } finally {
      setSavingLang(false);
    }
  };

  const handleVerifyServerSession = async () => {
    setVerifying(true);
    setVerifyMessage(null);
    try {
      const res = await fetch('/api/auth/me', {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });
      if (res.ok) {
        setVerifyMessage({
          ok: true,
          text: strings.onboardingGate.serverVerified,
        });
      } else {
        setVerifyMessage({
          ok: false,
          text: strings.onboardingGate.serverVerifyFailed,
        });
      }
    } catch {
      setVerifyMessage({
        ok: false,
        text: strings.onboardingGate.serverVerifyFailed,
      });
    } finally {
      setVerifying(false);
    }
  };

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await supabase.auth.signOut();
      try {
        window.localStorage.removeItem('pantamitra_remember_me');
        window.sessionStorage.removeItem('pantamitra_tab_alive');
      } catch {
        // Ignore storage error
      }
      onSignedOut();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F8F4] text-[#202820]">
      <header className="sticky top-0 z-20 bg-[#F8F8F4]/95 backdrop-blur-md border-b border-[#E8EAE3]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          <div className="flex items-center gap-2 text-[#234B36] shrink-0">
            <BrandMark className="w-5 h-5" />
            <span className="font-display text-lg font-semibold tracking-tight whitespace-nowrap">
              {strings.brand}
            </span>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            disabled={signingOut}
            className="min-h-[40px] px-4 py-2 bg-[#FFFFFF] border border-[#D4D9CD] text-[#202820] text-xs font-medium rounded-lg hover:bg-[#EFF1EA] inline-flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            {signingOut ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <LogOut className="w-3.5 h-3.5" />
            )}
            {signingOut
              ? strings.onboardingGate.loggingOut
              : strings.onboardingGate.logoutButton}
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="space-y-10"
        >
          <div className="space-y-3 border-b border-[#E8EAE3] pb-8">
            <p className="text-xs font-medium text-[#565E55]">
              {strings.onboardingGate.eyebrow}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#202820]">
              {strings.onboardingGate.greeting}
              {displayName ? `, ${displayName}` : ''}.
            </h1>
            <p className="text-sm sm:text-base text-[#565E55] max-w-2xl leading-relaxed">
              {strings.onboardingGate.subtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Profile Details Card */}
            <section className="lg:col-span-7 bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-6 sm:p-8 space-y-6">
              <div className="flex items-center justify-between gap-4 border-b border-[#E8EAE3] pb-4">
                <h2 className="font-display text-xl font-semibold text-[#202820]">
                  {strings.onboardingGate.accountDetailsTitle}
                </h2>
                <span className="inline-flex items-center gap-1.5 text-xs text-[#234B36] font-medium">
                  <ShieldCheck className="w-4 h-4" />
                  RLS
                </span>
              </div>

              {!profile && (
                <p className="text-xs text-[#7D5A1C] bg-[#FDF9F0] border border-[#E5CFA0] rounded-lg px-3.5 py-2.5 leading-relaxed">
                  {language === 'te'
                    ? 'రైతు ప్రొఫైల్ పట్టిక (farmer_profiles) ఇంకా Supabase లో సృష్టించబడలేదు. దయచేసి మీ Supabase SQL Editor లో supabase/schema.sql ను రన్ చేయండి.'
                    : 'The farmer_profiles table has not been created in Supabase yet. Run supabase/schema.sql in your Supabase SQL Editor to enable profile storage and Row Level Security.'}
                </p>
              )}

              <dl className="divide-y divide-[#E8EAE3] text-sm">
                <div className="py-3.5 flex flex-col sm:flex-row sm:justify-between gap-1">
                  <dt className="text-[#565E55]">
                    {strings.onboardingGate.nameLabel}
                  </dt>
                  <dd className="font-medium text-[#202820]">
                    {profile?.full_name || strings.onboardingGate.notProvided}
                  </dd>
                </div>
                <div className="py-3.5 flex flex-col sm:flex-row sm:justify-between gap-1">
                  <dt className="text-[#565E55]">
                    {strings.onboardingGate.emailLabel}
                  </dt>
                  <dd className="font-medium text-[#202820]">
                    {profile?.email || session.user.email}
                  </dd>
                </div>
                <div className="py-3.5 flex flex-col sm:flex-row sm:justify-between gap-1">
                  <dt className="text-[#565E55]">
                    {strings.onboardingGate.phoneLabel}
                  </dt>
                  <dd className="font-medium text-[#202820] tabular-nums">
                    {profile?.phone || strings.onboardingGate.notProvided}
                  </dd>
                </div>
                <div className="py-3.5 flex flex-col sm:flex-row sm:justify-between gap-1">
                  <dt className="text-[#565E55]">
                    {strings.onboardingGate.locationLabel}
                  </dt>
                  <dd className="font-medium text-[#202820]">
                    {locationText || strings.onboardingGate.notProvided}
                  </dd>
                </div>
                <div className="py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <dt className="text-[#565E55]">
                    {strings.onboardingGate.languageLabel}
                  </dt>
                  <dd className="flex items-center gap-1 p-1 bg-[#EFF1EA] border border-[#E8EAE3] rounded-lg">
                    {(
                      [
                        { id: 'te' as Language, label: 'తెలుగు' },
                        { id: 'en' as Language, label: 'English' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={savingLang}
                        onClick={() => handleLanguageSave(opt.id)}
                        className={`min-h-[34px] px-3.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                          language === opt.id
                            ? 'bg-[#FFFFFF] text-[#234B36]'
                            : 'text-[#565E55] hover:text-[#202820]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </dd>
                </div>
              </dl>

              {langFeedback && (
                <p className="inline-flex items-center gap-1.5 text-xs text-[#234B36] font-medium">
                  <Check className="w-3.5 h-3.5" />
                  {langFeedback}
                </p>
              )}
            </section>

            {/* Onboarding Handoff Card */}
            <aside className="lg:col-span-5 bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-6 sm:p-8 space-y-5">
              <div className="space-y-2">
                <h2 className="font-display text-xl font-semibold text-[#234B36]">
                  {strings.onboardingGate.nextModuleTitle}
                </h2>
                <p className="text-sm text-[#565E55] leading-relaxed">
                  {strings.onboardingGate.nextModuleBody}
                </p>
              </div>

              <div className="border-t border-[#E8EAE3] pt-4 space-y-3">
                <p className="text-xs text-[#565E55]">
                  {strings.onboardingGate.sessionStatus}
                </p>
                <button
                  type="button"
                  onClick={handleVerifyServerSession}
                  disabled={verifying}
                  className="min-h-[42px] w-full px-4 py-2 bg-[#F8F8F4] border border-[#D4D9CD] text-[#234B36] text-xs font-medium rounded-lg hover:bg-[#EFF1EA] inline-flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-60"
                >
                  {verifying && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {verifying
                    ? strings.onboardingGate.verifyingServer
                    : strings.onboardingGate.verifyServerButton}
                </button>
                {verifyMessage && (
                  <p
                    role="status"
                    className={`text-xs font-medium ${
                      verifyMessage.ok ? 'text-[#234B36]' : 'text-[#8A2C2C]'
                    }`}
                  >
                    {verifyMessage.text}
                  </p>
                )}
              </div>
            </aside>
          </div>
        </motion.div>
      </main>

      <footer className="border-t border-[#E8EAE3] py-6 px-4 sm:px-6 lg:px-8 text-center text-xs text-[#565E55]">
        {strings.onboardingGate.footerNote}
      </footer>
    </div>
  );
}
