'use client';

import { useMemo, useState } from 'react';
import { Award, ClipboardList, Medal, Sparkles, TrendingUp, Trophy, Users } from 'lucide-react';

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

export interface PublicMockTestLeaderboard {
  id: string;
  title: string;
  category: string;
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

export function LeaderboardsSection({
  annualToppers,
  mockTestLeaderboards,
}: {
  annualToppers: PublicAnnualTopper[];
  mockTestLeaderboards: PublicMockTestLeaderboard[];
}) {
  const [selectedClass, setSelectedClass] = useState<string>('ALL');
  const [selectedTestId, setSelectedTestId] = useState<string>(mockTestLeaderboards[0]?.id || '');

  const visibleToppers = useMemo(() => {
    const filtered =
      selectedClass === 'ALL'
        ? annualToppers
        : annualToppers.filter((t) => t.classLevel === selectedClass);
    return filtered.slice(0, 8);
  }, [annualToppers, selectedClass]);

  const activeMockTest =
    mockTestLeaderboards.find((t) => t.id === selectedTestId) || mockTestLeaderboards[0] || null;

  return (
    <section className="py-16 lg:py-24 bg-[#EAF2FF]/45 border-y border-primary/10 relative">
      <div className="section-container">
        <div className="max-w-2xl mx-auto text-center mb-12 animate-in">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-border text-navy text-xs font-bold uppercase tracking-wider mb-4 shadow-sm">
            <Trophy className="w-3.5 h-3.5 text-primary" />
            Student Success Stories &amp; Leaderboards
          </div>
          <h2 className="heading-lg text-navy mb-3">Annual Toppers &amp; Mock Test Leaders</h2>
          <p className="text-muted-foreground text-base sm:text-lg">
            Celebrating our Class 9–12 rank holders alongside top scorers from recent published mock tests
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-6 lg:gap-8 items-start">
          {/* Card 1: Annual Class Toppers (Class 9, 10, 11, 12) */}
          <div className="rounded-3xl bg-white border border-border/80 shadow-card overflow-hidden animate-in">
            <div className="bg-navy text-white px-6 py-5 sm:px-7">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-lime text-navy flex items-center justify-center shrink-0">
                    <Award className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-heading font-bold text-lg text-white leading-tight">
                      Annual Class Toppers
                    </h3>
                    <p className="text-xs text-white/70 mt-0.5">
                      Classes 9, 10, 11 &amp; 12 Academic achievers
                    </p>
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full bg-white/10 text-lime text-xs font-bold shrink-0">
                  Classes 9–12
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5 mt-4">
                {CLASS_TABS.map((tab) => {
                  const active = selectedClass === tab.value;
                  return (
                    <button
                      key={tab.value}
                      type="button"
                      onClick={() => setSelectedClass(tab.value)}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all ${
                        active
                          ? 'bg-lime text-navy shadow-sm'
                          : 'bg-white/10 text-white/80 hover:bg-white/20 hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-5 sm:p-6">
              {visibleToppers.length === 0 ? (
                <div className="py-10 px-4 text-center rounded-2xl bg-background/70 border border-dashed border-border">
                  <div className="w-12 h-12 rounded-2xl bg-primary-light text-primary flex items-center justify-center mx-auto mb-3">
                    <Users className="w-6 h-6" />
                  </div>
                  <p className="font-heading font-bold text-navy text-sm sm:text-base">
                    No toppers published for{' '}
                    {selectedClass === 'ALL' ? 'Classes 9–12' : getClassLabel(selectedClass)} yet
                  </p>
                  <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                    Annual class toppers added from the BioHub admin panel will appear here automatically.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {visibleToppers.map((topper) => (
                    <div
                      key={topper.id}
                      className="flex items-center justify-between gap-3 p-3.5 rounded-2xl border border-border/70 bg-background/50 hover:border-primary/30 hover:bg-primary-light/25 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center font-heading font-extrabold text-xs shrink-0 ${getRankStyle(
                            topper.rank
                          )}`}
                        >
                          #{topper.rank}
                        </div>

                        {topper.photoUrl ? (
                          <img
                            src={topper.photoUrl}
                            alt={topper.studentName}
                            className="w-10 h-10 rounded-full object-cover ring-2 ring-primary/15 shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-primary-light text-primary font-heading font-bold text-xs flex items-center justify-center shrink-0">
                            {getInitials(topper.studentName)}
                          </div>
                        )}

                        <div className="min-w-0">
                          <p className="font-heading font-bold text-navy text-sm truncate">
                            {topper.studentName}
                          </p>
                          <p className="text-xs text-muted-foreground truncate">
                            {getClassLabel(topper.classLevel)} • {topper.academicYear}
                            {topper.schoolOrNote ? ` • ${topper.schoolOrNote}` : ''}
                          </p>
                        </div>
                      </div>

                      <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary-light text-primary text-xs font-extrabold tabular-nums shrink-0">
                        <Medal className="w-3.5 h-3.5" />
                        <span>{topper.score}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Card 2: Recent Published Mock Test Leaderboard */}
          <div className="rounded-3xl bg-white border border-border/80 shadow-card overflow-hidden animate-in delay-100">
            <div className="bg-royal-gradient text-white px-6 py-5 sm:px-7">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/20 text-lime flex items-center justify-center shrink-0">
                    <TrendingUp className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-heading font-bold text-lg text-white leading-tight">
                      Recent Mock Test Leaderboard
                    </h3>
                    <p className="text-xs text-white/80 mt-0.5">
                      Automatically updated from published test results
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/15 text-lime text-xs font-bold shrink-0">
                  <Sparkles className="w-3 h-3" />
                  Live
                </span>
              </div>

              {mockTestLeaderboards.length > 1 && (
                <div className="flex flex-wrap gap-1.5 mt-4">
                  {mockTestLeaderboards.map((test) => {
                    const active = activeMockTest?.id === test.id;
                    return (
                      <button
                        key={test.id}
                        type="button"
                        onClick={() => setSelectedTestId(test.id)}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all max-w-[200px] truncate ${
                          active
                            ? 'bg-lime text-navy shadow-sm'
                            : 'bg-white/15 text-white/85 hover:bg-white/25 hover:text-white'
                        }`}
                        title={test.title}
                      >
                        {test.title}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="p-5 sm:p-6">
              {!activeMockTest || activeMockTest.entries.length === 0 ? (
                <div className="py-10 px-4 text-center rounded-2xl bg-background/70 border border-dashed border-border">
                  <div className="w-12 h-12 rounded-2xl bg-primary-light text-primary flex items-center justify-center mx-auto mb-3">
                    <ClipboardList className="w-6 h-6" />
                  </div>
                  <p className="font-heading font-bold text-navy text-sm sm:text-base">
                    No published mock test results yet
                  </p>
                  <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                    Top performers will populate here automatically after mock test results are published.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border/70">
                    <div className="min-w-0">
                      <p className="font-heading font-bold text-navy text-sm sm:text-base truncate">
                        {activeMockTest.title}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {activeMockTest.category.replace(/_/g, ' ')} • {activeMockTest.testMode} • Max Marks: {activeMockTest.totalMarks}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {activeMockTest.entries.map((entry) => (
                      <div
                        key={entry.id}
                        className="flex items-center justify-between gap-3 p-3.5 rounded-2xl border border-border/70 bg-background/50 hover:border-primary/30 hover:bg-primary-light/25 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center font-heading font-extrabold text-xs shrink-0 ${getRankStyle(
                              entry.rank
                            )}`}
                          >
                            #{entry.rank}
                          </div>

                          {entry.studentImage ? (
                            <img
                              src={entry.studentImage}
                              alt={entry.studentName}
                              className="w-10 h-10 rounded-full object-cover ring-2 ring-primary/15 shrink-0"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-navy text-lime font-heading font-bold text-xs flex items-center justify-center shrink-0">
                              {getInitials(entry.studentName)}
                            </div>
                          )}

                          <div className="min-w-0">
                            <p className="font-heading font-bold text-navy text-sm truncate">
                              {entry.studentName}
                            </p>
                            <p className="text-xs text-muted-foreground truncate">
                              {entry.academicCategory
                                ? entry.academicCategory.replace(/_/g, ' ')
                                : 'BioHub Student'}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="px-2.5 py-1.5 rounded-xl bg-primary-light text-primary text-xs font-extrabold tabular-nums">
                            {entry.score}/{entry.totalMarks}
                          </span>
                          <span
                            className={`px-2.5 py-1.5 rounded-xl text-xs font-extrabold tabular-nums ${
                              entry.rank === 1 ? 'bg-lime text-navy' : 'bg-muted text-navy'
                            }`}
                          >
                            {Math.round(entry.percentage)}%
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
