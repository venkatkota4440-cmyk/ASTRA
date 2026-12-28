import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

interface PasswordInputProps {
  id: string;
  name?: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  autoComplete?: string;
  disabled?: boolean;
  error?: string;
  showLabel: string;
  hideLabel: string;
  required?: boolean;
}

export function PasswordInput({
  id,
  name,
  label,
  value,
  onChange,
  placeholder,
  autoComplete,
  disabled,
  error,
  showLabel,
  hideLabel,
  required,
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className="block text-[13px] font-medium text-[#202820]"
      >
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          name={name}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          disabled={disabled}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`w-full min-h-[46px] pl-3.5 pr-12 py-2.5 bg-[#FFFFFF] border rounded-lg text-sm text-[#202820] placeholder:text-[#777F76] transition-colors outline-none ${
            error
              ? 'border-[#A63A3A] focus:border-[#8C2B2B]'
              : 'border-[#D8DDD1] focus:border-[#234B36]'
          } disabled:opacity-60 disabled:cursor-not-allowed`}
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          disabled={disabled}
          aria-label={visible ? hideLabel : showLabel}
          className="absolute right-0 top-0 bottom-0 min-w-[44px] flex items-center justify-center text-[#565E55] hover:text-[#234B36] transition-colors cursor-pointer disabled:opacity-50"
        >
          {visible ? (
            <EyeOff className="w-4 h-4" strokeWidth={1.8} />
          ) : (
            <Eye className="w-4 h-4" strokeWidth={1.8} />
          )}
        </button>
      </div>
      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs text-[#9A2E2E]">
          {error}
        </p>
      )}
    </div>
  );
}
