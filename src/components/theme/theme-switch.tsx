'use client';

import { useId } from 'react';
import { motion } from 'framer-motion';
import { Moon, Sun } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTheme } from './theme-provider';
import { SLIDING_SPRING } from '@/components/ui/motion-primitives';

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
  const switchId = useId();

  const effectiveDark = mounted ? isDark : false;
  const onDarkSurface = surface === 'dark';
  const pillLayoutId = `theme-switch-pill-${switchId}`;

  return (
    <button
      type="button"
      role="switch"
      aria-checked={effectiveDark}
      aria-label={effectiveDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={effectiveDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      onClick={toggleTheme}
      className={cn(
        'relative inline-flex items-center rounded-full border transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring select-none shrink-0 active:scale-[0.96]',
        compact ? 'h-9 p-1 gap-0.5' : 'h-9 sm:h-10 p-1 gap-0.5',
        onDarkSurface
          ? 'bg-white/[0.08] border-white/15 text-white hover:bg-white/[0.14]'
          : 'bg-muted/90 border-border/80 text-foreground hover:border-primary/40 shadow-sm',
        className
      )}
    >
      <span
        className={cn(
          'relative inline-flex items-center justify-center gap-1.5 rounded-full font-semibold transition-colors duration-200',
          compact ? 'h-7 px-2 text-[11px]' : 'h-7 sm:h-8 px-2.5 text-xs',
          !effectiveDark
            ? 'text-navy'
            : onDarkSurface
            ? 'text-white/60 hover:text-white'
            : 'text-muted-foreground'
        )}
      >
        {!effectiveDark && (
          <motion.span
            layoutId={pillLayoutId}
            transition={SLIDING_SPRING}
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute inset-0 rounded-full shadow-sm',
              onDarkSurface ? 'bg-white' : 'bg-card ring-1 ring-border/60'
            )}
          />
        )}
        <motion.span
          className="relative z-10 inline-flex items-center gap-1.5"
          animate={!effectiveDark ? { scale: 1 } : { scale: 0.94 }}
          transition={SLIDING_SPRING}
        >
          <motion.span
            animate={{ rotate: !effectiveDark ? 0 : -40 }}
            transition={SLIDING_SPRING}
            className="inline-flex"
          >
            <Sun className={cn('w-3.5 h-3.5 shrink-0', !effectiveDark ? 'text-amber-500' : '')} />
          </motion.span>
          {showLabels && <span>Light</span>}
        </motion.span>
      </span>

      <span
        className={cn(
          'relative inline-flex items-center justify-center gap-1.5 rounded-full font-semibold transition-colors duration-200',
          compact ? 'h-7 px-2 text-[11px]' : 'h-7 sm:h-8 px-2.5 text-xs',
          effectiveDark
            ? onDarkSurface
              ? 'text-navy'
              : 'text-white'
            : onDarkSurface
            ? 'text-white/60 hover:text-white'
            : 'text-muted-foreground'
        )}
      >
        {effectiveDark && (
          <motion.span
            layoutId={pillLayoutId}
            transition={SLIDING_SPRING}
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute inset-0 rounded-full shadow-sm',
              onDarkSurface ? 'bg-lime' : 'bg-primary'
            )}
          />
        )}
        <motion.span
          className="relative z-10 inline-flex items-center gap-1.5"
          animate={effectiveDark ? { scale: 1 } : { scale: 0.94 }}
          transition={SLIDING_SPRING}
        >
          <motion.span
            animate={{ rotate: effectiveDark ? 0 : 35 }}
            transition={SLIDING_SPRING}
            className="inline-flex"
          >
            <Moon
              className={cn(
                'w-3.5 h-3.5 shrink-0',
                effectiveDark && !onDarkSurface ? 'text-lime' : ''
              )}
            />
          </motion.span>
          {showLabels && <span>Dark</span>}
        </motion.span>
      </span>
    </button>
  );
}
