import { useEffect, useState } from 'react';

export type ViewportClass = 'mobile' | 'tablet' | 'desktop';

export interface ViewportMetrics {
  viewportClass: ViewportClass;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  isCoarsePointer: boolean;
  width: number;
}

function measureViewport(): ViewportMetrics {
  if (typeof window === 'undefined') {
    return {
      viewportClass: 'desktop',
      isMobile: false,
      isTablet: false,
      isDesktop: true,
      isCoarsePointer: false,
      width: 1280
    };
  }

  const width = window.innerWidth || 1280;
  const viewportClass: ViewportClass =
    width < 768 ? 'mobile' : width < 1200 ? 'tablet' : 'desktop';
  const isCoarsePointer =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(pointer: coarse)').matches
      : false;

  return {
    viewportClass,
    isMobile: viewportClass === 'mobile',
    isTablet: viewportClass === 'tablet',
    isDesktop: viewportClass === 'desktop',
    isCoarsePointer,
    width
  };
}

/**
 * Unified 3-tier responsive viewport hook cleanly covering Desktop (>=1200),
 * iPad / Tablet (768-1199, solving the legacy 768-1023 dead zone), and Mobile (<768).
 */
export function useViewportClass(): ViewportMetrics {
  const [metrics, setMetrics] = useState<ViewportMetrics>(measureViewport);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const update = () => setMetrics(measureViewport());
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, []);

  return metrics;
}
