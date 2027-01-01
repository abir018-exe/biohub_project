'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { AnimatedPanel, SLIDING_SPRING } from '@/components/ui/motion-primitives';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Dna,
  GraduationCap,
  MapPin,
  Pause,
  Play,
  Target,
  Users,
} from 'lucide-react';

export interface PublicBatchItem {
  id: string;
  name: string;
  code: string;
  category: string;
  mode: string;
  description: string | null;
  location: string | null;
}

const CATEGORY_LABELS: Record<string, string> = {
  CLASS_9: 'Class 9',
  CLASS_10: 'Class 10',
  CLASS_11: 'Class 11',
  CLASS_12: 'Class 12',
  NEET_FOUNDATION: 'NEET Foundation',
  NEET_DROPPER: 'NEET Dropper',
  NEET_TARGET: 'NEET Target',
  JENPAS_UG: 'JENPAS UG',
  BSC_ZOOLOGY: 'B. Sc. Zoology',
};

const FILTER_TABS = [
  { key: 'ALL', label: 'All Batches' },
  { key: 'SCHOOL', label: 'Classes 9–12' },
  { key: 'NEET', label: 'NEET Biology' },
  { key: 'JENPAS_UG', label: 'JENPAS UG' },
  { key: 'BSC_ZOOLOGY', label: 'B. Sc. Zoology' },
  { key: 'OFFLINE', label: 'Offline Mode' },
  { key: 'ONLINE', label: 'Online Mode' },
] as const;

function getCategoryLabel(category: string): string {
  return CATEGORY_LABELS[category] || category.replace(/_/g, ' ');
}

function getBatchIcon(category: string) {
  if (category.includes('NEET') || category === 'JENPAS_UG') return Target;
  if (category === 'BSC_ZOOLOGY') return GraduationCap;
  if (category === 'CLASS_11' || category === 'CLASS_12') return Dna;
  return BookOpen;
}

function getCategoryStyle(category: string) {
  if (category.includes('NEET') || category === 'JENPAS_UG') {
    return 'bg-cyan-light text-navy border border-cyan/30';
  }
  if (category === 'BSC_ZOOLOGY') {
    return 'bg-accent-light text-navy border border-accent';
  }
  return 'bg-primary-light text-primary border border-primary/15';
}

function BatchCard({ batch }: { batch: PublicBatchItem }) {
  const Icon = getBatchIcon(batch.category);
  const isOffline = batch.mode === 'OFFLINE';

  return (
    <div className="h-full relative flex flex-col justify-between rounded-2xl overflow-hidden bg-card text-foreground border border-border/80 shadow-card hover:shadow-card-hover hover:border-primary/35 hover:-translate-y-1 transition-all duration-300">
      <div className="p-4 sm:p-6 flex-1">
        <div className="flex items-center justify-between gap-2 mb-3.5 sm:mb-5">
          <span
            className={`px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full text-[11px] sm:text-xs font-bold uppercase tracking-wider ${getCategoryStyle(
              batch.category
            )}`}
          >
            {getCategoryLabel(batch.category)}
          </span>
          <span
            className={`px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full text-[11px] sm:text-xs font-bold ${
              isOffline
                ? 'bg-accent-light text-navy border border-accent'
                : 'bg-navy text-lime'
            }`}
          >
            {batch.mode}
          </span>
        </div>

        <div className="flex items-start gap-3 sm:gap-3.5 mb-3">
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-primary-light text-primary flex items-center justify-center shrink-0">
            <Icon className="w-5 h-5" />
          </div>
          <h3 className="heading-sm text-navy pt-1 leading-snug">{batch.name}</h3>
        </div>

        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed mb-4 line-clamp-3">
          {batch.description ||
            `${
              isOffline ? 'Offline classroom' : 'Online live & recorded'
            } Biology coaching with chapter-wise notes, PPTs, and regular mock tests.`}
        </p>

        <ul className="space-y-2 text-xs sm:text-sm text-foreground/90">
          <li className="flex items-center gap-2">
            <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-primary shrink-0" />
            <span className="truncate">Batch Code: {batch.code}</span>
          </li>
          <li className="flex items-center gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-primary shrink-0" />
            <span className="truncate">Chapter-wise PPTs, Notes &amp; Mock Tests</span>
          </li>
          {batch.location && (
            <li className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-primary shrink-0" />
              <span className="truncate">{batch.location}</span>
            </li>
          )}
        </ul>
      </div>

      <div className="p-4 sm:p-6 pt-3.5 sm:pt-4 border-t border-border/60 bg-background/50 flex items-center justify-between gap-3">
        <span className="text-xs font-semibold text-muted-foreground">Admissions Open</span>
        <Link
          href="/auth/register"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary-light text-primary text-xs sm:text-sm font-bold hover:bg-primary hover:text-white transition-all duration-200 shrink-0"
        >
          <span>Enroll Now</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}

export function PublicBatchesCatalog({
  batches,
  showFilters = false,
  layout = 'grid',
}: {
  batches: PublicBatchItem[];
  showFilters?: boolean;
  layout?: 'grid' | 'marquee';
}) {
  const [activeFilter, setActiveFilter] = useState<string>('ALL');
  const [isPaused, setIsPaused] = useState(false);

  const visibleBatches = useMemo(() => {
    if (!showFilters || activeFilter === 'ALL') return batches;
    if (activeFilter === 'SCHOOL') {
      return batches.filter((b) =>
        ['CLASS_9', 'CLASS_10', 'CLASS_11', 'CLASS_12'].includes(b.category)
      );
    }
    if (activeFilter === 'NEET') {
      return batches.filter((b) => b.category.includes('NEET'));
    }
    if (activeFilter === 'JENPAS_UG' || activeFilter === 'BSC_ZOOLOGY') {
      return batches.filter((b) => b.category === activeFilter);
    }
    if (activeFilter === 'OFFLINE' || activeFilter === 'ONLINE') {
      return batches.filter((b) => b.mode === activeFilter);
    }
    return batches;
  }, [batches, showFilters, activeFilter]);

  if (batches.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-card p-8 sm:p-12 text-center">
        <div className="w-12 h-12 rounded-2xl bg-primary-light text-primary flex items-center justify-center mx-auto mb-3">
          <BookOpen className="w-6 h-6" />
        </div>
        <h3 className="font-heading font-bold text-navy text-base sm:text-lg">
          Batches Coming Soon
        </h3>
        <p className="text-muted-foreground text-xs sm:text-sm mt-1">
          New batches configured in the BioHub Admin panel will appear here automatically.
        </p>
      </div>
    );
  }

  if (layout === 'marquee' && batches.length > 3) {
    const durationSeconds = Math.max(26, batches.length * 4);

    return (
      <div className="space-y-4 sm:space-y-5">
        <div className="biohub-marquee-viewport relative overflow-hidden py-3 [container-type:inline-size]">
          {/* Soft edge fade masks */}
          <div className="pointer-events-none hidden sm:block absolute inset-y-0 left-0 w-10 lg:w-14 z-10 bg-gradient-to-r from-background to-transparent" />
          <div className="pointer-events-none hidden sm:block absolute inset-y-0 right-0 w-10 lg:w-14 z-10 bg-gradient-to-l from-background to-transparent" />

          <div
            className="biohub-marquee-track flex w-max"
            style={{
              animationDuration: `${durationSeconds}s`,
              animationPlayState: isPaused ? 'paused' : undefined,
            }}
          >
            {[0, 1].map((dupIndex) => (
              <div
                key={dupIndex}
                aria-hidden={dupIndex === 1 ? true : undefined}
                className="flex shrink-0"
              >
                {batches.map((batch) => (
                  <div
                    key={`${dupIndex}-${batch.id}`}
                    className="w-[84cqw] sm:w-[50cqw] lg:w-[33.3333cqw] shrink-0 pr-3.5 sm:pr-6"
                  >
                    <BatchCard batch={batch} />
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-xs text-muted-foreground">
            Showing all <strong className="text-navy">{batches.length} active batches</strong> • Hover any card to pause
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsPaused((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border bg-card text-xs font-semibold text-navy hover:border-primary/40 hover:text-primary transition-colors"
              aria-label={isPaused ? 'Resume batch animation' : 'Pause batch animation'}
            >
              {isPaused ? (
                <>
                  <Play className="w-3.5 h-3.5 text-primary" />
                  Resume
                </>
              ) : (
                <>
                  <Pause className="w-3.5 h-3.5 text-primary" />
                  Pause
                </>
              )}
            </button>
            <Link
              href="/courses"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-primary text-white text-xs font-semibold hover:bg-primary-hover transition-colors"
            >
              View All {batches.length} Batches
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      {showFilters && (
        <div className="flex gap-2 sm:gap-2.5 mb-6 sm:mb-10 overflow-x-auto pb-2 scrollbar-hide">
          {FILTER_TABS.map((tab) => {
            const active = activeFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveFilter(tab.key)}
                className={`relative px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl text-xs sm:text-sm font-semibold border whitespace-nowrap transition-colors duration-200 active:scale-[0.97] ${
                  active
                    ? 'text-white border-transparent shadow-sm'
                    : 'bg-card text-muted-foreground border-border hover:border-primary/40 hover:text-primary'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="courses-filter-tab"
                    transition={SLIDING_SPRING}
                    className="absolute inset-0 rounded-xl bg-navy dark:bg-primary"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      )}

      <AnimatedPanel panelKey={activeFilter}>
        {visibleBatches.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
            No batches found under this filter. Try selecting <strong className="text-navy">All Batches</strong>.
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 items-stretch">
            {visibleBatches.map((batch) => (
              <BatchCard key={batch.id} batch={batch} />
            ))}
          </div>
        )}
      </AnimatedPanel>
    </div>
  );
}
