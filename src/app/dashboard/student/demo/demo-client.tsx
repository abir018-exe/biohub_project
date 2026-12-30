'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ClipboardList,
  Clock,
  FileQuestion,
  FileText,
  GraduationCap,
  Play,
  Presentation,
  Search,
  Sparkles,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  InPortalDocumentViewer,
  type StudentMaterialItem,
} from '@/components/student/material-library-client';
import { CellularLatticePattern } from '@/components/ui/bio-decorations';

export interface DemoMockTestItem {
  id: string;
  title: string;
  category: string;
  duration: number;
  totalQuestions: number;
  totalMarks: number;
  negativeMarking: boolean;
  attempted: boolean;
  batchName: string | null;
}

export interface DemoVideoItem {
  id: string;
  title: string;
  description: string | null;
  thumbnailUrl: string | null;
  duration: number | null;
  category: string;
  batchName: string | null;
}

type DemoTab = 'ALL' | 'TESTS' | 'VIDEOS' | 'PPTS' | 'NOTES';

export function DemoClient({
  tests,
  videos,
  materials,
  isEnrolledStudent,
}: {
  tests: DemoMockTestItem[];
  videos: DemoVideoItem[];
  materials: StudentMaterialItem[];
  isEnrolledStudent: boolean;
}) {
  const [tab, setTab] = useState<DemoTab>('ALL');
  const [search, setSearch] = useState('');
  const [activeDoc, setActiveDoc] = useState<StudentMaterialItem | null>(null);

  const ppts = useMemo(() => materials.filter((m) => m.type === 'PPT'), [materials]);
  const notes = useMemo(() => materials.filter((m) => m.type === 'PDF'), [materials]);

  const q = search.trim().toLowerCase();

  const filteredTests = useMemo(
    () =>
      q
        ? tests.filter(
            (t) =>
              t.title.toLowerCase().includes(q) || t.category.toLowerCase().includes(q)
          )
        : tests,
    [tests, q]
  );

  const filteredVideos = useMemo(
    () =>
      q
        ? videos.filter(
            (v) =>
              v.title.toLowerCase().includes(q) ||
              (v.description || '').toLowerCase().includes(q) ||
              v.category.toLowerCase().includes(q)
          )
        : videos,
    [videos, q]
  );

  const filteredPpts = useMemo(
    () =>
      q
        ? ppts.filter(
            (p) =>
              p.title.toLowerCase().includes(q) ||
              (p.description || '').toLowerCase().includes(q) ||
              p.subtitle.toLowerCase().includes(q)
          )
        : ppts,
    [ppts, q]
  );

  const filteredNotes = useMemo(
    () =>
      q
        ? notes.filter(
            (n) =>
              n.title.toLowerCase().includes(q) ||
              (n.description || '').toLowerCase().includes(q) ||
              n.subtitle.toLowerCase().includes(q)
          )
        : notes,
    [notes, q]
  );

  const totalCount = tests.length + videos.length + materials.length;

  return (
    <div className="space-y-5 sm:space-y-7 animate-in">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-royal-gradient text-white p-4 sm:p-7 shadow-elevated">
        <CellularLatticePattern className="absolute inset-0 text-white opacity-[0.06]" />
        <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full bg-white/10 border border-white/15 text-lime text-[11px] sm:text-xs font-bold mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              Free Demo Section
            </div>
            <h1 className="font-heading text-xl sm:text-3xl font-extrabold text-white">
              Demo Mock Tests, Videos, PPTs &amp; Notes
            </h1>
            <p className="text-white/80 text-xs sm:text-sm mt-1">
              Preview BioHub&apos;s teaching quality before joining a full batch.
            </p>
          </div>
          {!isEnrolledStudent && (
            <Link href="/dashboard/student/courses" prefetch={false} className="shrink-0">
              <Button variant="accent" className="w-full md:w-auto font-bold text-navy gap-2">
                <GraduationCap className="w-4 h-4" />
                <span>Join a Full Batch</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* Filter Tabs + Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant={tab === 'ALL' ? 'secondary' : 'outline'}
            onClick={() => setTab('ALL')}
          >
            All ({totalCount})
          </Button>
          <Button
            type="button"
            size="sm"
            variant={tab === 'TESTS' ? 'secondary' : 'outline'}
            onClick={() => setTab('TESTS')}
          >
            Mock Tests ({tests.length})
          </Button>
          <Button
            type="button"
            size="sm"
            variant={tab === 'VIDEOS' ? 'secondary' : 'outline'}
            onClick={() => setTab('VIDEOS')}
          >
            Videos ({videos.length})
          </Button>
          <Button
            type="button"
            size="sm"
            variant={tab === 'PPTS' ? 'secondary' : 'outline'}
            onClick={() => setTab('PPTS')}
          >
            PPTs ({ppts.length})
          </Button>
          <Button
            type="button"
            size="sm"
            variant={tab === 'NOTES' ? 'secondary' : 'outline'}
            onClick={() => setTab('NOTES')}
          >
            PDF Notes ({notes.length})
          </Button>
        </div>

        <div className="relative w-full md:w-[270px]">
          <Search className="h-4 w-4 text-muted-foreground absolute left-3.5 top-3 sm:top-3.5" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search demo content..."
            className="pl-10"
          />
        </div>
      </div>

      {totalCount === 0 && (
        <Card className="p-8 sm:p-12 text-center">
          <div className="w-12 h-12 rounded-2xl bg-primary-light text-primary flex items-center justify-center mx-auto mb-3">
            <Sparkles className="w-6 h-6" />
          </div>
          <h2 className="font-heading font-bold text-navy text-base sm:text-lg mb-1">
            No demo materials published yet
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto">
            Sample mock tests, video lectures, PPTs, and PDF notes uploaded by your instructor will appear here.
          </p>
        </Card>
      )}

      {/* Demo Mock Tests */}
      {(tab === 'ALL' || tab === 'TESTS') && filteredTests.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-heading text-base sm:text-lg font-bold text-navy flex items-center gap-2">
            <ClipboardList className="w-4 h-4 text-primary" />
            <span>Demo Mock Tests ({filteredTests.length})</span>
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {filteredTests.map((test) => (
              <Card key={test.id} className="p-4 sm:p-5 flex flex-col justify-between hover:-translate-y-0.5">
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <span className="px-2.5 py-0.5 rounded-full bg-lime text-navy text-[10px] font-extrabold uppercase">
                      Free Demo Test
                    </span>
                    <span className="text-[11px] font-semibold text-muted-foreground">
                      {test.category.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <h3 className="font-heading font-bold text-navy text-sm sm:text-base mb-3">
                    {test.title}
                  </h3>
                  <div className="space-y-1.5 mb-4 p-3 rounded-xl bg-background border border-border/60 text-xs text-muted-foreground">
                    <div className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-primary" />
                      <span>{test.duration} minutes</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <FileQuestion className="w-3.5 h-3.5 text-primary" />
                      <span>
                        {test.totalQuestions} questions • {test.totalMarks} marks
                      </span>
                    </div>
                  </div>
                </div>
                <Link
                  href={`/dashboard/student/mock-tests/${test.id}/attempt`}
                  className="w-full py-2.5 px-4 rounded-xl bg-primary text-white hover:bg-primary-hover text-xs sm:text-sm font-bold text-center transition-colors"
                >
                  {test.attempted ? 'Retry Demo Test' : 'Start Demo Test'}
                </Link>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* Demo Video Lectures */}
      {(tab === 'ALL' || tab === 'VIDEOS') && filteredVideos.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-heading text-base sm:text-lg font-bold text-navy flex items-center gap-2">
            <Play className="w-4 h-4 text-primary" />
            <span>Demo Video Lectures ({filteredVideos.length})</span>
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {filteredVideos.map((v) => (
              <Card key={v.id} className="overflow-hidden flex flex-col justify-between hover:-translate-y-0.5 group">
                <Link href={`/dashboard/student/videos/${v.id}`} className="block">
                  <div className="relative aspect-video bg-royal-gradient overflow-hidden">
                    {v.thumbnailUrl && (
                      <img
                        src={v.thumbnailUrl}
                        alt={v.title}
                        className="w-full h-full object-cover opacity-85 group-hover:scale-105 transition-transform duration-300"
                      />
                    )}
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-12 h-12 rounded-2xl bg-lime text-navy flex items-center justify-center shadow-elevated">
                        <Play className="w-5 h-5 fill-current ml-0.5" />
                      </div>
                    </div>
                    <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-lime text-navy text-[10px] font-extrabold uppercase">
                      Demo
                    </span>
                  </div>
                </Link>
                <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-heading font-bold text-navy text-sm sm:text-base mb-1.5">
                      {v.title}
                    </h3>
                    {v.description && (
                      <p className="text-xs text-muted-foreground line-clamp-2 mb-3">{v.description}</p>
                    )}
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-border/70">
                    <span className="text-[11px] font-semibold text-primary">
                      {v.category.replace(/_/g, ' ')}
                    </span>
                    <Link
                      href={`/dashboard/student/videos/${v.id}`}
                      className="inline-flex items-center gap-1 text-xs font-bold text-navy hover:text-primary"
                    >
                      <span>Watch Demo</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* Demo PPTs */}
      {(tab === 'ALL' || tab === 'PPTS') && filteredPpts.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-heading text-base sm:text-lg font-bold text-navy flex items-center gap-2">
            <Presentation className="w-4 h-4 text-primary" />
            <span>Demo PPT Presentations ({filteredPpts.length})</span>
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {filteredPpts.map((item) => (
              <Card key={item.id} className="p-4 sm:p-5 flex flex-col justify-between hover:-translate-y-0.5 group">
                <div>
                  <div className="flex items-start justify-between mb-3">
                    <div className="w-10 h-10 rounded-xl bg-primary-light text-primary flex items-center justify-center">
                      <Presentation className="w-5 h-5" />
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-lime text-navy text-[10px] font-extrabold uppercase">
                      Demo PPT
                    </span>
                  </div>
                  <h3 className="font-heading font-bold text-navy text-sm sm:text-base mb-1.5">
                    {item.title}
                  </h3>
                  {item.description && (
                    <p className="text-xs text-muted-foreground line-clamp-2 mb-3">{item.description}</p>
                  )}
                </div>
                <div className="pt-3 border-t border-border/70">
                  <button
                    type="button"
                    onClick={() => setActiveDoc(item)}
                    className="flex items-center justify-between w-full text-xs sm:text-sm font-bold text-primary hover:underline"
                  >
                    <span>Open Demo PPT</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* Demo PDF Notes */}
      {(tab === 'ALL' || tab === 'NOTES') && filteredNotes.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-heading text-base sm:text-lg font-bold text-navy flex items-center gap-2">
            <FileText className="w-4 h-4 text-primary" />
            <span>Demo PDF Notes ({filteredNotes.length})</span>
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {filteredNotes.map((item) => (
              <Card key={item.id} className="p-4 sm:p-5 flex flex-col justify-between hover:-translate-y-0.5 group">
                <div>
                  <div className="flex items-start justify-between mb-3">
                    <div className="w-10 h-10 rounded-xl bg-cyan-light text-navy flex items-center justify-center">
                      <FileText className="w-5 h-5" />
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-lime text-navy text-[10px] font-extrabold uppercase">
                      Demo PDF
                    </span>
                  </div>
                  <h3 className="font-heading font-bold text-navy text-sm sm:text-base mb-1.5">
                    {item.title}
                  </h3>
                  {item.description && (
                    <p className="text-xs text-muted-foreground line-clamp-2 mb-3">{item.description}</p>
                  )}
                </div>
                <div className="pt-3 border-t border-border/70">
                  <button
                    type="button"
                    onClick={() => setActiveDoc(item)}
                    className="flex items-center justify-between w-full text-xs sm:text-sm font-bold text-primary hover:underline"
                  >
                    <span>Open Demo Notes</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}

      <InPortalDocumentViewer activeItem={activeDoc} onClose={() => setActiveDoc(null)} />
    </div>
  );
}
