'use client';

import { useMemo, useState } from 'react';
import { Award, ClipboardList, Medal, Sparkles, TrendingUp, Trophy, Users } from 'lucide-react';
import { motion } from 'framer-motion';
import { AnimatedPanel, SLIDING_SPRING } from '@/components/ui/motion-primitives';

export interface PublicAnnualTopper {
  id: string;
  studentName: string;
  classLevel: string;
  academicYear: string;
  rank: number;
  score: string;
  schoolOrNote: string | null;
  photoUrl: string | null;
}

export interface PublicMockTestAttempt {
  id: string;
  studentName: string;
  studentImage: string | null;
  academicCategory: string | null;
  score: number;
  totalMarks: number;
  percentage: number;
  rank: number;
}

export interface PublicMockTestBatch {
  key: string;
  name: string;
  category: string;
}

export interface PublicMockTestLeaderboard {
  id: string;
  title: string;
  category: string;
  batchKey: string;
  batchName: string;
  testMode: string;
  totalMarks: number;
  createdAt: string;
  entries: PublicMockTestAttempt[];
}

const CLASS_TABS = [
  { value: 'ALL', label: 'All' },
  { value: 'CLASS_9', label: 'Class 9' },
  { value: 'CLASS_10', label: 'Class 10' },
  { value: 'CLASS_11', label: 'Class 11' },
  { value: 'CLASS_12', label: 'Class 12' },
] as const;

function getClassLabel(level: string) {
  return CLASS_TABS.find((t) => t.value === level)?.label || level.replace(/_/g, ' ');
}

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'S';
}

function getRankStyle(rank: number) {
  if (rank === 1) return 'bg-lime text-navy shadow-sm';
  if (rank === 2) return 'bg-primary text-white shadow-sm';
  if (rank === 3) return 'bg-cyan-light text-navy border border-cyan/40';
  return 'bg-muted text-navy';
}

function MockTestAttemptRow({ entry }: { entry: PublicMockTestAttempt }) {
  return (
    <div className="flex items-center justify-between gap-2 sm:gap-3 p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl border border-border/70 bg-background/50 hover:border-primary/30 hover:bg-primary-light/25 transition-colors">
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <div
          className={`w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl flex items-center justify-center font-heading font-extrabold text-[11px] sm:text-xs shrink-0 ${getRankStyle(
            entry.rank
          )}`}
        >
          #{entry.rank}
        </div>

        {entry.studentImage ? (
          <img
            src={entry.studentImage}
            alt={entry.studentName}
            className="w-8 h-8 sm:w-10 sm:h-10 rounded-full object-cover ring-2 ring-primary/15 shrink-0"
          />
        ) : (
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-navy text-lime font-heading font-bold text-[11px] sm:text-xs flex items-center justify-center shrink-0">
            {getInitials(entry.studentName)}
          </div>
        )}

        <div className="min-w-0">
          <p className="font-heading font-bold text-navy text-xs sm:text-sm truncate">
            {entry.studentName}
          </p>
          <p className="text-[11px] sm:text-xs text-muted-foreground truncate">
            {entry.academicCategory
              ? entry.academicCategory.replace(/_/g, ' ')
              : 'BioHub Student'}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <span className="px-2 py-1 sm:px-2.5 sm:py-1.5 rounded-lg sm:rounded-xl bg-primary-light text-primary text-[11px] sm:text-xs font-extrabold tabular-nums">
          {entry.score}/{entry.totalMarks}
        </span>
        <span
          className={`px-2 py-1 sm:px-2.5 sm:py-1.5 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-extrabold tabular-nums ${
            entry.rank === 1 ? 'bg-lime text-navy' : 'bg-muted text-navy'
          }`}
        >
          {Math.round(entry.percentage)}%
        </span>
      </div>
    </div>
  );
}

export function LeaderboardsSection({
  annualToppers,
  mockTestLeaderboards,
  mockTestBatches,
}: {
  annualToppers: PublicAnnualTopper[];
  mockTestLeaderboards: PublicMockTestLeaderboard[];
  mockTestBatches: PublicMockTestBatch[];
}) {
  const [selectedClass, setSelectedClass] = useState<string>('ALL');
  const [selectedBatchKey, setSelectedBatchKey] = useState<string>('ALL');
  const [selectedTestId, setSelectedTestId] = useState<string>('');

  const visibleToppers = useMemo(() => {
    const filtered =
      selectedClass === 'ALL'
        ? annualToppers
        : annualToppers.filter((t) => t.classLevel === selectedClass);
    return filtered.slice(0, 8);
  }, [annualToppers, selectedClass]);

  const batchList = useMemo(() => {
    const map = new Map<string, PublicMockTestBatch>();
    for (const batch of mockTestBatches) {
      map.set(batch.key, batch);
    }
    for (const test of mockTestLeaderboards) {
      if (!map.has(test.batchKey)) {
        map.set(test.batchKey, {
          key: test.batchKey,
          name: test.batchName,
          category: test.category,
        });
      }
    }
    return Array.from(map.values());
  }, [mockTestBatches, mockTestLeaderboards]);

  const latestByBatch = useMemo(() => {
    const grouped = new Map<string, PublicMockTestLeaderboard>();
    for (const test of mockTestLeaderboards) {
      if (test.entries.length > 0 && !grouped.has(test.batchKey)) {
        grouped.set(test.batchKey, test);
      }
    }
    return Array.from(grouped.values());
  }, [mockTestLeaderboards]);

  const selectedBatchTests = useMemo(() => {
    if (selectedBatchKey === 'ALL') return [];
    return mockTestLeaderboards.filter(
      (t) => t.batchKey === selectedBatchKey && t.entries.length > 0
    );
  }, [mockTestLeaderboards, selectedBatchKey]);

  const activeBatchTest =
    selectedBatchTests.find((t) => t.id === selectedTestId) || selectedBatchTests[0] || null;

  const selectedBatchMeta = batchList.find((b) => b.key === selectedBatchKey) || null;

  return (
    <section className="py-10 sm:py-16 lg:py-24 bg-[#EAF2FF]/45 border-y border-primary/10 relative">
      <div className="section-container">
        <div className="max-w-2xl mx-auto text-center mb-7 sm:mb-12 animate-in">
          <div className="inline-flex items-center gap-2 px-3 py-1 sm:px-3.5 sm:py-1.5 rounded-full bg-white border border-border text-navy text-[11px] sm:text-xs font-bold uppercase tracking-wider mb-3 sm:mb-4 shadow-sm">
            <Trophy className="w-3.5 h-3.5 text-primary" />
            Student Success Stories &amp; Leaderboards
          </div>
          <h2 className="heading-lg text-navy mb-2 sm:mb-3">Annual Toppers &amp; Mock Test Leaders</h2>
          <p className="text-muted-foreground text-xs sm:text-lg">
            Celebrating our Class 9–12 rank holders alongside top scorers from recent published mock tests
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-4 sm:gap-6 lg:gap-8 items-start">
          {/* Card 1: Annual Class Toppers (Class 9, 10, 11, 12) */}
          <div className="rounded-2xl sm:rounded-3xl bg-white border border-border/80 shadow-card overflow-hidden animate-in">
            <div className="bg-navy text-white px-4 py-4 sm:px-7 sm:py-5">
              <div className="flex items-center justify-between gap-2.5 sm:gap-3">
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                  <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-lime text-navy flex items-center justify-center shrink-0">
                    <Award className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-heading font-bold text-base sm:text-lg text-white leading-tight truncate">
                      Annual Class Toppers
                    </h3>
                    <p className="text-[11px] sm:text-xs text-white/70 mt-0.5 truncate">
                      Classes 9, 10, 11 &amp; 12 Academic achievers
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full bg-white/10 text-lime text-[10px] sm:text-xs font-bold shrink-0">
                  Classes 9–12
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5 mt-3 sm:mt-4">
                {CLASS_TABS.map((tab) => {
                  const active = selectedClass === tab.value;
                  return (
                    <button
                      key={tab.value}
                      type="button"
                      onClick={() => setSelectedClass(tab.value)}
                      className={`relative px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-bold transition-colors duration-200 active:scale-[0.96] ${
                        active
                          ? 'text-navy'
                          : 'bg-white/10 text-white/80 hover:bg-white/20 hover:text-white'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="toppers-class-tab"
                          transition={SLIDING_SPRING}
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 rounded-full bg-lime shadow-sm"
                        />
                      )}
                      <span className="relative z-10">{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-3.5 sm:p-6">
              <AnimatedPanel panelKey={selectedClass}>
              {visibleToppers.length === 0 ? (
                <div className="py-7 sm:py-10 px-4 text-center rounded-2xl bg-background/70 border border-dashed border-border">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-primary-light text-primary flex items-center justify-center mx-auto mb-2.5 sm:mb-3">
                    <Users className="w-5 h-5 sm:w-6 sm:h-6" />
                  </div>
                  <p className="font-heading font-bold text-navy text-xs sm:text-base">
                    No toppers published for{' '}
                    {selectedClass === 'ALL' ? 'Classes 9–12' : getClassLabel(selectedClass)} yet
                  </p>
                  <p className="text-[11px] sm:text-sm text-muted-foreground mt-1">
                    Annual class toppers added from the BioHub admin panel will appear here automatically.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5 sm:space-y-3">
                  {visibleToppers.map((topper) => (
                    <div
                      key={topper.id}
                      className="flex items-center justify-between gap-2.5 sm:gap-3 p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl border border-border/70 bg-background/50 hover:border-primary/30 hover:bg-primary-light/25 transition-colors"
                    >
                      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                        <div
                          className={`w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl flex items-center justify-center font-heading font-extrabold text-[11px] sm:text-xs shrink-0 ${getRankStyle(
                            topper.rank
                          )}`}
                        >
                          #{topper.rank}
                        </div>

                        {topper.photoUrl ? (
                          <img
                            src={topper.photoUrl}
                            alt={topper.studentName}
                            className="w-8 h-8 sm:w-10 sm:h-10 rounded-full object-cover ring-2 ring-primary/15 shrink-0"
                          />
                        ) : (
                          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-primary-light text-primary font-heading font-bold text-[11px] sm:text-xs flex items-center justify-center shrink-0">
                            {getInitials(topper.studentName)}
                          </div>
                        )}

                        <div className="min-w-0">
                          <p className="font-heading font-bold text-navy text-xs sm:text-sm truncate">
                            {topper.studentName}
                          </p>
                          <p className="text-[11px] sm:text-xs text-muted-foreground truncate">
                            {getClassLabel(topper.classLevel)} • {topper.academicYear}
                            {topper.schoolOrNote ? ` • ${topper.schoolOrNote}` : ''}
                          </p>
                        </div>
                      </div>

                      <div className="inline-flex items-center gap-1 sm:gap-1.5 px-2 py-1 sm:px-3 sm:py-1.5 rounded-lg sm:rounded-xl bg-primary-light text-primary text-[11px] sm:text-xs font-extrabold tabular-nums shrink-0">
                        <Medal className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                        <span>{topper.score}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              </AnimatedPanel>
            </div>
          </div>

          {/* Card 2: Recent Published Mock Test Leaderboard */}
          <div className="rounded-2xl sm:rounded-3xl bg-white border border-border/80 shadow-card overflow-hidden animate-in delay-100">
            <div className="bg-royal-gradient text-white px-4 py-4 sm:px-7 sm:py-5">
              <div className="flex items-center justify-between gap-2.5 sm:gap-3">
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                  <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-white/15 border border-white/20 text-lime flex items-center justify-center shrink-0">
                    <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-heading font-bold text-base sm:text-lg text-white leading-tight truncate">
                      Recent Mock Test Leaderboard
                    </h3>
                    <p className="text-[11px] sm:text-xs text-white/80 mt-0.5 truncate">
                      Automatically updated from published test results
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full bg-white/15 text-lime text-[10px] sm:text-xs font-bold shrink-0">
                  <Sparkles className="w-3 h-3" />
                  Live
                </span>
              </div>

              {batchList.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-3 sm:mt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedBatchKey('ALL');
                      setSelectedTestId('');
                    }}
                    className={`relative px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-bold transition-colors duration-200 active:scale-[0.96] ${
                      selectedBatchKey === 'ALL'
                        ? 'text-navy'
                        : 'bg-white/15 text-white/85 hover:bg-white/25 hover:text-white'
                    }`}
                  >
                    {selectedBatchKey === 'ALL' && (
                      <motion.span
                        layoutId="mocktest-batch-tab"
                        transition={SLIDING_SPRING}
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-full bg-lime shadow-sm"
                      />
                    )}
                    <span className="relative z-10">All Batches</span>
                  </button>
                  {batchList.map((batch) => {
                    const active = selectedBatchKey === batch.key;
                    return (
                      <button
                        key={batch.key}
                        type="button"
                        onClick={() => {
                          setSelectedBatchKey(batch.key);
                          setSelectedTestId('');
                        }}
                        className={`relative px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-bold transition-colors duration-200 max-w-[160px] sm:max-w-[200px] truncate active:scale-[0.96] ${
                          active
                            ? 'text-navy'
                            : 'bg-white/15 text-white/85 hover:bg-white/25 hover:text-white'
                        }`}
                        title={batch.name}
                      >
                        {active && (
                          <motion.span
                            layoutId="mocktest-batch-tab"
                            transition={SLIDING_SPRING}
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 rounded-full bg-lime shadow-sm"
                          />
                        )}
                        <span className="relative z-10 truncate block">{batch.name}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="p-3.5 sm:p-6">
              <AnimatedPanel panelKey={`${selectedBatchKey}-${activeBatchTest?.id || 'empty'}`}>
              {selectedBatchKey === 'ALL' ? (
                latestByBatch.length === 0 ? (
                  <div className="py-7 sm:py-10 px-4 text-center rounded-2xl bg-background/70 border border-dashed border-border">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-primary-light text-primary flex items-center justify-center mx-auto mb-2.5 sm:mb-3">
                      <ClipboardList className="w-5 h-5 sm:w-6 sm:h-6" />
                    </div>
                    <p className="font-heading font-bold text-navy text-xs sm:text-base">
                      No published mock test results yet
                    </p>
                    <p className="text-[11px] sm:text-sm text-muted-foreground mt-1">
                      Top performers will populate here automatically after mock test results are published.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4 sm:space-y-5">
                    {latestByBatch.map((test) => {
                      const previewEntries =
                        latestByBatch.length > 1 ? test.entries.slice(0, 3) : test.entries;
                      return (
                        <div
                          key={test.batchKey}
                          className="rounded-2xl border border-border/80 bg-white p-3 sm:p-4 shadow-sm"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 sm:pb-3 mb-2.5 sm:mb-3 border-b border-border/70">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5 mb-1">
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-navy text-lime text-[10px] sm:text-[11px] font-bold">
                                  {test.batchName}
                                </span>
                                <span className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground">
                                  {test.testMode} • Max Marks: {test.totalMarks}
                                </span>
                              </div>
                              <p className="font-heading font-bold text-navy text-xs sm:text-sm truncate">
                                {test.title}
                              </p>
                            </div>
                            {latestByBatch.length > 1 && (
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedBatchKey(test.batchKey);
                                  setSelectedTestId(test.id);
                                }}
                                className="text-[11px] sm:text-xs font-bold text-primary hover:underline shrink-0"
                              >
                                Full batch board →
                              </button>
                            )}
                          </div>

                          <div className="space-y-2">
                            {previewEntries.map((entry) => (
                              <MockTestAttemptRow key={entry.id} entry={entry} />
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )
              ) : !activeBatchTest ? (
                <div className="py-7 sm:py-10 px-4 text-center rounded-2xl bg-background/70 border border-dashed border-border">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-primary-light text-primary flex items-center justify-center mx-auto mb-2.5 sm:mb-3">
                    <ClipboardList className="w-5 h-5 sm:w-6 sm:h-6" />
                  </div>
                  <p className="font-heading font-bold text-navy text-xs sm:text-base">
                    No published mock test results for{' '}
                    {selectedBatchMeta?.name || 'this batch'} yet
                  </p>
                  <p className="text-[11px] sm:text-sm text-muted-foreground mt-1">
                    Top performers for this batch will appear here automatically once results are published.
                  </p>
                </div>
              ) : (
                <div className="space-y-3 sm:space-y-4">
                  {selectedBatchTests.length > 1 && (
                    <div className="flex flex-wrap gap-1.5">
                      {selectedBatchTests.map((test) => {
                        const active = activeBatchTest.id === test.id;
                        return (
                          <button
                            key={test.id}
                            type="button"
                            onClick={() => setSelectedTestId(test.id)}
                            className={`relative px-2.5 py-1 rounded-full text-[11px] sm:text-xs font-bold transition-colors duration-200 max-w-[180px] truncate active:scale-[0.96] ${
                              active
                                ? 'text-lime'
                                : 'bg-muted text-navy hover:bg-primary-light hover:text-primary'
                            }`}
                            title={test.title}
                          >
                            {active && (
                              <motion.span
                                layoutId="mocktest-test-tab"
                                transition={SLIDING_SPRING}
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-0 rounded-full bg-navy shadow-sm"
                              />
                            )}
                            <span className="relative z-10 truncate block">{test.title}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 sm:pb-3 border-b border-border/70">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-navy text-lime text-[10px] sm:text-[11px] font-bold">
                          {activeBatchTest.batchName}
                        </span>
                      </div>
                      <p className="font-heading font-bold text-navy text-xs sm:text-base truncate">
                        {activeBatchTest.title}
                      </p>
                      <p className="text-[11px] sm:text-xs text-muted-foreground">
                        {activeBatchTest.category.replace(/_/g, ' ')} • {activeBatchTest.testMode} • Max Marks: {activeBatchTest.totalMarks}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2.5 sm:space-y-3">
                    {activeBatchTest.entries.map((entry) => (
                      <MockTestAttemptRow key={entry.id} entry={entry} />
                    ))}
                  </div>
                </div>
              )}
              </AnimatedPanel>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
