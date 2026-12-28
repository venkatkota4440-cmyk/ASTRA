import { FormEvent, useMemo, useRef, useState } from 'react';
import { SupabaseClient } from '@supabase/supabase-js';
import { Check, Loader2 } from 'lucide-react';
import { Language } from '../../types';
import { AuthConfig } from '../../types/auth';
import { AuthStrings } from '../../i18n/authTranslations';
import { classifyAuthError, useAuthCooldown } from '../../lib/authCooldown';
import { ensureFarmerProfile } from '../../lib/supabaseClient';
import { PasswordInput } from './PasswordInput';

interface SignupFormProps {
  supabase: SupabaseClient | null;
  authConfig: AuthConfig;
  strings: AuthStrings;
  defaultLanguage: Language;
  onLanguageChange: (lang: Language) => void;
  onSwitchToLogin: () => void;
  onOpenTerms: () => void;
  onAuthenticated: () => Promise<void>;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_DIGITS_REGEX = /^(?:\+?91)?[6-9]\d{9}$/;

interface FieldErrors {
  fullName?: string;
  email?: string;
  phone?: string;
  password?: string;
  confirmPassword?: string;
  terms?: string;
}

export function SignupForm({
  supabase,
  authConfig,
  strings,
  defaultLanguage,
  onLanguageChange,
  onSwitchToLogin,
  onOpenTerms,
  onAuthenticated,
}: SignupFormProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [preferredLanguage, setPreferredLanguage] =
    useState<Language>(defaultLanguage);
  const [agreedTerms, setAgreedTerms] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [formErrorDetail, setFormErrorDetail] = useState<string | null>(null);
  const [emailVerificationSent, setEmailVerificationSent] = useState(false);
  const inFlightRef = useRef(false);
  const { remainingSeconds, isCoolingDown, startCooldown, clearCooldown } =
    useAuthCooldown('signup');

  const isReady = Boolean(supabase && authConfig.configured);

  const passwordRules = useMemo(
    () => ({
      length: password.length >= 8,
      upper: /[A-Z]/.test(password),
      lower: /[a-z]/.test(password),
      number: /[0-9]/.test(password),
    }),
    [password]
  );

  const isPasswordStrong =
    passwordRules.length &&
    passwordRules.upper &&
    passwordRules.lower &&
    passwordRules.number;

  const handleLanguagePick = (lang: Language) => {
    setPreferredLanguage(lang);
    onLanguageChange(lang);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (inFlightRef.current || submitting || isCoolingDown) return;
    setFormError(null);
    setFormErrorDetail(null);

    const errors: FieldErrors = {};
    const cleanName = fullName.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.replace(/[\s-]/g, '');

    if (cleanName.length < 2) {
      errors.fullName = strings.validation.fullNameRequired;
    }
    if (!cleanEmail) {
      errors.email = strings.validation.emailRequired;
    } else if (!EMAIL_REGEX.test(cleanEmail)) {
      errors.email = strings.validation.emailInvalid;
    }
    if (cleanPhone && !PHONE_DIGITS_REGEX.test(cleanPhone)) {
      errors.phone = strings.validation.phoneInvalid;
    }
    if (!password) {
      errors.password = strings.validation.passwordRequired;
    } else if (!isPasswordStrong) {
      errors.password = strings.validation.passwordWeak;
    }
    if (confirmPassword !== password) {
      errors.confirmPassword = strings.validation.confirmMismatch;
    }
    if (!agreedTerms) {
      errors.terms = strings.validation.termsRequired;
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
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          emailRedirectTo: window.location.origin,
          data: {
            full_name: cleanName,
            phone: cleanPhone || null,
            preferred_language: preferredLanguage,
          },
        },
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

      // Supabase returns empty identities array when email is already registered (enumeration protection)
      if (
        data.user &&
        Array.isArray(data.user.identities) &&
        data.user.identities.length === 0
      ) {
        setFormError(strings.validation.duplicateEmail);
        return;
      }

      clearCooldown();

      // If immediate session is issued, ensure single farmer profile exists idempotently
      if (data.session && data.user) {
        await ensureFarmerProfile(supabase, data.user, {
          fullName: cleanName,
          phone: cleanPhone || undefined,
          preferredLanguage,
        });
        await onAuthenticated();
        return;
      }

      // Email confirmation required by Supabase project settings
      setEmailVerificationSent(true);
    } catch {
      setFormError(strings.validation.genericError);
    } finally {
      inFlightRef.current = false;
      setSubmitting(false);
    }
  };

  if (emailVerificationSent) {
    return (
      <div className="space-y-6 py-4">
        <div className="w-11 h-11 rounded-full bg-[#E6EFE8] text-[#234B36] flex items-center justify-center">
          <Check className="w-5 h-5" />
        </div>
        <div className="space-y-2">
          <h2 className="font-display text-2xl font-semibold text-[#202820]">
            {strings.signup.verifyEmailTitle}
          </h2>
          <p className="text-sm text-[#565E55] leading-relaxed">
            {strings.signup.verifyEmailBody}
          </p>
        </div>
        <button
          type="button"
          onClick={onSwitchToLogin}
          className="w-full min-h-[46px] px-5 py-2.5 bg-[#234B36] text-white text-sm font-medium rounded-lg hover:bg-[#1B3B2A] transition-colors cursor-pointer"
        >
          {strings.signup.backToLogin}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="space-y-1.5">
        <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#202820]">
          {strings.signup.heading}
        </h2>
        <p className="text-sm text-[#565E55] leading-relaxed">
          {strings.signup.description}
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

      <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
        {/* Full Name */}
        <div className="space-y-1">
          <label
            htmlFor="signup-name"
            className="block text-[13px] font-medium text-[#202820]"
          >
            {strings.signup.fullNameLabel}
          </label>
          <input
            id="signup-name"
            type="text"
            autoComplete="name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder={strings.signup.fullNamePlaceholder}
            disabled={submitting || !isReady}
            aria-invalid={Boolean(fieldErrors.fullName)}
            className={`w-full min-h-[44px] px-3.5 py-2 bg-[#FFFFFF] border rounded-lg text-sm text-[#202820] placeholder:text-[#777F76] outline-none transition-colors ${
              fieldErrors.fullName
                ? 'border-[#A63A3A]'
                : 'border-[#D8DDD1] focus:border-[#234B36]'
            } disabled:opacity-60 disabled:cursor-not-allowed`}
          />
          {fieldErrors.fullName && (
            <p role="alert" className="text-xs text-[#9A2E2E]">
              {fieldErrors.fullName}
            </p>
          )}
        </div>

        {/* Email */}
        <div className="space-y-1">
          <label
            htmlFor="signup-email"
            className="block text-[13px] font-medium text-[#202820]"
          >
            {strings.signup.emailLabel}
          </label>
          <input
            id="signup-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={strings.signup.emailPlaceholder}
            disabled={submitting || !isReady}
            aria-invalid={Boolean(fieldErrors.email)}
            className={`w-full min-h-[44px] px-3.5 py-2 bg-[#FFFFFF] border rounded-lg text-sm text-[#202820] placeholder:text-[#777F76] outline-none transition-colors ${
              fieldErrors.email
                ? 'border-[#A63A3A]'
                : 'border-[#D8DDD1] focus:border-[#234B36]'
            } disabled:opacity-60 disabled:cursor-not-allowed`}
          />
          {fieldErrors.email && (
            <p role="alert" className="text-xs text-[#9A2E2E]">
              {fieldErrors.email}
            </p>
          )}
        </div>

        {/* Mobile Number (Optional profile field — no Aadhaar collected) */}
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <label
              htmlFor="signup-phone"
              className="block text-[13px] font-medium text-[#202820]"
            >
              {strings.signup.phoneLabel}
            </label>
            <span className="text-xs text-[#565E55]">
              {strings.signup.phoneHint}
            </span>
          </div>
          <input
            id="signup-phone"
            type="tel"
            autoComplete="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder={strings.signup.phonePlaceholder}
            disabled={submitting || !isReady}
            aria-invalid={Boolean(fieldErrors.phone)}
            className={`w-full min-h-[44px] px-3.5 py-2 bg-[#FFFFFF] border rounded-lg text-sm text-[#202820] placeholder:text-[#777F76] outline-none transition-colors ${
              fieldErrors.phone
                ? 'border-[#A63A3A]'
                : 'border-[#D8DDD1] focus:border-[#234B36]'
            } disabled:opacity-60 disabled:cursor-not-allowed`}
          />
          {fieldErrors.phone && (
            <p role="alert" className="text-xs text-[#9A2E2E]">
              {fieldErrors.phone}
            </p>
          )}
        </div>

        {/* Preferred Language */}
        <div className="space-y-1.5">
          <span className="block text-[13px] font-medium text-[#202820]">
            {strings.signup.languageLabel}
          </span>
          <div
            role="radiogroup"
            aria-label={strings.signup.languageLabel}
            className="grid grid-cols-2 gap-1.5 p-1 bg-[#EFF1EA] rounded-lg border border-[#E8EAE3]"
          >
            {(
              [
                { id: 'te' as Language, label: strings.signup.langTelugu },
                { id: 'en' as Language, label: strings.signup.langEnglish },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={preferredLanguage === opt.id}
                onClick={() => handleLanguagePick(opt.id)}
                className={`min-h-[40px] px-3 py-1.5 text-xs font-medium rounded-md transition-all cursor-pointer whitespace-nowrap ${
                  preferredLanguage === opt.id
                    ? 'bg-[#FFFFFF] text-[#234B36] shadow-xs'
                    : 'text-[#565E55] hover:text-[#202820]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Password */}
        <div className="space-y-2">
          <PasswordInput
            id="signup-password"
            name="new-password"
            label={strings.signup.passwordLabel}
            value={password}
            onChange={setPassword}
            placeholder={strings.signup.passwordPlaceholder}
            autoComplete="new-password"
            disabled={submitting || !isReady}
            error={fieldErrors.password}
            showLabel={strings.login.showPassword}
            hideLabel={strings.login.hidePassword}
            required
          />
          {password.length > 0 && (
            <ul
              aria-label={strings.signup.strengthTitle}
              className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]"
            >
              {(
                [
                  { ok: passwordRules.length, label: strings.signup.rules.length },
                  { ok: passwordRules.upper, label: strings.signup.rules.upper },
                  { ok: passwordRules.lower, label: strings.signup.rules.lower },
                  { ok: passwordRules.number, label: strings.signup.rules.number },
                ] as const
              ).map((r) => (
                <li
                  key={r.label}
                  className={r.ok ? 'text-[#234B36] font-medium' : 'text-[#565E55]'}
                >
                  {r.ok ? '✓ ' : '· '}
                  {r.label}
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Confirm Password */}
        <PasswordInput
          id="signup-confirm"
          name="confirm-password"
          label={strings.signup.confirmPasswordLabel}
          value={confirmPassword}
          onChange={setConfirmPassword}
          placeholder={strings.signup.confirmPasswordPlaceholder}
          autoComplete="new-password"
          disabled={submitting || !isReady}
          error={fieldErrors.confirmPassword}
          showLabel={strings.login.showPassword}
          hideLabel={strings.login.hidePassword}
          required
        />

        {/* Terms & Privacy Checkbox */}
        <div className="space-y-1 pt-1">
          <label className="flex items-start gap-2.5 text-xs text-[#565E55] leading-relaxed cursor-pointer">
            <input
              type="checkbox"
              checked={agreedTerms}
              onChange={(e) => setAgreedTerms(e.target.checked)}
              disabled={submitting || !isReady}
              className="mt-0.5 w-4 h-4 accent-[#234B36] shrink-0 cursor-pointer"
            />
            <span>
              {strings.signup.termsPrefix}
              <button
                type="button"
                onClick={onOpenTerms}
                className="text-[#234B36] font-medium underline underline-offset-2 cursor-pointer"
              >
                {strings.signup.termsLink}
              </button>
              {strings.signup.termsMiddle}
              <button
                type="button"
                onClick={onOpenTerms}
                className="text-[#234B36] font-medium underline underline-offset-2 cursor-pointer"
              >
                {strings.signup.privacyLink}
              </button>
              {strings.signup.termsSuffix}
            </span>
          </label>
          {fieldErrors.terms && (
            <p role="alert" className="text-xs text-[#9A2E2E]">
              {fieldErrors.terms}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting || isCoolingDown || !isReady}
          className="w-full min-h-[48px] px-5 py-3 bg-[#234B36] text-white text-sm font-medium rounded-lg hover:bg-[#1B3B2A] active:scale-[0.99] transition-all inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed mt-2"
        >
          {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
          {submitting
            ? strings.signup.submitting
            : isCoolingDown
            ? strings.validation.retryCountdown.replace(
                '{seconds}',
                String(remainingSeconds)
              )
            : strings.signup.submit}
        </button>
      </form>

      <p className="text-center text-xs text-[#565E55] pt-1">
        {strings.signup.switchPrompt}{' '}
        <button
          type="button"
          onClick={onSwitchToLogin}
          className="font-medium text-[#234B36] hover:underline underline-offset-4 cursor-pointer"
        >
          {strings.signup.switchAction}
        </button>
      </p>
    </div>
  );
}
