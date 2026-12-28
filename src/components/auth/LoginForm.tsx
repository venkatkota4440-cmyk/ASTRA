import { FormEvent, useRef, useState } from 'react';
import { SupabaseClient } from '@supabase/supabase-js';
import { Loader2 } from 'lucide-react';
import { AuthConfig } from '../../types/auth';
import { AuthStrings } from '../../i18n/authTranslations';
import { classifyAuthError, useAuthCooldown } from '../../lib/authCooldown';
import { PasswordInput } from './PasswordInput';

interface LoginFormProps {
  supabase: SupabaseClient | null;
  authConfig: AuthConfig;
  strings: AuthStrings;
  onSwitchToSignup: () => void;
  onSwitchToForgot: () => void;
  onAuthenticated: () => Promise<void>;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\+?[0-9\s-]{10,15}$/;

export function LoginForm({
  supabase,
  authConfig,
  strings,
  onSwitchToSignup,
  onSwitchToForgot,
  onAuthenticated,
}: LoginFormProps) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberSession, setRememberSession] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    identifier?: string;
    password?: string;
  }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [formErrorDetail, setFormErrorDetail] = useState<string | null>(null);
  const inFlightRef = useRef(false);
  const { remainingSeconds, isCoolingDown, startCooldown, clearCooldown } =
    useAuthCooldown('login');

  const isReady = Boolean(supabase && authConfig.configured);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (inFlightRef.current || submitting || isCoolingDown) return;
    setFormError(null);
    setFormErrorDetail(null);
    const trimmed = identifier.trim();
    const errors: { identifier?: string; password?: string } = {};

    const looksLikeEmail = EMAIL_REGEX.test(trimmed);
    const looksLikePhone =
      authConfig.phoneAuthEnabled && PHONE_REGEX.test(trimmed.replace(/\s+/g, ''));

    if (!trimmed) {
      errors.identifier = strings.validation.emailRequired;
    } else if (!looksLikeEmail && !looksLikePhone) {
      errors.identifier = strings.validation.emailInvalid;
    }

    if (!password) {
      errors.password = strings.validation.passwordRequired;
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    if (!supabase || !authConfig.configured) {
      setFormError(strings.setupBanner.title);
      return;
    }

    inFlightRef.current = true;
    setSubmitting(true);
    try {
      const credentials = looksLikePhone
        ? { phone: trimmed.replace(/\s+/g, ''), password }
        : { email: trimmed.toLowerCase(), password };

      const { data, error } = await supabase.auth.signInWithPassword(credentials);
      if (error || !data.session) {
        const classified = classifyAuthError(error, strings.validation);
        setFormError(classified.message);
        setFormErrorDetail(classified.detail);
        if (classified.isRateLimited) {
          startCooldown(classified.cooldownSeconds);
        }
        return;
      }

      clearCooldown();

      // Track session persistence preference for tab-close sign-out when unchecked
      try {
        window.localStorage.setItem(
          'pantamitra_remember_me',
          rememberSession ? '1' : '0'
        );
        window.sessionStorage.setItem('pantamitra_tab_alive', '1');
      } catch {
        // Ignore storage error
      }

      await onAuthenticated();
    } catch {
      setFormError(strings.validation.genericError);
    } finally {
      inFlightRef.current = false;
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (
      inFlightRef.current ||
      googleLoading ||
      submitting ||
      isCoolingDown ||
      !supabase ||
      !authConfig.googleEnabled
    ) {
      return;
    }
    inFlightRef.current = true;
    setFormError(null);
    setFormErrorDetail(null);
    setGoogleLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin,
        },
      });
      if (error) {
        const classified = classifyAuthError(error, strings.validation);
        setFormError(classified.message);
        setFormErrorDetail(classified.detail);
        if (classified.isRateLimited) {
          startCooldown(classified.cooldownSeconds);
        }
        inFlightRef.current = false;
        setGoogleLoading(false);
      }
    } catch {
      setFormError(strings.validation.genericError);
      inFlightRef.current = false;
      setGoogleLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#202820]">
          {strings.login.heading}
        </h2>
        <p className="text-sm text-[#565E55] leading-relaxed">
          {strings.login.description}
        </p>
      </div>

      {!isReady && (
        <div
          role="status"
          className="bg-[#FFFFFF] border border-[#D5A85C] rounded-lg p-4 space-y-1.5 text-xs leading-relaxed"
        >
          <p className="font-semibold text-[#202820]">
            {strings.setupBanner.title}
          </p>
          <p className="text-[#565E55]">{strings.setupBanner.body}</p>
          <p className="text-[#234B36] font-medium">{strings.setupBanner.hint}</p>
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
            htmlFor="login-identifier"
            className="block text-[13px] font-medium text-[#202820]"
          >
            {authConfig.phoneAuthEnabled
              ? strings.login.identifierPhoneOrEmailLabel
              : strings.login.identifierEmailLabel}
          </label>
          <input
            id="login-identifier"
            name="email"
            type={authConfig.phoneAuthEnabled ? 'text' : 'email'}
            autoComplete={authConfig.phoneAuthEnabled ? 'username' : 'email'}
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder={
              authConfig.phoneAuthEnabled
                ? strings.login.identifierPhoneOrEmailPlaceholder
                : strings.login.identifierEmailPlaceholder
            }
            disabled={submitting || !isReady}
            aria-invalid={Boolean(fieldErrors.identifier)}
            aria-describedby={
              fieldErrors.identifier ? 'login-identifier-error' : undefined
            }
            className={`w-full min-h-[46px] px-3.5 py-2.5 bg-[#FFFFFF] border rounded-lg text-sm text-[#202820] placeholder:text-[#777F76] transition-colors outline-none ${
              fieldErrors.identifier
                ? 'border-[#A63A3A] focus:border-[#8C2B2B]'
                : 'border-[#D8DDD1] focus:border-[#234B36]'
            } disabled:opacity-60 disabled:cursor-not-allowed`}
          />
          {fieldErrors.identifier && (
            <p
              id="login-identifier-error"
              role="alert"
              className="text-xs text-[#9A2E2E]"
            >
              {fieldErrors.identifier}
            </p>
          )}
        </div>

        <PasswordInput
          id="login-password"
          name="password"
          label={strings.login.passwordLabel}
          value={password}
          onChange={setPassword}
          placeholder={strings.login.passwordPlaceholder}
          autoComplete="current-password"
          disabled={submitting || !isReady}
          error={fieldErrors.password}
          showLabel={strings.login.showPassword}
          hideLabel={strings.login.hidePassword}
          required
        />

        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <label className="inline-flex items-center gap-2 text-xs text-[#565E55] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={rememberSession}
              onChange={(e) => setRememberSession(e.target.checked)}
              disabled={!isReady}
              className="w-4 h-4 accent-[#234B36] rounded cursor-pointer"
            />
            <span>{strings.login.rememberLabel}</span>
          </label>

          <button
            type="button"
            onClick={onSwitchToForgot}
            className="text-xs font-medium text-[#234B36] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
          >
            {strings.login.forgotLink}
          </button>
        </div>

        <button
          type="submit"
          disabled={submitting || isCoolingDown || !isReady}
          className="w-full min-h-[48px] px-5 py-3 bg-[#234B36] text-white text-sm font-medium rounded-lg hover:bg-[#1B3B2A] active:scale-[0.99] transition-all inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed"
        >
          {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
          {submitting
            ? strings.login.submitting
            : isCoolingDown
            ? strings.validation.retryCountdown.replace(
                '{seconds}',
                String(remainingSeconds)
              )
            : strings.login.submit}
        </button>
      </form>

      {/* Google sign-in shown ONLY if explicitly configured in Supabase */}
      {authConfig.googleEnabled && isReady && (
        <div className="space-y-4">
          <div className="flex items-center gap-3 text-xs text-[#565E55]">
            <span className="h-[1px] flex-1 bg-[#E8EAE3]" aria-hidden="true" />
            <span>{strings.login.divider}</span>
            <span className="h-[1px] flex-1 bg-[#E8EAE3]" aria-hidden="true" />
          </div>

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={googleLoading || submitting}
            className="w-full min-h-[46px] px-4 py-2.5 bg-[#FFFFFF] border border-[#D8DDD1] text-[#202820] text-sm font-medium rounded-lg hover:bg-[#EFF1EA] active:scale-[0.99] transition-all inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {googleLoading && <Loader2 className="w-4 h-4 animate-spin" />}
            {strings.login.googleButton}
          </button>
        </div>
      )}

      <p className="text-center text-xs text-[#565E55] pt-1">
        {strings.login.switchPrompt}{' '}
        <button
          type="button"
          onClick={onSwitchToSignup}
          className="font-medium text-[#234B36] hover:underline underline-offset-4 cursor-pointer"
        >
          {strings.login.switchAction}
        </button>
      </p>
    </div>
  );
}
