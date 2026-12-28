import { useState } from 'react';
import { motion } from 'framer-motion';
import { Session, SupabaseClient } from '@supabase/supabase-js';
import { Check, Loader2, LogOut, ShieldCheck } from 'lucide-react';
import { Language } from '../../types';
import { FarmerProfile } from '../../types/onboarding';
import { DashboardStrings } from '../../i18n/dashboardTranslations';

interface SettingsViewProps {
  supabase: SupabaseClient;
  session: Session;
  profile: FarmerProfile;
  language: Language;
  strings: DashboardStrings;
  onLanguageChange: (lang: Language) => void;
  onEditOnboarding: () => void;
  onLogout: () => Promise<void>;
}

export function SettingsView({
  supabase,
  session,
  profile,
  language,
  strings,
  onLanguageChange,
  onEditOnboarding,
  onLogout,
}: SettingsViewProps) {
  const [savingLang, setSavingLang] = useState(false);
  const [langSaved, setLangSaved] = useState(false);
  const [langError, setLangError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  const locationText = [profile.village, profile.district, profile.state]
    .filter(Boolean)
    .join(', ');

  const handleLanguageSave = async (next: Language) => {
    setLangSaved(false);
    setLangError(null);
    setSavingLang(true);
    onLanguageChange(next);
    try {
      const { error } = await supabase
        .from('farmer_profiles')
        .update({ preferred_language: next })
        .eq('id', session.user.id);
      if (error) {
        setLangError(error.message);
      } else {
        setLangSaved(true);
      }
    } finally {
      setSavingLang(false);
    }
  };

  const handleVerify = async () => {
    setVerifying(true);
    setVerifyResult(null);
    try {
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      setVerifyResult(
        res.ok
          ? { ok: true, text: strings.settings.verifiedOk }
          : { ok: false, text: strings.settings.verifiedFail }
      );
    } catch {
      setVerifyResult({ ok: false, text: strings.settings.verifiedFail });
    } finally {
      setVerifying(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="space-y-8"
    >
      <div className="space-y-1.5 border-b border-[#E8EAE3] pb-6">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#202820]">
          {strings.settings.title}
        </h1>
        <p className="text-sm text-[#565E55]">{strings.settings.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between gap-4 border-b border-[#E8EAE3] pb-4">
            <h2 className="font-display text-xl font-semibold text-[#202820]">
              {strings.settings.profileSection}
            </h2>
            <button
              type="button"
              onClick={onEditOnboarding}
              className="min-h-[38px] px-3.5 py-1.5 border border-[#D4D9CD] text-[#234B36] text-xs font-medium rounded-lg hover:bg-[#EFF1EA] cursor-pointer whitespace-nowrap"
            >
              {strings.settings.editProfile}
            </button>
          </div>

          <dl className="divide-y divide-[#E8EAE3] text-sm">
            <div className="py-3.5 flex flex-col sm:flex-row sm:justify-between gap-1">
              <dt className="text-[#565E55]">{strings.settings.nameLabel}</dt>
              <dd className="font-medium text-[#202820]">
                {profile.full_name || strings.settings.notProvided}
              </dd>
            </div>
            <div className="py-3.5 flex flex-col sm:flex-row sm:justify-between gap-1">
              <dt className="text-[#565E55]">{strings.settings.emailLabel}</dt>
              <dd className="font-medium text-[#202820]">
                {profile.email || session.user.email}
              </dd>
            </div>
            <div className="py-3.5 flex flex-col sm:flex-row sm:justify-between gap-1">
              <dt className="text-[#565E55]">{strings.settings.phoneLabel}</dt>
              <dd className="font-medium text-[#202820] tabular-nums">
                {profile.phone || strings.settings.notProvided}
              </dd>
            </div>
            <div className="py-3.5 flex flex-col sm:flex-row sm:justify-between gap-1">
              <dt className="text-[#565E55]">{strings.settings.locationLabel}</dt>
              <dd className="font-medium text-[#202820]">
                {locationText || strings.settings.notProvided}
              </dd>
            </div>
            <div className="py-3.5 flex flex-col sm:flex-row sm:justify-between gap-1">
              <dt className="text-[#565E55]">
                {strings.settings.experienceLabel}
              </dt>
              <dd className="font-medium text-[#202820] tabular-nums">
                {profile.farming_experience_years !== null
                  ? `${profile.farming_experience_years} ${strings.settings.yearsUnit}`
                  : strings.settings.notProvided}
              </dd>
            </div>
          </dl>
        </section>

        <div className="lg:col-span-5 space-y-6">
          <section className="bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#202820]">
              {strings.settings.languageSection}
            </h2>
            <p className="text-xs text-[#565E55] leading-relaxed">
              {strings.settings.languageDesc}
            </p>
            <div className="grid grid-cols-2 gap-1 p-1 bg-[#EFF1EA] border border-[#E8EAE3] rounded-lg">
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
                  className={`min-h-[40px] text-xs font-medium rounded-md cursor-pointer transition-colors ${
                    language === opt.id
                      ? 'bg-[#FFFFFF] text-[#234B36]'
                      : 'text-[#565E55]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {langSaved && (
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#234B36]">
                <Check className="w-3.5 h-3.5" />
                {strings.settings.savedNote}
              </p>
            )}
            {langError && (
              <p role="alert" className="text-xs font-medium text-[#8A2C2C]">
                {langError}
              </p>
            )}
          </section>

          <section className="bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2 text-[#234B36]">
              <ShieldCheck className="w-4 h-4" />
              <h2 className="font-display text-lg font-semibold text-[#202820]">
                {strings.settings.sessionSection}
              </h2>
            </div>
            <p className="text-xs text-[#565E55] leading-relaxed">
              {strings.settings.sessionBody}
            </p>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={handleVerify}
                disabled={verifying}
                className="w-full min-h-[42px] px-4 py-2 bg-[#F8F8F4] border border-[#D4D9CD] text-[#234B36] text-xs font-medium rounded-lg hover:bg-[#EFF1EA] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {verifying && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {verifying
                  ? strings.settings.verifying
                  : strings.settings.verifyButton}
              </button>
              {verifyResult && (
                <p
                  role="status"
                  className={`text-xs font-medium ${
                    verifyResult.ok ? 'text-[#234B36]' : 'text-[#8A2C2C]'
                  }`}
                >
                  {verifyResult.text}
                </p>
              )}
              <button
                type="button"
                onClick={async () => {
                  setSigningOut(true);
                  await onLogout();
                }}
                disabled={signingOut}
                className="w-full min-h-[42px] px-4 py-2 border border-[#DFB6B6] text-[#8A2C2C] text-xs font-medium rounded-lg hover:bg-[#FDF4F4] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <LogOut className="w-3.5 h-3.5" />
                {strings.settings.logoutButton}
              </button>
            </div>
          </section>
        </div>
      </div>
    </motion.div>
  );
}
