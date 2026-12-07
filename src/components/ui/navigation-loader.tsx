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
    }, 240);
  }, [clearTimers]);

  const startNavigation = useCallback(
    (withOverlay: boolean) => {
      clearTimers();
      setBarVisible(true);
      setProgress(18);

      trickleRef.current = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 88) return prev;
          const step = prev < 45 ? 12 : prev < 70 ? 6 : 2;
          return Math.min(88, prev + step);
        });
      }, 140);

      if (withOverlay) {
        overlayTimerRef.current = setTimeout(() => {
          setOverlayVisible(true);
        }, 110);
      }

      failsafeRef.current = setTimeout(() => {
        finishLoading();
      }, 8000);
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
        setTimeout(() => finishLoading(), 360);
        return;
      }

      try {
        const dest = new URL(anchor.href, window.location.href);
        if (dest.origin !== window.location.origin) return;

        // Auth signout or same-page hash jump
        if (dest.pathname === window.location.pathname && dest.search === window.location.search) {
          if (dest.hash && dest.hash !== window.location.hash) {
            startNavigation(false);
            setTimeout(() => finishLoading(), 360);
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
      setTimeout(() => finishLoading(), 280);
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

      {/* Branded floating BioHub orbital loader for slower page/SSR shifts */}
      {overlayVisible && (
        <div className="fixed inset-0 z-[110] pointer-events-none flex items-center justify-center bg-navy/[0.08] backdrop-blur-[1.5px] transition-opacity duration-200">
          <div className="rounded-3xl bg-white/95 border border-primary/15 shadow-elevated px-7 py-5 flex items-center gap-4 animate-tab-in">
            <BioHubSpinner size="md" />
            <div>
              <div className="font-heading font-extrabold text-sm text-navy">BioHub LMS</div>
              <div className="text-xs text-muted-foreground font-medium">Loading view...</div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
