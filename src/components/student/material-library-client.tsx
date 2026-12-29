'use client';

import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  FileText,
  Lock,
  Maximize2,
  Minimize2,
  Presentation,
  Search,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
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
  const [isExpanded, setIsExpanded] = useState(false);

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
    setIsExpanded(false);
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

      {/* In-Portal Google Drive Viewer Modal */}
      <Dialog open={Boolean(activeItem)} onOpenChange={(open) => !open && setActiveItem(null)}>
        <DialogContent
          className={`flex flex-col p-0 overflow-hidden gap-0 [&>button:last-child]:text-white/80 [&>button:last-child]:hover:bg-white/15 [&>button:last-child]:hover:text-white ${
            isExpanded
              ? 'w-[98vw] max-w-[98vw] h-[94dvh] max-h-[94dvh]'
              : 'w-[96vw] sm:w-[92vw] max-w-5xl h-[86dvh] max-h-[86dvh]'
          }`}
        >
          {activeItem && (
            <>
              {/* Dark Navy Viewer Top Bar */}
              <div className="bg-navy text-white px-4 py-3 sm:px-6 sm:py-4 flex items-center justify-between gap-3 shrink-0 pr-12">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider shrink-0 ${
                      activeItem.type === 'PPT'
                        ? 'bg-lime text-navy'
                        : 'bg-skycyan text-navy'
                    }`}
                  >
                    {activeItem.type}
                  </span>
                  <div className="min-w-0">
                    <DialogTitle className="text-sm sm:text-base font-bold text-white truncate">
                      {activeItem.title}
                    </DialogTitle>
                    <p className="text-[11px] text-white/70 truncate">
                      {activeItem.subtitle} • {activeItem.dateLabel}
                    </p>
                  </div>
                </div>

                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setIsExpanded((prev) => !prev)}
                  className="text-white/85 hover:text-white hover:bg-white/10 rounded-xl shrink-0 hidden sm:inline-flex"
                  title={isExpanded ? 'Restore size' : 'Maximize viewer'}
                >
                  {isExpanded ? (
                    <>
                      <Minimize2 className="w-4 h-4" />
                      <span className="text-xs">Restore</span>
                    </>
                  ) : (
                    <>
                      <Maximize2 className="w-4 h-4" />
                      <span className="text-xs">Fullscreen</span>
                    </>
                  )}
                </Button>
              </div>

              {/* Embedded Viewer Container */}
              <div className="relative flex-1 bg-background overflow-hidden">
                {!iframeLoaded && activeItem.embedUrl && (
                  <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-background/95 gap-3">
                    <BioHubSpinner size="md" label="Loading document" />
                    <p className="text-xs text-muted-foreground">
                      Opening inside BioHub Portal...
                    </p>
                  </div>
                )}

                {activeItem.embedUrl ? (
                  <div className="relative w-full h-full">
                    <iframe
                      src={activeItem.embedUrl}
                      title={activeItem.title}
                      onLoad={() => setIframeLoaded(true)}
                      className="w-full h-full border-0 bg-white"
                      allow="autoplay; fullscreen"
                      referrerPolicy="no-referrer-when-downgrade"
                      allowFullScreen
                    />
                    {/* Cover and block Google Drive's built-in top-right pop-out button so files stay inside the portal */}
                    <div
                      aria-hidden="true"
                      onContextMenu={(e) => e.preventDefault()}
                      title="Protected In-Portal Viewer"
                      className="absolute top-1.5 right-2 sm:top-2 sm:right-4 z-10 w-[56px] h-[50px] sm:w-[60px] sm:h-[54px] rounded-lg bg-[#1b1b1b] border border-white/10 shadow-sm flex items-center justify-center select-none pointer-events-auto cursor-default"
                    >
                      <Lock className="w-4 h-4 text-white/55" />
                    </div>
                  </div>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center p-8 text-center">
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
              <div className="bg-white border-t border-border/70 px-4 py-2 text-[11px] text-muted-foreground flex items-center justify-between shrink-0">
                <span>Viewing securely inside BioHub Student Panel</span>
                <span className="hidden sm:inline">
                  If preview asks for access, ask Admin to enable Viewer link sharing
                </span>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
