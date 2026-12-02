import React from 'react';

/**
 * Subtle hexagonal cellular lattice pattern for scientific backgrounds.
 */
export function CellularLatticePattern({ className = '' }: { className?: string }) {
  return (
    <svg
      className={`pointer-events-none select-none ${className}`}
      aria-hidden="true"
      width="100%"
      height="100%"
    >
      <defs>
        <pattern id="bio-hex-lattice" width="56" height="48.5" patternUnits="userSpaceOnUse">
          <path
            d="M14 0L28 8.08V24.25L14 32.33L0 24.25V8.08L14 0ZM42 16.17L56 24.25V40.42L42 48.5L28 40.42V24.25L42 16.17Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.75"
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#bio-hex-lattice)" />
    </svg>
  );
}

/**
 * Refined DNA double-helix architectural line art for hero & auth sidebars.
 */
export function DnaHelixIllustration({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 240 420"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`pointer-events-none select-none ${className}`}
      aria-hidden="true"
    >
      <path
        d="M50 20C140 70 190 120 190 170C190 220 50 250 50 300C50 350 140 385 190 410"
        stroke="url(#dna-grad-1)"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M190 20C100 70 50 120 50 170C50 220 190 250 190 300C190 350 100 385 50 410"
        stroke="url(#dna-grad-2)"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      {[
        { y: 55, x1: 88, x2: 152 },
        { y: 95, x1: 68, x2: 172 },
        { y: 135, x1: 56, x2: 184 },
        { y: 175, x1: 62, x2: 178 },
        { y: 215, x1: 95, x2: 145 },
        { y: 255, x1: 66, x2: 174 },
        { y: 295, x1: 52, x2: 188 },
        { y: 335, x1: 68, x2: 172 },
        { y: 375, x1: 102, x2: 138 },
      ].map((rung, idx) => (
        <g key={idx}>
          <line
            x1={rung.x1}
            y1={rung.y}
            x2={rung.x2}
            y2={rung.y}
            stroke="currentColor"
            strokeOpacity="0.22"
            strokeWidth="1.5"
            strokeDasharray="4 3"
          />
          <circle cx={rung.x1} cy={rung.y} r="3.5" fill="#72CDEB" fillOpacity="0.8" />
          <circle cx={rung.x2} cy={rung.y} r="3.5" fill="#D5F45B" fillOpacity="0.85" />
        </g>
      ))}
      <defs>
        <linearGradient id="dna-grad-1" x1="50" y1="20" x2="190" y2="410" gradientUnits="userSpaceOnUse">
          <stop stopColor="#72CDEB" />
          <stop offset="0.5" stopColor="#3155D9" />
          <stop offset="1" stopColor="#D5F45B" />
        </linearGradient>
        <linearGradient id="dna-grad-2" x1="190" y1="20" x2="50" y2="410" gradientUnits="userSpaceOnUse">
          <stop stopColor="#D5F45B" />
          <stop offset="0.5" stopColor="#72CDEB" />
          <stop offset="1" stopColor="#3155D9" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/**
 * Minimal microscopic cell rings accent.
 */
export function CellOrganelleRings({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 260 260"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`pointer-events-none select-none ${className}`}
      aria-hidden="true"
    >
      <circle cx="130" cy="130" r="118" stroke="currentColor" strokeOpacity="0.12" strokeWidth="1.5" strokeDasharray="6 6" />
      <circle cx="130" cy="130" r="86" stroke="#72CDEB" strokeOpacity="0.28" strokeWidth="1.5" />
      <circle cx="130" cy="130" r="48" stroke="#D5F45B" strokeOpacity="0.35" strokeWidth="1.5" />
      <circle cx="130" cy="130" r="18" fill="#3155D9" fillOpacity="0.18" stroke="#3155D9" strokeOpacity="0.4" />
      <circle cx="216" cy="130" r="5" fill="#D5F45B" />
      <circle cx="72" cy="64" r="4" fill="#72CDEB" />
    </svg>
  );
}
