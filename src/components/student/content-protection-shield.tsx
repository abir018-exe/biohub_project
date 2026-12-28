'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';

const PROTECTED_PREFIXES = [
  '/dashboard/student/live-classes',
  '/dashboard/student/study-materials',
  '/dashboard/student/ppts',
  '/dashboard/student/notes',
  '/dashboard/student/videos',
  '/dashboard/student/mock-tests',
];

export function StudentContentShield({
  studentName,
  studentEmail,
  children,
}: {
  studentName: string | null;
  studentEmail: string | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isProtected = useMemo(
    () => PROTECTED_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)),
    [pathname]
  );

  const [blackout, setBlackout] = useState(false);
  const blackoutTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const triggerTimedBlackout = (durationMs = 2500) => {
    if (blackoutTimerRef.current) {
      clearTimeout(blackoutTimerRef.current);
    }
    setBlackout(true);
    blackoutTimerRef.current = setTimeout(() => {
      if (document.hasFocus() && !document.hidden) {
        setBlackout(false);
      }
      blackoutTimerRef.current = null;
    }, durationMs);
  };

  useEffect(() => {
    if (!isProtected) {
      setBlackout(false);
      document.documentElement.classList.remove('biohub-protected-route');
      return;
    }

    document.documentElement.classList.add('biohub-protected-route');

    const handleVisibilityChange = () => {
      if (document.hidden) {
        setBlackout(true);
      } else if (document.hasFocus() && !blackoutTimerRef.current) {
        setBlackout(false);
      }
    };

    const handleWindowBlur = () => {
      // Allow embedded YouTube / video players to receive clicks without blacking out playback
      const activeTag = document.activeElement?.tagName;
      if (activeTag === 'IFRAME') return;
      setBlackout(true);
    };

    const handleWindowFocus = () => {
      if (!document.hidden && !blackoutTimerRef.current) {
        setBlackout(false);
      }
    };

    const handleKeyEvent = (e: KeyboardEvent) => {
      const key = e.key;
      const isPrintScreen = key === 'PrintScreen' || e.code === 'PrintScreen';
      const isMacScreenshot =
        e.metaKey && e.shiftKey && ['3', '4', '5', '6', 's', 'S'].includes(key);
      const isBrowserScreenshotOrInspect =
        (e.ctrlKey || e.metaKey) &&
        e.shiftKey &&
        ['s', 'S', 'i', 'I', 'j', 'J', 'c', 'C'].includes(key);
      const isPrintOrSave =
        (e.ctrlKey || e.metaKey) && ['p', 'P', 's', 'S', 'u', 'U'].includes(key);
      const isDevTools = key === 'F12';

      if (
        isPrintScreen ||
        isMacScreenshot ||
        isBrowserScreenshotOrInspect ||
        isPrintOrSave ||
        isDevTools
      ) {
        e.preventDefault();
        e.stopPropagation();
        if (isPrintScreen && navigator.clipboard?.writeText) {
          navigator.clipboard.writeText('').catch(() => {});
        }
        triggerTimedBlackout(2500);
      }
    };

    const handleBeforePrint = () => {
      setBlackout(true);
    };

    const handleAfterPrint = () => {
      if (document.hasFocus() && !document.hidden) {
        setBlackout(false);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('focus', handleWindowFocus);
    window.addEventListener('keydown', handleKeyEvent, true);
    window.addEventListener('keyup', handleKeyEvent, true);
    window.addEventListener('beforeprint', handleBeforePrint);
    window.addEventListener('afterprint', handleAfterPrint);

    return () => {
      document.documentElement.classList.remove('biohub-protected-route');
      if (blackoutTimerRef.current) {
        clearTimeout(blackoutTimerRef.current);
        blackoutTimerRef.current = null;
      }
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('focus', handleWindowFocus);
      window.removeEventListener('keydown', handleKeyEvent, true);
      window.removeEventListener('keyup', handleKeyEvent, true);
      window.removeEventListener('beforeprint', handleBeforePrint);
      window.removeEventListener('afterprint', handleAfterPrint);
    };
  }, [isProtected]);

  if (!isProtected) {
    return <>{children}</>;
  }

  const watermarkText = [studentName || 'BioHub Student', studentEmail]
    .filter(Boolean)
    .join(' • ');

  return (
    <div
      className="biohub-protected-content relative"
      onContextMenu={(e) => e.preventDefault()}
      onCopy={(e) => {
        const target = e.target as HTMLElement | null;
        if (target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA') return;
        e.preventDefault();
      }}
      onCut={(e) => {
        const target = e.target as HTMLElement | null;
        if (target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA') return;
        e.preventDefault();
      }}
      onDragStart={(e) => e.preventDefault()}
    >
      {/* Traceable user watermark across protected study tabs */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none fixed inset-0 z-[45] overflow-hidden opacity-[0.045]"
      >
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-12 -rotate-12 scale-125 py-10">
          {Array.from({ length: 15 }).map((_, idx) => (
            <div
              key={idx}
              className="text-xs sm:text-sm font-heading font-bold text-navy whitespace-nowrap text-center"
            >
              {watermarkText}
            </div>
          ))}
        </div>
      </div>

      {children}

      {/* Full-black capture shield curtain */}
      {blackout && (
        <div
          onClick={() => {
            if (!document.hidden && !blackoutTimerRef.current) {
              setBlackout(false);
            }
          }}
          className="fixed inset-0 z-[200] bg-black flex flex-col items-center justify-center p-6 text-center select-none"
        >
          <p className="text-xs font-heading font-semibold tracking-wide text-white/40 max-w-sm">
            Screen capture &amp; printing are restricted on BioHub study content. Return to this window or click anywhere to resume.
          </p>
        </div>
      )}
    </div>
  );
}
