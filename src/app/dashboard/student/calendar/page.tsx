import { prisma } from '@/lib/db';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { Card } from '@/components/ui/card';
import { Calendar, Play, Clock } from 'lucide-react';
import { formatDateTime } from '@/lib/utils';
import { getStudentContentWhere } from '@/lib/media';

export const dynamic = 'force-dynamic';

export default async function StudentCalendarPage() {
  const session = await getServerSession(authOptions);
  const user = (session?.user as any) || {};
  const whereClause = user.id ? await getStudentContentWhere(user.id) : { isPublished: true };

  const classes = await prisma.liveClass.findMany({
    where: whereClause,
    include: { batch: true },
    orderBy: { scheduledAt: 'asc' },
  });

  const now = new Date();
  const monthLabel = now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const activeClassDays = new Set(
    classes
      .filter((c) => {
        const d = new Date(c.scheduledAt);
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      })
      .map((c) => new Date(c.scheduledAt).getDate())
  );

  return (
    <div className="space-y-8 animate-in">
      <div>
        <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-navy">Academic Calendar</h1>
        <p className="text-muted-foreground text-sm sm:text-base mt-1">
          View your upcoming classes and schedule
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        <Card className="lg:col-span-6 p-6 space-y-5">
          <div className="flex items-center justify-between p-3.5 rounded-xl bg-primary-light/70 border border-primary/15">
            <span className="flex items-center gap-2 text-sm font-bold text-navy">
              <Calendar className="h-4 w-4 text-primary" />
              {monthLabel}
            </span>
            <span className="text-xs font-semibold text-primary">
              {activeClassDays.size} class day(s)
            </span>
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => (
              <div key={day} className="text-center text-xs font-bold uppercase tracking-wider text-muted-foreground py-1">
                {day}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((d) => {
              const hasClass = activeClassDays.has(d);
              const isToday = d === now.getDate();
              return (
                <div
                  key={d}
                  className={`aspect-square flex items-center justify-center rounded-xl text-xs font-semibold tabular-nums ${
                    hasClass
                      ? 'bg-navy text-lime ring-2 ring-lime/50'
                      : isToday
                      ? 'bg-primary text-white'
                      : 'text-navy bg-background'
                  }`}
                >
                  {d}
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="lg:col-span-6 p-6 space-y-4">
          <h2 className="font-heading font-bold text-lg text-navy">Scheduled Live Classes</h2>
          <div className="space-y-3">
            {classes.map((cls) => (
              <ClassCard key={cls.id} cls={cls} />
            ))}
            {classes.length === 0 && (
              <div className="text-center py-8 text-sm text-muted-foreground">
                No upcoming classes scheduled
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

function ClassCard({ cls }: { cls: any }) {
  const isOnline = cls.isOnline !== false;
  return (
    <div className="flex items-center gap-3.5 p-3.5 rounded-xl border border-border/70 bg-background/60 hover:bg-primary-light/50 transition-colors">
      <div
        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
          isOnline ? 'bg-navy text-lime' : 'bg-primary-light text-primary'
        }`}
      >
        <Play className="h-4 w-4 fill-current" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="font-semibold text-navy text-sm truncate">{cls.title}</div>
        <div className="text-xs text-muted-foreground flex items-center gap-1.5 mt-0.5">
          <Clock className="h-3 w-3 text-primary" />
          <span>{formatDateTime(cls.scheduledAt)}</span>
          {cls.batch?.name && <span>• {cls.batch.name}</span>}
        </div>
      </div>
      {cls.meetingLink && (
        <a
          href={cls.meetingLink}
          target="_blank"
          rel="noopener noreferrer"
          className="px-3 py-1.5 rounded-lg bg-primary text-white text-xs font-bold shrink-0"
        >
          Join
        </a>
      )}
    </div>
  );
}
