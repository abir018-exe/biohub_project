import { prisma } from '@/lib/db';
import { getPortalSession } from '@/lib/auth';
import { notFound } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import Link from 'next/link';
import { getYouTubeEmbedUrl, canStudentAccessBatch, getStudentAccessContext } from '@/lib/media';
import { ArrowLeft, Clock, CheckCircle, Play } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function VideoWatchPage({ params }: { params: { id: string } }) {
  const session = await getPortalSession('student');
  const user = (session?.user as any) || {};

  const video = await prisma.video.findUnique({
    where: { id: params.id },
    include: { batch: true, chapter: true, course: true },
  });

  if (!video || !video.isPublished) {
    notFound();
  }

  const hasAccess = await canStudentAccessBatch(user.id, video.batchId, video.isDemo);
  if (!hasAccess) {
    notFound();
  }

  const access = user.id ? await getStudentAccessContext(user.id) : null;
  const backHref = video.isDemo && !access?.isEnrolledStudent ? '/dashboard/student/demo' : '/dashboard/student/videos';
  const backLabel = video.isDemo && !access?.isEnrolledStudent ? 'Back to Demo Library' : 'Back to Video Lectures';

  const progress = await prisma.videoProgress.findUnique({
    where: {
      userId_videoId: {
        userId: user.id,
        videoId: video.id,
      },
    },
  });

  return (
    <div className="space-y-6 max-w-5xl mx-auto animate-in">
      <div className="bg-white rounded-2xl border border-border/80 p-5 sm:p-6 shadow-card">
        <Link
          href={backHref}
          className="inline-flex items-center text-xs sm:text-sm font-semibold text-primary hover:underline mb-3 gap-1.5"
        >
          <ArrowLeft className="h-4 w-4" />
          {backLabel}
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="font-heading text-xl sm:text-2xl font-extrabold text-navy">{video.title}</h1>
            <p className="text-muted-foreground text-xs sm:text-sm mt-1">
              {video.batch?.name || video.course?.name || video.category.replace('_', ' ')}
              {video.duration ? ` • ${Math.floor(video.duration / 60)} minutes` : ''}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary-light text-primary text-xs font-bold self-start sm:self-center">
            <Play className="w-3.5 h-3.5 fill-current" />
            Lecture Player
          </span>
        </div>
      </div>

      <div className="aspect-video w-full rounded-3xl bg-navy overflow-hidden shadow-elevated border border-navy/20">
        {getYouTubeEmbedUrl(video.videoUrl) ? (
          <iframe
            src={getYouTubeEmbedUrl(video.videoUrl)!}
            title={video.title}
            className="w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <video
            src={video.videoUrl}
            controls
            className="w-full h-full"
            poster={video.thumbnailUrl || undefined}
          />
        )}
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-2">
          <Card>
            <CardHeader className="border-b border-border/60 pb-4">
              <CardTitle className="text-lg text-navy">Lecture Overview</CardTitle>
            </CardHeader>
            <CardContent className="pt-5">
              <p className="text-muted-foreground text-sm leading-relaxed">
                {video.description || 'No additional description provided for this lecture.'}
              </p>
            </CardContent>
          </Card>
        </div>

        <div>
          <Card variant="soft">
            <CardHeader className="border-b border-primary/10 pb-4">
              <CardTitle className="text-lg text-navy">Progress &amp; Status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-5">
              <div className="flex items-center justify-between text-sm">
                <span className="text-navy/75 font-medium">Completion Status</span>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${
                    progress?.completed
                      ? 'bg-success-light text-success'
                      : 'bg-white text-primary'
                  }`}
                >
                  <CheckCircle className="h-3.5 w-3.5" />
                  {progress?.completed ? 'Completed' : 'In Progress'}
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs text-navy/75 pt-3 border-t border-primary/10">
                <Clock className="w-4 h-4 text-primary" />
                <span>Watched duration: {Math.floor((progress?.watchedSeconds || 0) / 60)} mins</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
