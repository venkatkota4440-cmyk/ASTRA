import { useState } from 'react';
import { Sprout } from 'lucide-react';

interface AppImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  loading?: 'eager' | 'lazy';
}

export function AppImage({
  src,
  alt,
  className = '',
  fallbackTitle,
  loading = 'lazy',
}: AppImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-[#E8EAE3] text-[#234B36] ${className}`}
      >
        <Sprout className="w-8 h-8 opacity-60 mb-2" strokeWidth={1.5} />
        {fallbackTitle && (
          <span className="text-xs font-medium text-[#565E55] px-4 text-center">
            {fallbackTitle}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      loading={loading}
      decoding="async"
    />
  );
}
