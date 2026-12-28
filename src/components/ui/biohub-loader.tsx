import React from 'react';
import { cn } from '@/lib/utils';

export function BioHubSpinner({
  size = 'md',
  label,
  className,
}: {
  size?: 'sm' | 'md' | 'lg';
  label?: string;
  className?: string;
}) {
  const dims =
    size === 'sm'
      ? 'w-10 h-10'
      : size === 'lg'
      ? 'w-20 h-20'
      : 'w-14 h-14';
  const logoDims =
    size === 'sm'
      ? 'w-5 h-5'
      : size === 'lg'
      ? 'w-10 h-10'
      : 'w-7 h-7';

  return (
    <div className={cn('inline-flex flex-col items-center justify-center gap-3', className)}>
      <div className={cn('relative flex items-center justify-center', dims)}>
        {/* Soft glowing aura */}
        <span className="absolute inset-0 rounded-full bg-primary/15 blur-md animate-pulse" />

        {/* Outer Royal Blue & Cyan orbital arc */}
        <span className="absolute inset-0 rounded-full border-[3px] border-primary/15 border-t-primary border-r-skycyan animate-bio-orbit" />

        {/* Inner counter-rotating Navy & Lime arc */}
        <span className="absolute inset-[5px] rounded-full border-[2.5px] border-transparent border-b-lime border-l-navy/70 animate-bio-orbit-reverse" />

        {/* Center BioHub Logo */}
        <div
          className={cn(
            'relative rounded-full bg-white p-0.5 shadow-sm border border-border/60 overflow-hidden flex items-center justify-center',
            logoDims
          )}
        >
          <img
            src="/images/biohub-logo.jpg?v=2"
            alt="BioHub"
            className="w-full h-full object-contain rounded-full"
          />
        </div>
      </div>

      {label && (
        <div className="flex items-center gap-1.5 text-xs font-heading font-bold tracking-wide text-navy">
          <span>{label}</span>
          <span className="inline-flex gap-0.5">
            <span className="w-1 h-1 rounded-full bg-primary animate-bounce" style={{ animationDelay: '0ms' }} />
            <span className="w-1 h-1 rounded-full bg-primary animate-bounce" style={{ animationDelay: '150ms' }} />
            <span className="w-1 h-1 rounded-full bg-lime animate-bounce" style={{ animationDelay: '300ms' }} />
          </span>
        </div>
      )}
    </div>
  );
}

export function HeroPageLoader() {
  return (
    <div className="min-h-[38vh] w-full flex flex-col items-center justify-center px-4 py-8">
      <div className="rounded-2xl bg-white/95 border border-border/80 shadow-card px-6 py-5 flex items-center gap-3.5">
        <BioHubSpinner size="sm" />
        <div>
          <p className="font-heading font-bold text-sm text-navy">Loading BioHub</p>
          <p className="text-xs text-muted-foreground">Just a moment...</p>
        </div>
      </div>
    </div>
  );
}

export function PortalPageSkeleton({ title = 'Loading section' }: { title?: string }) {
  return (
    <div className="space-y-7 animate-tab-in" aria-busy="true" aria-label={title}>
      {/* Top Banner + Branded Loader */}
      <div className="rounded-3xl bg-white border border-border/80 shadow-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <BioHubSpinner size="md" />
          <div className="space-y-2">
            <div className="text-sm font-heading font-bold text-navy">{title}...</div>
            <div className="h-3 w-48 sm:w-64 rounded-full bio-skeleton" />
          </div>
        </div>
        <div className="h-9 w-32 rounded-xl bio-skeleton self-start sm:self-center" />
      </div>

      {/* Stat Cards Shimmer */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="rounded-2xl bg-white border border-border/70 shadow-card p-5 space-y-3"
          >
            <div className="w-10 h-10 rounded-xl bio-skeleton" />
            <div className="h-3 w-24 rounded-full bio-skeleton" />
            <div className="h-7 w-16 rounded-lg bio-skeleton" />
          </div>
        ))}
      </div>

      {/* Content / Table Shimmer */}
      <div className="rounded-2xl bg-white border border-border/70 shadow-card p-5 space-y-4">
        <div className="flex items-center justify-between gap-4 pb-3 border-b border-border/60">
          <div className="h-5 w-44 rounded-lg bio-skeleton" />
          <div className="h-8 w-28 rounded-xl bio-skeleton" />
        </div>
        {[0, 1, 2, 3, 4].map((row) => (
          <div key={row} className="flex items-center justify-between gap-4 py-2">
            <div className="flex items-center gap-3 flex-1">
              <div className="w-9 h-9 rounded-xl bio-skeleton shrink-0" />
              <div className="space-y-2 flex-1 max-w-md">
                <div className="h-3.5 w-3/4 rounded-full bio-skeleton" />
                <div className="h-2.5 w-1/2 rounded-full bio-skeleton" />
              </div>
            </div>
            <div className="h-7 w-20 rounded-full bio-skeleton shrink-0" />
          </div>
        ))}
      </div>
    </div>
  );
}
