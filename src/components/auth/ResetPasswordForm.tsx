import { FormEvent, useRef, useState } from 'react';
import { SupabaseClient } from '@supabase/supabase-js';
import { Check, Loader2 } from 'lucide-react';
import { AuthStrings } from '../../i18n/authTranslations';
import { classifyAuthError, useAuthCooldown } from '../../lib/authCooldown';
import { PasswordInput } from './PasswordInput';

interface ResetPasswordFormProps {
  supabase: SupabaseClient;
  strings: AuthStrings;
  onComplete: () => void;
}

export function ResetPasswordForm({
  supabase,
  strings,
  onComplete,
}: ResetPasswordFormProps) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorDetail, setErrorDetail] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const inFlightRef = useRef(false);
  const { remainingSeconds, isCoolingDown, startCooldown, clearCooldown } =
    useAuthCooldown('reset');

  const isStrong =
    password.length >= 8 &&
    /[A-Z]/.test(password) &&
    /[a-z]/.test(password) &&
    /[0-9]/.test(password);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (inFlightRef.current || submitting || isCoolingDown) return;
    setError(null);
    setErrorDetail(null);
    if (!isStrong) {
      setError(strings.validation.passwordWeak);
      return;
    }
    if (password !== confirm) {
      setError(strings.validation.confirmMismatch);
      return;
    }
    inFlightRef.current = true;
    setSubmitting(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) {
        const classified = classifyAuthError(updateError, strings.validation);
        setError(classified.message);
        setErrorDetail(classified.detail);
        if (classified.isRateLimited) {
          startCooldown(classified.cooldownSeconds);
        }
        return;
      }
      clearCooldown();
      setDone(true);
    } catch {
      setError(strings.validation.genericError);
    } finally {
      inFlightRef.current = false;
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="space-y-6 py-4">
        <div className="w-11 h-11 rounded-full bg-[#E6EFE8] text-[#234B36] flex items-center justify-center">
          <Check className="w-5 h-5" />
        </div>
        <div className="space-y-1.5">
          <h2 className="font-display text-2xl font-semibold text-[#202820]">
            {strings.reset.successTitle}
          </h2>
          <p className="text-sm text-[#565E55]">{strings.reset.successBody}</p>
        </div>
        <button
          type="button"
          onClick={onComplete}
          className="w-full min-h-[46px] px-5 py-2.5 bg-[#234B36] text-white text-sm font-medium rounded-lg hover:bg-[#1B3B2A] cursor-pointer"
        >
          {strings.reset.continueButton}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#202820]">
          {strings.reset.heading}
        </h2>
        <p className="text-sm text-[#565E55]">{strings.reset.description}</p>
      </div>

      {(error || isCoolingDown) && (
        <div
          role="alert"
          className="bg-[#FDF4F4] border border-[#DFB6B6] rounded-lg px-4 py-3 text-xs font-medium text-[#8A2C2C] leading-relaxed space-y-1"
        >
          {error && <p>{error}</p>}
          {errorDetail && (
            <p className="text-[11px] font-normal text-[#7A3535] opacity-90">
              {errorDetail}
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

      <form onSubmit={handleSubmit} className="space-y-4">
        <PasswordInput
          id="reset-new-password"
          label={strings.reset.newPasswordLabel}
          value={password}
          onChange={setPassword}
          autoComplete="new-password"
          disabled={submitting}
          showLabel={strings.login.showPassword}
          hideLabel={strings.login.hidePassword}
          required
        />
        <PasswordInput
          id="reset-confirm-password"
          label={strings.reset.confirmLabel}
          value={confirm}
          onChange={setConfirm}
          autoComplete="new-password"
          disabled={submitting}
          showLabel={strings.login.showPassword}
          hideLabel={strings.login.hidePassword}
          required
        />
        <button
          type="submit"
          disabled={submitting || isCoolingDown}
          className="w-full min-h-[48px] px-5 py-3 bg-[#234B36] text-white text-sm font-medium rounded-lg hover:bg-[#1B3B2A] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
          {submitting
            ? strings.reset.submitting
            : isCoolingDown
            ? strings.validation.retryCountdown.replace(
                '{seconds}',
                String(remainingSeconds)
              )
            : strings.reset.submit}
        </button>
      </form>
    </div>
  );
}
