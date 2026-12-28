import { useCallback, useEffect, useState } from 'react';
import { AuthStrings } from '../i18n/authTranslations';

export interface ClassifiedAuthError {
  message: string;
  detail: string | null;
  isRateLimited: boolean;
  isEmailRateLimit: boolean;
  cooldownSeconds: number;
  rawCode: string | null;
  rawStatus: number | null;
}

interface SupabaseLikeAuthError {
  message?: string;
  code?: string;
  status?: number;
}

/**
 * Parses retry delay seconds if Supabase includes a phrase such as
 * "you can only request this after 48 seconds".
 */
export function parseRetryAfterSeconds(message: string): number | null {
  const secMatch = message.match(/after\s+(\d+)\s*second/i);
  if (secMatch) {
    const val = Number.parseInt(secMatch[1], 10);
    if (Number.isFinite(val) && val > 0) return Math.min(val, 300);
  }
  const minMatch = message.match(/after\s+(\d+)\s*minute/i);
  if (minMatch) {
    const val = Number.parseInt(minMatch[1], 10);
    if (Number.isFinite(val) && val > 0) return Math.min(val * 60, 600);
  }
  return null;
}

/**
 * Classifies a Supabase Auth error while preserving the actual error code/message
 * so users and engineers can distinguish hourly email caps from short request throttles.
 */
export function classifyAuthError(
  error: SupabaseLikeAuthError | null | undefined,
  strings: AuthStrings['validation']
): ClassifiedAuthError {
  const rawMessage = (error?.message || '').trim();
  const rawCode = error?.code ? String(error.code).trim() : null;
  const rawStatus = typeof error?.status === 'number' ? error.status : null;
  const msg = rawMessage.toLowerCase();
  const code = (rawCode || '').toLowerCase();

  // 1. Supabase email sending cap (built-in free-tier SMTP is limited to 2 emails/hour)
  if (
    code === 'over_email_send_rate_limit' ||
    msg.includes('email rate limit') ||
    msg.includes('over_email_send_rate_limit')
  ) {
    const parsed = parseRetryAfterSeconds(rawMessage);
    return {
      message: strings.emailRateLimited,
      detail: rawCode ? `${rawCode}${rawStatus ? ` (HTTP ${rawStatus})` : ''}` : rawMessage || null,
      isRateLimited: true,
      isEmailRateLimit: true,
      cooldownSeconds: parsed ?? 60,
      rawCode,
      rawStatus,
    };
  }

  // 2. Supabase per-second / per-IP request throttling (HTTP 429)
  if (
    rawStatus === 429 ||
    code === 'over_request_rate_limit' ||
    msg.includes('rate limit') ||
    msg.includes('too many requests') ||
    msg.includes('for security purposes, you can only request this after')
  ) {
    const parsed = parseRetryAfterSeconds(rawMessage);
    return {
      message: strings.rateLimited,
      detail: rawMessage
        ? `${rawMessage}${rawCode ? ` [${rawCode}]` : ''}`
        : rawCode || (rawStatus ? `HTTP ${rawStatus}` : null),
      isRateLimited: true,
      isEmailRateLimit: false,
      cooldownSeconds: parsed ?? 60,
      rawCode,
      rawStatus,
    };
  }

  // 3. Built-in free-tier SMTP restriction on unauthorized recipient addresses
  if (
    code === 'email_address_not_authorized' ||
    msg.includes('email address not authorized')
  ) {
    return {
      message: strings.emailNotAuthorized,
      detail: rawMessage || rawCode,
      isRateLimited: false,
      isEmailRateLimit: false,
      cooldownSeconds: 0,
      rawCode,
      rawStatus,
    };
  }

  if (
    code === 'invalid_credentials' ||
    msg.includes('invalid login credentials') ||
    msg.includes('invalid_credentials') ||
    msg.includes('invalid email or password')
  ) {
    return {
      message: strings.invalidCredentials,
      detail: null,
      isRateLimited: false,
      isEmailRateLimit: false,
      cooldownSeconds: 0,
      rawCode,
      rawStatus,
    };
  }

  if (
    code === 'user_already_exists' ||
    code === 'email_exists' ||
    msg.includes('user already registered') ||
    msg.includes('already exists') ||
    msg.includes('duplicate')
  ) {
    return {
      message: strings.duplicateEmail,
      detail: null,
      isRateLimited: false,
      isEmailRateLimit: false,
      cooldownSeconds: 0,
      rawCode,
      rawStatus,
    };
  }

  if (code === 'email_not_confirmed' || msg.includes('email not confirmed')) {
    return {
      message: strings.emailNotConfirmed,
      detail: null,
      isRateLimited: false,
      isEmailRateLimit: false,
      cooldownSeconds: 0,
      rawCode,
      rawStatus,
    };
  }

  if (
    code === 'weak_password' ||
    (msg.includes('password') && msg.includes('weak'))
  ) {
    return {
      message: strings.passwordWeak,
      detail: rawMessage || null,
      isRateLimited: false,
      isEmailRateLimit: false,
      cooldownSeconds: 0,
      rawCode,
      rawStatus,
    };
  }

  // Always surface the real Supabase Auth error message when unrecognized
  return {
    message: rawMessage || strings.genericError,
    detail:
      rawCode || rawStatus
        ? `${rawCode ?? 'auth_error'}${rawStatus ? ` (HTTP ${rawStatus})` : ''}`
        : null,
    isRateLimited: false,
    isEmailRateLimit: false,
    cooldownSeconds: 0,
    rawCode,
    rawStatus,
  };
}

function readStoredExpiry(storageKey: string): number {
  try {
    const raw = window.sessionStorage.getItem(storageKey);
    if (!raw) return 0;
    const expiresAt = Number.parseInt(raw, 10);
    return Number.isFinite(expiresAt) ? expiresAt : 0;
  } catch {
    return 0;
  }
}

function writeStoredExpiry(storageKey: string, expiresAt: number): void {
  try {
    if (expiresAt > Date.now()) {
      window.sessionStorage.setItem(storageKey, String(expiresAt));
    } else {
      window.sessionStorage.removeItem(storageKey);
    }
  } catch {
    // Ignore sessionStorage restrictions
  }
}

/**
 * Client-side retry cooldown persisted in sessionStorage so accidental refreshes
 * or repeated clicks do not immediately re-trigger a 429 rate-limited endpoint.
 */
export function useAuthCooldown(scopeKey: string) {
  const storageKey = `pantamitra_auth_cooldown_${scopeKey}`;
  const [expiresAt, setExpiresAt] = useState<number>(() =>
    typeof window !== 'undefined' ? readStoredExpiry(storageKey) : 0
  );
  const [now, setNow] = useState<number>(() => Date.now());

  useEffect(() => {
    if (expiresAt <= Date.now()) return;
    setNow(Date.now());
    const timer = window.setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= expiresAt) {
        writeStoredExpiry(storageKey, 0);
        setExpiresAt(0);
        window.clearInterval(timer);
      }
    }, 500);
    return () => window.clearInterval(timer);
  }, [expiresAt, storageKey]);

  const remainingSeconds = Math.max(0, Math.ceil((expiresAt - now) / 1000));

  const startCooldown = useCallback(
    (seconds: number) => {
      const safe = Math.max(5, Math.min(seconds, 600));
      const nextExpiry = Date.now() + safe * 1000;
      writeStoredExpiry(storageKey, nextExpiry);
      setNow(Date.now());
      setExpiresAt(nextExpiry);
    },
    [storageKey]
  );

  const clearCooldown = useCallback(() => {
    writeStoredExpiry(storageKey, 0);
    setExpiresAt(0);
  }, [storageKey]);

  return {
    remainingSeconds,
    isCoolingDown: remainingSeconds > 0,
    startCooldown,
    clearCooldown,
  };
}
