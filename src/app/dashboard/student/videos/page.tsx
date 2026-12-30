import { prisma } from '@/lib/db';
import { getPortalSession } from '@/lib/auth';
import { Card } from '@/components/ui/card';
import { Play, Clock, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { CellularLatticePattern } from '@/components/ui/bio-decorations';
import { getStudentAccessContext, getStudentContentWhere } from '@/lib/media';
import { BatchAccessRequiredCard } from '@/components/student/batch-access-banner';

export const dynamic = 'force-dynamic';

export default async function VideosPage() {
  const session = await getPortalSession('student');
  const user = (session?.user as any) || {};

  const access = user.id ? await getStudentAccessContext(user.id) : null;
  const hasAccess = Boolean(access?.isEnrolledStudent);
  const whereClause =
    user.id && hasAccess ? await getStudentContentWhere(user.id) : { id: '__NO_BATCH_ACCESS__' };

  const videos = hasAccess
    ? await prisma.video.findMany({
        where: whereClause,
        include: { batch: true, chapter: true },
        orderBy: { uploadDate: 'desc' },
      })
    : [];

  return (
    <div className="space-y-6 sm:space-y-8 animate-in">
      <div>
        <h1 className="font-heading text-xl sm:text-3xl font-extrabold text-navy">Video Lectures</h1>
        <p className="text-muted-foreground text-xs sm:text-base mt-1">
          Watch chapter-wise video lectures for your enrolled batch
        </p>
      </div>

      {!hasAccess ? (
        <BatchAccessRequiredCard sectionName="video lectures" />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {videos.map((video) => (
            <VideoCard key={video.id} video={video} />
          ))}
          {videos.length === 0 && (
            <div className="sm:col-span-2 lg:col-span-3 card p-12 text-center">
              <div className="w-14 h-14 rounded-2xl bg-primary-light text-primary flex items-center justify-center mx-auto mb-4">
                <Play className="h-7 w-7" />
              </div>
              <h3 className="font-heading font-bold text-navy text-lg mb-2">No video lectures available</h3>
              <p className="text-muted-foreground text-sm">
                Video lectures for your batch will appear here once published.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function VideoCard({ video }: any) {
  return (
    <Card className="overflow-hidden hover:-translate-y-0.5 group flex flex-col justify-between">
      <Link href={`/dashboard/student/videos/${video.id}`} className="block">
        <div className="relative aspect-video bg-royal-gradient overflow-hidden">
          <CellularLatticePattern className="absolute inset-0 text-white opacity-[0.08]" />
          {video.thumbnailUrl && (
            <img
              src={video.thumbnailUrl}
              alt={video.title}
              className="w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform duration-300"
            />
          )}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-14 h-14 rounded-2xl bg-lime text-navy flex items-center justify-center shadow-elevated group-hover:scale-110 transition-transform duration-200">
              <Play className="h-6 w-6 fill-current ml-0.5" />
            </div>
          </div>
          {video.duration && (
            <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-lg bg-navy/85 text-white text-xs font-bold tabular-nums flex items-center gap-1">
              <Clock className="w-3 h-3 text-lime" />
              {Math.floor(video.duration / 60)} min
            </span>
          )}
        </div>
      </Link>

      <div className="p-5 flex-1 flex flex-col justify-between">
        <div>
          <h3 className="font-heading font-bold text-navy text-base leading-snug mb-2 group-hover:text-primary transition-colors">
            {video.title}
          </h3>
          <div className="flex items-center gap-2 text-xs text-muted-foreground mb-4">
            <span className="px-2.5 py-0.5 rounded-full bg-primary-light text-primary font-semibold">
              {video.batch?.name || 'General'}
            </span>
            <span>•</span>
            <span>{video.duration ? Math.floor(video.duration / 60) + ' min' : '—'}</span>
          </div>
        </div>
        <div className="flex items-center justify-between pt-3.5 border-t border-border/70">
          <span className="text-xs font-bold text-primary">Continue watching</span>
          <Link
            href={`/dashboard/student/videos/${video.id}`}
            className="inline-flex items-center gap-1 text-xs font-semibold text-navy hover:text-primary transition-colors"
          >
            View details <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </Card>
  );
}
