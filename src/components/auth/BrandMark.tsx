interface BrandMarkProps {
  className?: string;
}

/**
 * Minimal original PantaMitra AI leaf-horizon mark.
 */
export function BrandMark({ className = 'w-6 h-6' }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M14 23V12"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d="M14 13C14 8.2 17.8 5 22.5 5C22.5 9.8 19.2 13 14 13Z"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path
        d="M14 16C14 12.1 10.7 9.5 6.5 9.5C6.5 13.4 9.5 16 14 16Z"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path
        d="M7 23H21"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}
