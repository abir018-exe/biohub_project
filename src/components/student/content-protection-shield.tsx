'use client';

import { useEffect, useMemo } from 'react';
import { usePathname } from 'next/navigation';

const PROTECTED_PREFIXES = [
  '/dashboard/student/demo',
  '/dashboard/student/live-classes',
  '/dashboard/student/study-materials',
  '/dashboard/student/ppts',
  '/dashboard/student/notes',
  '/dashboard/student/videos',
  '/dashboard/student/mock-tests',
];

export function StudentContentShield({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isProtected = useMemo(
    () => PROTECTED_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)),
    [pathname]
  );

  useEffect(() => {
    if (!isProtected) {
      document.documentElement.classList.remove('biohub-protected-route');
      return;
    }

    document.documentElement.classList.add('biohub-protected-route');

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && ['p', 'P', 's', 'S', 'u', 'U'].includes(e.key)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.documentElement.classList.remove('biohub-protected-route');
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [isProtected]);

  if (!isProtected) {
    return <>{children}</>;
  }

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
      {children}
    </div>
  );
}
