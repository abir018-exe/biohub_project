'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  FileText,
  Lock,
  Move,
  Presentation,
  RotateCcw,
  Search,
  X,
  ZoomIn,
  ZoomOut,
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

const ZOOM_LEVELS = [0.75, 1, 1.25, 1.5, 1.75, 2, 2.5] as const;
const DEFAULT_ZOOM_INDEX = 1; // 100%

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
  const [zoomIndex, setZoomIndex] = useState<number>(DEFAULT_ZOOM_INDEX);
  const [isPanMode, setIsPanMode] = useState(false);
  const viewerScrollRef = useRef<HTMLDivElement | null>(null);
  const panStateRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startScrollLeft: number;
    startScrollTop: number;
  } | null>(null);

  const zoom = ZOOM_LEVELS[zoomIndex] ?? 1;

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
    setZoomIndex(DEFAULT_ZOOM_INDEX);
    setIsPanMode(false);
    setActiveItem(item);
  };

  const applyZoomIndex = (nextIndex: number) => {
    const clamped = Math.max(0, Math.min(ZOOM_LEVELS.length - 1, nextIndex));
    const prevZoom = ZOOM_LEVELS[zoomIndex] ?? 1;
    const nextZoom = ZOOM_LEVELS[clamped] ?? 1;
    setZoomIndex(clamped);
    if (nextZoom <= 1) {
      setIsPanMode(false);
    }

    requestAnimationFrame(() => {
      const container = viewerScrollRef.current;
      if (!container) return;
      if (nextZoom <= 1) {
        container.scrollTo({ left: 0, top: 0 });
      } else if (prevZoom <= 1 && nextZoom > 1) {
        container.scrollLeft = Math.max(0, (container.scrollWidth - container.clientWidth) / 2);
      }
    });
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
                <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-background/95 gap-3">
                  <BioHubSpinner size="md" label="Loading document" />
                  <p className="text-xs text-muted-foreground">
                    Opening full screen inside BioHub Portal...
                  </p>
                </div>
              )}

              {activeItem.embedUrl ? (
                <div
                  ref={viewerScrollRef}
                  className="relative w-full h-full overflow-auto bg-[#1b1b1b]"
                >
                  <div
                    className="relative"
                    style={{
                      width: `${zoom * 100}%`,
                      height: `${zoom * 100}%`,
                    }}
                  >
                    <div
                      className="relative origin-top-left"
                      style={
                        zoom === 1
                          ? { width: '100%', height: '100%' }
                          : {
                              width: `${100 / zoom}%`,
                              height: `${100 / zoom}%`,
                              transform: `scale(${zoom})`,
                              transformOrigin: 'top left',
                            }
                      }
                    >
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

                    {/* Touch/Mouse drag-to-pan layer when Pan Mode is enabled on zoomed documents */}
                    {zoom > 1 && isPanMode && (
                      <div
                        aria-label="Drag to pan zoomed document"
                        onPointerDown={(e) => {
                          const container = viewerScrollRef.current;
                          if (!container) return;
                          e.currentTarget.setPointerCapture(e.pointerId);
                          panStateRef.current = {
                            pointerId: e.pointerId,
                            startX: e.clientX,
                            startY: e.clientY,
                            startScrollLeft: container.scrollLeft,
                            startScrollTop: container.scrollTop,
                          };
                        }}
                        onPointerMove={(e) => {
                          const state = panStateRef.current;
                          const container = viewerScrollRef.current;
                          if (!state || !container || state.pointerId !== e.pointerId) return;
                          container.scrollLeft = state.startScrollLeft - (e.clientX - state.startX);
                          container.scrollTop = state.startScrollTop - (e.clientY - state.startY);
                        }}
                        onPointerUp={(e) => {
                          if (panStateRef.current?.pointerId === e.pointerId) {
                            panStateRef.current = null;
                          }
                        }}
                        onPointerCancel={(e) => {
                          if (panStateRef.current?.pointerId === e.pointerId) {
                            panStateRef.current = null;
                          }
                        }}
                        className="absolute inset-0 z-20 cursor-grab active:cursor-grabbing touch-none bg-transparent"
                      />
                    )}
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

            {/* Bottom Zoom Toolbar & Security Note */}
            <div className="bg-navy border-t border-white/15 px-3 sm:px-5 py-2 text-white flex items-center justify-between gap-2 shrink-0">
              <span className="hidden md:inline text-[11px] text-white/70">
                Viewing securely inside BioHub Student Panel
              </span>

              {activeItem.embedUrl && (
                <div className="flex items-center justify-center sm:justify-start gap-1.5 w-full md:w-auto">
                  <button
                    type="button"
                    onClick={() => applyZoomIndex(zoomIndex - 1)}
                    disabled={zoomIndex <= 0}
                    aria-label="Zoom out"
                    title="Zoom out"
                    className="inline-flex items-center justify-center w-9 h-9 sm:w-8 sm:h-8 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-40 disabled:pointer-events-none text-white transition-colors"
                  >
                    <ZoomOut className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => applyZoomIndex(DEFAULT_ZOOM_INDEX)}
                    title={zoom === 1 ? 'Current zoom level' : 'Tap to reset to 100%'}
                    className="px-2.5 h-9 sm:h-8 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold tabular-nums text-white min-w-[54px] transition-colors"
                  >
                    {Math.round(zoom * 100)}%
                  </button>

                  <button
                    type="button"
                    onClick={() => applyZoomIndex(zoomIndex + 1)}
                    disabled={zoomIndex >= ZOOM_LEVELS.length - 1}
                    aria-label="Zoom in"
                    title="Zoom in"
                    className="inline-flex items-center justify-center w-9 h-9 sm:w-8 sm:h-8 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-40 disabled:pointer-events-none text-white transition-colors"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>

                  {zoom > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() => setIsPanMode((prev) => !prev)}
                        aria-pressed={isPanMode}
                        title={isPanMode ? 'Switch back to document scroll' : 'Drag to move around zoomed page'}
                        className={`inline-flex items-center gap-1 px-2.5 h-9 sm:h-8 rounded-lg text-xs font-bold transition-colors ml-1 ${
                          isPanMode
                            ? 'bg-lime text-navy shadow-sm'
                            : 'bg-white/10 text-white hover:bg-white/20'
                        }`}
                      >
                        <Move className="w-3.5 h-3.5" />
                        <span>{isPanMode ? 'Panning' : 'Move'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => applyZoomIndex(DEFAULT_ZOOM_INDEX)}
                        aria-label="Reset zoom"
                        title="Reset zoom"
                        className="inline-flex items-center justify-center w-9 h-9 sm:w-8 sm:h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white/85 transition-colors"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              )}

              <span className="hidden lg:inline text-[11px] text-white/60">
                Protected In-Portal Viewer
              </span>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
