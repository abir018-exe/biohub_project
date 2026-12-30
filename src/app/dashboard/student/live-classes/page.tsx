import { prisma } from '@/lib/db';
import { getPortalSession } from '@/lib/auth';
import { Card } from '@/components/ui/card';
import { formatDateTime } from '@/lib/utils';
import { Play, Video, Calendar, Link as LinkIcon, Users, MapPin } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { getStudentAccessContext, getStudentContentWhere } from '@/lib/media';
import { BatchAccessRequiredCard } from '@/components/student/batch-access-banner';

export const dynamic = 'force-dynamic';

export default async function LiveClassesPage() {
  const session = await getPortalSession('student');
  const user = (session?.user as any) || {};

  const access = user.id ? await getStudentAccessContext(user.id) : null;
  const hasAccess = Boolean(access?.isEnrolledStudent);
  const whereClause =
    user.id && hasAccess ? await getStudentContentWhere(user.id) : { id: '__NO_BATCH_ACCESS__' };

  const liveClasses = hasAccess
    ? await prisma.liveClass.findMany({
        where: whereClause,
        include: { batch: true },
        orderBy: { scheduledAt: 'asc' },
      })
    : [];

  return (
    <div className="space-y-6 sm:space-y-8 animate-in">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="font-heading text-xl sm:text-3xl font-extrabold text-navy">Live Classes</h1>
          <p className="text-muted-foreground text-xs sm:text-base mt-1">
            Join scheduled online and offline classes for your enrolled batch
          </p>
        </div>
      </div>

      {!hasAccess ? (
        <BatchAccessRequiredCard sectionName="live classes" />
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {liveClasses.map((cls) => (
            <LiveClassCard key={cls.id} cls={cls} />
          ))}
          {liveClasses.length === 0 && (
            <div className="md:col-span-2 lg:col-span-3 card p-12 text-center">
              <div className="w-14 h-14 rounded-2xl bg-primary-light text-primary flex items-center justify-center mx-auto mb-4">
                <Video className="h-7 w-7" />
              </div>
              <h3 className="font-heading font-bold text-navy text-lg mb-2">No live classes scheduled</h3>
              <p className="text-muted-foreground text-sm">Check back later for upcoming classes.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function LiveClassCard({ cls }: any) {
  const isOnline = cls.isOnline !== false;
  return (
    <Card className="p-6 flex flex-col justify-between hover:-translate-y-0.5 group">
      <div>
        <div className="flex items-start justify-between mb-4">
          <div className="w-11 h-11 rounded-xl bg-navy text-lime flex items-center justify-center">
            <Play className="h-5 w-5 fill-current" />
          </div>
          <Badge variant={isOnline ? 'default' : 'accent'}>
            {isOnline ? 'Online' : 'Offline'}
          </Badge>
        </div>
        <h3 className="font-heading font-bold text-navy text-base leading-snug mb-3 group-hover:text-primary transition-colors">
          {cls.title}
        </h3>
        <div className="space-y-2.5 mb-5">
          <div className="flex items-center gap-2 text-xs sm:text-sm text-muted-foreground">
            <Calendar className="h-4 w-4 text-primary shrink-0" />
            <span>{formatDateTime(cls.scheduledAt)}</span>
          </div>
          <div className="flex items-center gap-2 text-xs sm:text-sm text-muted-foreground">
            <Users className="h-4 w-4 text-primary shrink-0" />
            <span>{cls.batch?.name || 'General Batch'}</span>
          </div>
          {cls.description && (
            <p className="text-xs sm:text-sm text-muted-foreground line-clamp-2 pt-1">{cls.description}</p>
          )}
        </div>
      </div>

      <div className="pt-4 border-t border-border/70">
        {cls.meetingLink ? (
          <a
            href={cls.meetingLink}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-primary-hover transition-colors shadow-sm"
          >
            <LinkIcon className="h-4 w-4" /> Join Meeting
          </a>
        ) : (
          <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-navy bg-primary-light/70 px-3.5 py-2.5 rounded-xl">
            <MapPin className="h-4 w-4 text-primary shrink-0" />
            <span>Classroom: {cls.location || 'To be announced'}</span>
          </div>
        )}
      </div>
    </Card>
  );
}
