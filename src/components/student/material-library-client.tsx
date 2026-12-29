'use client';

import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  FileText,
  Lock,
  Presentation,
  Search,
  X,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { BioHubSpinner } from '@/components/ui/biohub-loader';

export interface StudentMaterialItem {
  id: string;
  title: string;
  description: string | null;
  type: 'PPT' | 'PDF';
  subtitle: string;
  dateLabel: string;
  sizeLabel: string | null;
  fileUrl: string;
  embedUrl: string | null;
}

export function MaterialLibraryClient({
  heading,
  subheading,
  searchPlaceholder,
  emptyTitle,
  emptySubtitle,
  items,
  showTypeFilters = false,
}: {
  heading: string;
  subheading: string;
  searchPlaceholder: string;
  emptyTitle: string;
  emptySubtitle: string;
  items: StudentMaterialItem[];
  showTypeFilters?: boolean;
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'PPT' | 'PDF'>('ALL');
  const [activeItem, setActiveItem] = useState<StudentMaterialItem | null>(null);
  const [iframeLoaded, setIframeLoaded] = useState(false);

  useEffect(() => {
    if (!activeItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveItem(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeItem]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (typeFilter !== 'ALL' && item.type !== typeFilter) return false;
      if (
        q &&
        !item.title.toLowerCase().includes(q) &&
        !(item.description || '').toLowerCase().includes(q) &&
        !item.subtitle.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [items, searchQuery, typeFilter]);

  const openViewer = (item: StudentMaterialItem) => {
    setIframeLoaded(false);
    setActiveItem(item);
  };

  const pptCount = items.filter((i) => i.type === 'PPT').length;
  const pdfCount = items.filter((i) => i.type === 'PDF').length;

  return (
    <div className="space-y-5 sm:space-y-7 animate-in">
      {/* Header & Search */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 sm:gap-4">
        <div>
          <h1 className="font-heading text-xl sm:text-3xl font-extrabold text-navy">{heading}</h1>
          <p className="text-muted-foreground text-xs sm:text-base mt-1">{subheading}</p>
        </div>
        <div className="relative w-full md:w-[290px]">
          <Search className="h-4 w-4 text-muted-foreground absolute left-3.5 top-3 sm:top-3.5" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={searchPlaceholder}
            className="pl-10"
          />
        </div>
      </div>

      {/* Type Filter Pills */}
      {showTypeFilters && (
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant={typeFilter === 'ALL' ? 'secondary' : 'outline'}
            onClick={() => setTypeFilter('ALL')}
          >
            All Materials ({items.length})
          </Button>
          <Button
            type="button"
            size="sm"
            variant={typeFilter === 'PPT' ? 'secondary' : 'outline'}
            onClick={() => setTypeFilter('PPT')}
          >
            PPTs ({pptCount})
          </Button>
          <Button
            type="button"
            size="sm"
            variant={typeFilter === 'PDF' ? 'secondary' : 'outline'}
            onClick={() => setTypeFilter('PDF')}
          >
            PDF Notes ({pdfCount})
          </Button>
        </div>
      )}

      {/* Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-5">
        {filteredItems.map((item) => {
          const isPpt = item.type === 'PPT';
          return (
            <Card
              key={`${item.type}-${item.id}`}
              className="p-4 sm:p-5 flex flex-col justify-between hover:-translate-y-0.5 group"
            >
              <div>
                <div className="flex items-start justify-between mb-4">
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center ${
                      isPpt ? 'bg-primary-light text-primary' : 'bg-cyan-light text-navy'
                    }`}
                  >
                    {isPpt ? (
                      <Presentation className="h-5 w-5" />
                    ) : (
                      <FileText className="h-5 w-5" />
                    )}
                  </div>
                  <span
                    className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full ${
                      isPpt ? 'bg-primary-light text-primary' : 'bg-accent-light text-navy'
                    }`}
                  >
                    {item.type}
                  </span>
                </div>

                <h3 className="font-heading font-bold text-navy text-base leading-snug mb-2 group-hover:text-primary transition-colors">
                  {item.title}
                </h3>

                {item.description && (
                  <p className="text-muted-foreground text-xs mb-4 line-clamp-2 leading-relaxed">
                    {item.description}
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-3 text-xs text-muted-foreground">
                  <span className="truncate pr-2">{item.subtitle}</span>
                  <span className="shrink-0">{item.dateLabel}</span>
                </div>

                <div className="pt-3.5 border-t border-border/70">
                  <button
                    type="button"
                    onClick={() => openViewer(item)}
                    className="flex items-center justify-between w-full text-sm font-semibold text-primary hover:underline text-left"
                  >
                    <span>{isPpt ? 'Open Presentation' : 'Open PDF'}</span>
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                  </button>
                </div>
              </div>
            </Card>
          );
        })}

        {filteredItems.length === 0 && (
          <div className="sm:col-span-2 lg:col-span-3 card p-12 text-center">
            <div className="w-14 h-14 rounded-2xl bg-primary-light text-primary flex items-center justify-center mx-auto mb-4">
              <FileText className="h-7 w-7" />
            </div>
            <h3 className="font-heading font-bold text-navy text-lg mb-2">
              {items.length === 0 ? emptyTitle : 'No matching materials found'}
            </h3>
            <p className="text-muted-foreground text-sm">
              {items.length === 0
                ? emptySubtitle
                : 'Try adjusting your search keywords or material filter.'}
            </p>
          </div>
        )}
      </div>

      {/* Full-Screen In-Portal Document Viewer (no floating modal, stays inside user panel) */}
      {activeItem &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={activeItem.title}
            onContextMenu={(e) => e.preventDefault()}
            className="biohub-protected-content fixed inset-0 z-50 flex flex-col w-screen h-[100dvh] bg-[#1b1b1b] text-white"
          >
            {/* Dark Navy Top Navigation Bar */}
            <div className="bg-navy text-white px-3 py-2.5 sm:px-5 sm:py-3 flex items-center justify-between gap-2.5 sm:gap-4 border-b border-white/10 shrink-0">
              <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setActiveItem(null)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors shrink-0"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
                <span
                  className={`px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full text-[10px] sm:text-[11px] font-bold uppercase tracking-wider shrink-0 ${
                    activeItem.type === 'PPT'
                      ? 'bg-lime text-navy'
                      : 'bg-skycyan text-navy'
                  }`}
                >
                  {activeItem.type}
                </span>
                <div className="min-w-0">
                  <h2 className="font-heading text-xs sm:text-base font-bold text-white truncate leading-tight">
                    {activeItem.title}
                  </h2>
                  <p className="text-[10px] sm:text-[11px] text-white/70 truncate">
                    {activeItem.subtitle} • {activeItem.dateLabel}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveItem(null)}
                aria-label="Close document viewer"
                className="p-2 rounded-lg text-white/80 hover:text-white hover:bg-white/15 transition-colors shrink-0"
              >
                <X className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            </div>

            {/* Full-Screen Embedded Viewer */}
            <div className="relative flex-1 bg-[#1b1b1b] overflow-hidden">
              {!iframeLoaded && activeItem.embedUrl && (
                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-background/95 gap-3">
                  <BioHubSpinner size="md" label="Loading document" />
                  <p className="text-xs text-muted-foreground">
                    Opening full screen inside BioHub Portal...
                  </p>
                </div>
              )}

              {activeItem.embedUrl ? (
                <div className="relative w-full h-full">
                  <iframe
                    src={activeItem.embedUrl}
                    title={activeItem.title}
                    onLoad={() => setIframeLoaded(true)}
                    className="w-full h-full border-0 bg-[#1b1b1b]"
                    allow="autoplay; fullscreen"
                    referrerPolicy="no-referrer-when-downgrade"
                    allowFullScreen
                  />
                  {/* Cover and block Google Drive's built-in top-right pop-out button so files stay inside the portal */}
                  <div
                    aria-hidden="true"
                    onContextMenu={(e) => e.preventDefault()}
                    title="Protected In-Portal Viewer"
                    className="absolute top-1.5 right-1.5 sm:top-2 sm:right-4 z-10 w-[68px] h-[58px] sm:w-[64px] sm:h-[56px] rounded-lg bg-[#1b1b1b] border border-white/10 shadow-sm flex items-center justify-center select-none pointer-events-auto cursor-default"
                  >
                    <Lock className="w-4 h-4 text-white/55" />
                  </div>
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center p-8 text-center bg-background text-foreground">
                  <AlertCircle className="w-10 h-10 text-destructive mb-3" />
                  <p className="font-heading font-bold text-navy text-base">
                    Unable to preview this file inside the portal
                  </p>
                  <p className="text-xs sm:text-sm text-muted-foreground mt-1 max-w-md">
                    Please contact your instructor to update the Google Drive share link.
                  </p>
                </div>
              )}
            </div>

            {/* Subtle Footer Note */}
            <div className="bg-navy/95 border-t border-white/10 px-3 sm:px-5 py-1.5 text-[10px] sm:text-[11px] text-white/70 flex items-center justify-between shrink-0">
              <span>Viewing securely inside BioHub Student Panel</span>
              <span className="hidden sm:inline">
                If preview asks for access, ask Admin to enable Viewer link sharing
              </span>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
