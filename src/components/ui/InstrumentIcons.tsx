import React from 'react';

export interface InstrumentIconProps {
  className?: string;
}

/**
 * Refined inlaid headstock diamond + triple string hairlines brand mark.
 */
export const BrandCrestMark: React.FC<InstrumentIconProps> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 28 28"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <rect
      x="1.5"
      y="1.5"
      width="25"
      height="25"
      rx="6"
      stroke="currentColor"
      strokeOpacity="0.28"
      strokeWidth="1.25"
    />
    <line x1="6" y1="9.5" x2="22" y2="9.5" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.15" />
    <line x1="6" y1="14" x2="22" y2="14" stroke="var(--pg-accent-amber)" strokeOpacity="0.85" strokeWidth="1.4" />
    <line x1="6" y1="18.5" x2="22" y2="18.5" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.15" />
    <polygon
      points="14,6.5 18,14 14,21.5 10,14"
      fill="var(--pg-bg-deep)"
      stroke="var(--pg-accent-amber)"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <circle cx="14" cy="14" r="1.4" fill="var(--pg-accent-amber)" />
  </svg>
);

export const SteelBarIcon: React.FC<InstrumentIconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className={className}>
    <rect x="6.5" y="2.5" width="7" height="15" rx="3.5" stroke="currentColor" strokeWidth="1.6" />
    <line x1="9" y1="5.5" x2="9" y2="14.5" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.2" strokeLinecap="round" />
  </svg>
);

export const PedalTreadleIcon: React.FC<InstrumentIconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className={className}>
    <rect x="5" y="3" width="10" height="14" rx="2" stroke="currentColor" strokeWidth="1.6" />
    <line x1="7.5" y1="7" x2="12.5" y2="7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    <line x1="7.5" y1="10" x2="12.5" y2="10" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    <line x1="7.5" y1="13" x2="12.5" y2="13" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

export const KneeLeverIcon: React.FC<InstrumentIconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className={className}>
    <line x1="4" y1="5" x2="16" y2="5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M10 5v10l3.5-2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="10" cy="15.5" r="1.4" fill="currentColor" />
  </svg>
);

export const NeckStringsIcon: React.FC<InstrumentIconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className={className}>
    <line x1="2.5" y1="5" x2="17.5" y2="5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    <line x1="2.5" y1="10" x2="17.5" y2="10" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    <line x1="2.5" y1="15" x2="17.5" y2="15" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    <line x1="7" y1="3" x2="7" y2="17" stroke="currentColor" strokeOpacity="0.65" strokeWidth="1.3" />
    <line x1="13" y1="3" x2="13" y2="17" stroke="currentColor" strokeOpacity="0.65" strokeWidth="1.3" />
  </svg>
);

export const StaffClefIcon: React.FC<InstrumentIconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className={className}>
    <line x1="2.5" y1="6" x2="17.5" y2="6" stroke="currentColor" strokeOpacity="0.5" strokeWidth="1.2" />
    <line x1="2.5" y1="10" x2="17.5" y2="10" stroke="currentColor" strokeOpacity="0.5" strokeWidth="1.2" />
    <line x1="2.5" y1="14" x2="17.5" y2="14" stroke="currentColor" strokeOpacity="0.5" strokeWidth="1.2" />
    <ellipse cx="8" cy="13.5" rx="2.6" ry="2" transform="rotate(-18 8 13.5)" fill="currentColor" />
    <line x1="10.2" y1="13" x2="10.2" y2="4.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M10.2 4.5c2.5.8 3.6 2.3 3.2 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

export const PickRollIcon: React.FC<InstrumentIconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className={className}>
    <circle cx="4.5" cy="14" r="1.7" fill="currentColor" />
    <circle cx="10" cy="9.5" r="1.7" fill="currentColor" />
    <circle cx="15.5" cy="6" r="1.7" fill="currentColor" />
    <path d="M5.7 13L8.8 10.4M11.2 8.7L14.2 6.8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);
