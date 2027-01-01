'use client';

import { CheckCircle2, Download, Smartphone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { usePwaInstall } from './pwa-install-provider';
import { cn } from '@/lib/utils';

export function DownloadAppButton({
  variant = 'hero',
  className,
}: {
  variant?: 'hero' | 'card';
  className?: string;
}) {
  const { isInstalled, installing, triggerInstall } = usePwaInstall();

  if (variant === 'card') {
    return (
      <Button
        type="button"
        size="lg"
        variant={isInstalled ? 'secondary' : 'accent'}
        onClick={triggerInstall}
        disabled={isInstalled || installing}
        className={cn(
          'w-full sm:w-auto h-11 sm:h-12 px-5 sm:px-7 rounded-xl text-xs sm:text-sm font-bold text-navy shadow-glow-accent group',
          className
        )}
      >
        {isInstalled ? (
          <>
            <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-success shrink-0" />
            <span>App Installed</span>
          </>
        ) : installing ? (
          <>
            <Download className="w-4 h-4 sm:w-5 sm:h-5 animate-bounce shrink-0" />
            <span>Preparing App...</span>
          </>
        ) : (
          <>
            <Download className="w-4 h-4 sm:w-5 sm:h-5 transition-transform group-hover:translate-y-0.5 shrink-0" />
            <span>Download Web App</span>
          </>
        )}
      </Button>
    );
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="lg"
      onClick={triggerInstall}
      disabled={isInstalled || installing}
      className={cn(
        'w-full sm:w-auto h-10 sm:h-13 px-3 sm:px-6 rounded-xl text-xs sm:text-base border-white/25 bg-white/10 text-white hover:bg-white hover:text-navy hover:border-white gap-1.5 sm:gap-2',
        className
      )}
    >
      {isInstalled ? (
        <>
          <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-lime shrink-0" />
          <span>App Installed</span>
        </>
      ) : installing ? (
        <>
          <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-skycyan animate-bounce shrink-0" />
          <span>Preparing...</span>
        </>
      ) : (
        <>
          <Smartphone className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-skycyan shrink-0" />
          <span>Download App</span>
        </>
      )}
    </Button>
  );
}
