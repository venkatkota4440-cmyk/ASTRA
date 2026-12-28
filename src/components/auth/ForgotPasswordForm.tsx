import { FormEvent, useRef, useState } from 'react';
import { SupabaseClient } from '@supabase/supabase-js';
import { ArrowLeft, Check, Loader2 } from 'lucide-react';
import { AuthConfig } from '../../types/auth';
import { AuthStrings } from '../../i18n/authTranslations';
import { classifyAuthError, useAuthCooldown } from '../../lib/authCooldown';

interface ForgotPasswordFormProps {
  supabase: SupabaseClient | null;
  authConfig: AuthConfig;
  strings: AuthStrings;
  onBackToLogin: () => void;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ForgotPasswordForm({
  supabase,
  authConfig,
  strings,
  onBackToLogin,
}: ForgotPasswordFormProps) {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [formErrorDetail, setFormErrorDetail] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const inFlightRef = useRef(false);
  const { remainingSeconds, isCoolingDown, startCooldown } =
    useAuthCooldown('forgot');

  const isReady = Boolean(supabase && authConfig.configured);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (inFlightRef.current || submitting || isCoolingDown) return;
    setEmailError(null);
    setFormError(null);
    setFormErrorDetail(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setEmailError(strings.validation.emailRequired);
      return;
    }
    if (!EMAIL_REGEX.test(cleanEmail)) {
      setEmailError(strings.validation.emailInvalid);
      return;
    }
    if (!supabase || !authConfig.configured) {
      setFormError(strings.setupBanner.title);
      return;
    }

    inFlightRef.current = true;
    setSubmitting(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: `${window.location.origin}/?recovery=1`,
      });
      if (error) {
        const classified = classifyAuthError(error, strings.validation);
        setFormError(classified.message);
        setFormErrorDetail(classified.detail);
        if (classified.isRateLimited) {
          startCooldown(classified.cooldownSeconds);
        }
        return;
      }
      // Enforce a 60s cooldown after sending a reset email so Supabase email limits are respected
      startCooldown(60);
      setSent(true);
    } catch {
      setFormError(strings.validation.genericError);
    } finally {
      inFlightRef.current = false;
      setSubmitting(false);
    }
  };

  if (sent) {
    return (
      <div className="space-y-6 py-4">
        <div className="w-11 h-11 rounded-full bg-[#E6EFE8] text-[#234B36] flex items-center justify-center">
          <Check className="w-5 h-5" />
        </div>
        <div className="space-y-2">
          <h2 className="font-display text-2xl font-semibold text-[#202820]">
            {strings.forgot.sentTitle}
          </h2>
          <p className="text-sm text-[#565E55] leading-relaxed">
            {strings.forgot.sentBody}
          </p>
        </div>
        <button
          type="button"
          onClick={onBackToLogin}
          className="w-full min-h-[46px] px-5 py-2.5 bg-[#234B36] text-white text-sm font-medium rounded-lg hover:bg-[#1B3B2A] transition-colors cursor-pointer"
        >
          {strings.forgot.backToLogin}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={onBackToLogin}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#565E55] hover:text-[#234B36] cursor-pointer transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        {strings.forgot.backToLogin}
      </button>

      <div className="space-y-1.5">
        <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#202820]">
          {strings.forgot.heading}
        </h2>
        <p className="text-sm text-[#565E55] leading-relaxed">
          {strings.forgot.description}
        </p>
      </div>

      {!isReady && (
        <div
          role="status"
          className="bg-[#FFFFFF] border border-[#D5A85C] rounded-lg p-4 text-xs text-[#565E55] leading-relaxed"
        >
          <p className="font-semibold text-[#202820] mb-1">
            {strings.setupBanner.title}
          </p>
          <p>{strings.setupBanner.body}</p>
        </div>
      )}

      {(formError || isCoolingDown) && (
        <div
          role="alert"
          className="bg-[#FDF4F4] border border-[#DFB6B6] rounded-lg px-4 py-3 text-xs font-medium text-[#8A2C2C] leading-relaxed space-y-1"
        >
          {formError && <p>{formError}</p>}
          {formErrorDetail && (
            <p className="text-[11px] font-normal text-[#7A3535] opacity-90">
              {formErrorDetail}
            </p>
          )}
          {isCoolingDown && (
            <p className="text-[11px] font-semibold tabular-nums">
              {strings.validation.retryCountdown.replace(
                '{seconds}',
                String(remainingSeconds)
              )}
            </p>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <label
            htmlFor="forgot-email"
            className="block text-[13px] font-medium text-[#202820]"
          >
            {strings.forgot.emailLabel}
          </label>
          <input
            id="forgot-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={strings.forgot.emailPlaceholder}
            disabled={submitting || !isReady}
            aria-invalid={Boolean(emailError)}
            className={`w-full min-h-[46px] px-3.5 py-2.5 bg-[#FFFFFF] border rounded-lg text-sm text-[#202820] placeholder:text-[#777F76] outline-none transition-colors ${
              emailError
                ? 'border-[#A63A3A]'
                : 'border-[#D8DDD1] focus:border-[#234B36]'
            } disabled:opacity-60 disabled:cursor-not-allowed`}
          />
          {emailError && (
            <p role="alert" className="text-xs text-[#9A2E2E]">
              {emailError}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting || isCoolingDown || !isReady}
          className="w-full min-h-[48px] px-5 py-3 bg-[#234B36] text-white text-sm font-medium rounded-lg hover:bg-[#1B3B2A] active:scale-[0.99] transition-all inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed"
        >
          {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
          {submitting
            ? strings.forgot.submitting
            : isCoolingDown
            ? strings.validation.retryCountdown.replace(
                '{seconds}',
                String(remainingSeconds)
              )
            : strings.forgot.submit}
        </button>
      </form>
    </div>
  );
}
