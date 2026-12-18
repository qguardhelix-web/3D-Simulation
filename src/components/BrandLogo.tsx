interface BrandLogoProps {
  className?: string;
}

/** Bespoke QGUARD HELIX geometric emblem: octagonal defense frame + twin quantum helix strands */
export function BrandLogo({ className = 'w-7 h-7' }: BrandLogoProps) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="qh-cyan" x1="4" y1="4" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop stopColor="#22d3ee" />
          <stop offset="1" stopColor="#38bdf8" />
        </linearGradient>
        <linearGradient id="qh-violet" x1="32" y1="4" x2="4" y2="32" gradientUnits="userSpaceOnUse">
          <stop stopColor="#a855f7" />
          <stop offset="1" stopColor="#22d3ee" />
        </linearGradient>
      </defs>
      {/* Octagonal shield contour */}
      <path
        d="M12.5 3.5H23.5L32.5 12.5V23.5L23.5 32.5H12.5L3.5 23.5V12.5L12.5 3.5Z"
        stroke="url(#qh-cyan)"
        strokeWidth="1.75"
        strokeLinejoin="round"
        fill="#081224"
      />
      {/* Twin intertwined helix strands */}
      <path
        d="M12.5 9.5C12.5 14 23.5 14 23.5 18C23.5 22 12.5 22 12.5 26.5"
        stroke="url(#qh-cyan)"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="M23.5 9.5C23.5 14 12.5 14 12.5 18C12.5 22 23.5 22 23.5 26.5"
        stroke="url(#qh-violet)"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      {/* Base-pair bridges */}
      <line x1="14.5" y1="11.5" x2="21.5" y2="11.5" stroke="#94a3b8" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="15.2" y1="18" x2="20.8" y2="18" stroke="#e2e8f0" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="14.5" y1="24.5" x2="21.5" y2="24.5" stroke="#94a3b8" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}
