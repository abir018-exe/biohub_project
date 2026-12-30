'use client';

import { Moon, Sun } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTheme } from './theme-provider';

interface ThemeSwitchProps {
  /** Surface context behind the switch; `'dark'` styles for the navy sidebar. */
  surface?: 'default' | 'dark';
  /** Compact toggle track for mobile headers or tight spaces. */
  compact?: boolean;
  /** Show explicit "Light" and "Dark" text labels alongside icons. */
  showLabels?: boolean;
  className?: string;
}

export function ThemeSwitch({
  surface = 'default',
  compact = false,
  showLabels = false,
  className,
}: ThemeSwitchProps) {
  const { isDark, mounted, toggleTheme } = useTheme();

  const effectiveDark = mounted ? isDark : false;
  const onDarkSurface = surface === 'dark';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={effectiveDark}
      aria-label={effectiveDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={effectiveDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      onClick={toggleTheme}
      className={cn(
        'relative inline-flex items-center rounded-full border transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring select-none shrink-0',
        compact ? 'h-9 px-1 gap-1' : 'h-9 sm:h-10 px-1 gap-1',
        onDarkSurface
          ? 'bg-white/[0.08] border-white/15 text-white hover:bg-white/[0.14]'
          : 'bg-muted/90 border-border/80 text-foreground hover:border-primary/40 shadow-sm',
        className
      )}
    >
      <span
        className={cn(
          'inline-flex items-center justify-center gap-1.5 rounded-full font-semibold transition-all duration-200',
          compact ? 'h-7 px-2 text-[11px]' : 'h-7 sm:h-8 px-2.5 text-xs',
          !effectiveDark
            ? onDarkSurface
              ? 'bg-white text-navy shadow-sm'
              : 'bg-card text-navy shadow-sm ring-1 ring-border/60'
            : onDarkSurface
            ? 'text-white/60 hover:text-white'
            : 'text-muted-foreground'
        )}
      >
        <Sun className={cn('w-3.5 h-3.5 shrink-0', !effectiveDark ? 'text-amber-500' : '')} />
        {showLabels && <span>Light</span>}
      </span>

      <span
        className={cn(
          'inline-flex items-center justify-center gap-1.5 rounded-full font-semibold transition-all duration-200',
          compact ? 'h-7 px-2 text-[11px]' : 'h-7 sm:h-8 px-2.5 text-xs',
          effectiveDark
            ? onDarkSurface
              ? 'bg-lime text-navy shadow-sm'
              : 'bg-primary text-white shadow-sm'
            : onDarkSurface
            ? 'text-white/60 hover:text-white'
            : 'text-muted-foreground'
        )}
      >
        <Moon className={cn('w-3.5 h-3.5 shrink-0', effectiveDark && !onDarkSurface ? 'text-lime' : '')} />
        {showLabels && <span>Dark</span>}
      </span>
    </button>
  );
}
