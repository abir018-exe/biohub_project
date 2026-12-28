'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { BioHubSpinner } from './biohub-loader';

export const BIOHUB_NAV_PULSE_EVENT = 'biohub:section-pulse';

export function triggerSectionPulse() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(BIOHUB_NAV_PULSE_EVENT));
  }
}

export function NavigationLoader() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [barVisible, setBarVisible] = useState(false);
  const [progress, setProgress] = useState(0);
  const [overlayVisible, setOverlayVisible] = useState(false);

  const trickleRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const overlayTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const failsafeRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = useCallback(() => {
    if (trickleRef.current) clearInterval(trickleRef.current);
    if (overlayTimerRef.current) clearTimeout(overlayTimerRef.current);
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    if (failsafeRef.current) clearTimeout(failsafeRef.current);
    trickleRef.current = null;
    overlayTimerRef.current = null;
    hideTimerRef.current = null;
    failsafeRef.current = null;
  }, []);

  const finishLoading = useCallback(() => {
    clearTimers();
    setOverlayVisible(false);
    setProgress(100);
    hideTimerRef.current = setTimeout(() => {
      setBarVisible(false);
      setProgress(0);
    }, 110);
  }, [clearTimers]);

  const startNavigation = useCallback(
    (withOverlay: boolean) => {
      clearTimers();
      setBarVisible(true);
      setProgress(38);

      trickleRef.current = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 92) return prev;
          const step = prev < 65 ? 16 : 6;
          return Math.min(92, prev + step);
        });
      }, 80);

      if (withOverlay) {
        overlayTimerRef.current = setTimeout(() => {
          setOverlayVisible(true);
        }, 650);
      }

      failsafeRef.current = setTimeout(() => {
        finishLoading();
      }, 3500);
    },
    [clearTimers, finishLoading]
  );

  // Finish loading whenever route or query params commit
  useEffect(() => {
    finishLoading();
    return () => clearTimers();
  }, [pathname, searchParams, finishLoading, clearTimers]);

  // Listen to internal link clicks, browser history back/forward, and in-page tab switches
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }

      const target = e.target as HTMLElement | null;
      const anchor = target?.closest('a[href]') as HTMLAnchorElement | null;
      if (!anchor) return;

      const rawHref = anchor.getAttribute('href');
      if (!rawHref) return;
      if (anchor.target === '_blank' || anchor.hasAttribute('download')) return;
      if (rawHref.startsWith('mailto:') || rawHref.startsWith('tel:') || rawHref.startsWith('javascript:')) {
        return;
      }

      // Hash-only section shift inside current page (e.g. Hero navbar #courses / #features)
      if (rawHref.startsWith('#')) {
        startNavigation(false);
        setTimeout(() => finishLoading(), 140);
        return;
      }

      try {
        const dest = new URL(anchor.href, window.location.href);
        if (dest.origin !== window.location.origin) return;

        // Auth signout or same-page hash jump
        if (dest.pathname === window.location.pathname && dest.search === window.location.search) {
          if (dest.hash && dest.hash !== window.location.hash) {
            startNavigation(false);
            setTimeout(() => finishLoading(), 140);
          }
          return;
        }

        // Full App Router navigation across Hero / Public / Student / Admin tabs
        startNavigation(true);
      } catch {
        // ignore invalid URL
      }
    };

    const handlePopState = () => {
      startNavigation(true);
    };

    const handlePulse = () => {
      startNavigation(false);
      setTimeout(() => finishLoading(), 120);
    };

    document.addEventListener('click', handleClick, true);
    window.addEventListener('popstate', handlePopState);
    window.addEventListener(BIOHUB_NAV_PULSE_EVENT, handlePulse);

    return () => {
      document.removeEventListener('click', handleClick, true);
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener(BIOHUB_NAV_PULSE_EVENT, handlePulse);
    };
  }, [startNavigation, finishLoading]);

  if (!barVisible && !overlayVisible) return null;

  return (
    <>
      {/* Sleek glowing top progress bar */}
      {barVisible && (
        <div
          className="fixed top-0 left-0 right-0 z-[120] h-[3.5px] pointer-events-none bg-transparent"
          role="progressbar"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full bg-gradient-to-r from-navy via-primary via-60% to-lime shadow-[0_0_12px_rgba(49,85,217,0.65)] transition-[width] duration-200 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}

      {/* Lightweight floating indicator only for slow SSR transitions (>650ms) */}
      {overlayVisible && (
        <div className="fixed bottom-5 right-5 z-[110] pointer-events-none">
          <div className="rounded-2xl bg-white/95 border border-primary/15 shadow-elevated px-4 py-2.5 flex items-center gap-3 animate-tab-in">
            <BioHubSpinner size="sm" />
            <div className="text-xs font-heading font-bold text-navy">Loading...</div>
          </div>
        </div>
      )}
    </>
  );
}
