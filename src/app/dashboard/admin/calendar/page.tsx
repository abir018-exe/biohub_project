import { prisma } from '@/lib/db';
import { Card } from '@/components/ui/card';
import { Calendar, Play, Clock, Bell } from 'lucide-react';
import { formatDateTime } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export default async function AdminCalendarPage() {
  const [classes, announcements] = await Promise.all([
    prisma.liveClass.findMany({
      where: { isPublished: true },
      include: { batch: true },
      orderBy: { scheduledAt: 'asc' },
      take: 20,
    }),
    prisma.announcement.findMany({
      where: { isPublished: true },
      include: { batch: true },
      orderBy: { createdAt: 'desc' },
      take: 10,
    }),
  ]);

  const events = [
    ...classes.map((c) => ({
      id: c.id,
      title: c.title,
      type: 'class',
      date: c.scheduledAt,
      batch: c.batch?.name,
      icon: <Play className="h-4 w-4 fill-current" />,
      color: 'bg-primary-light text-primary',
    })),
    ...announcements.map((a) => ({
      id: a.id,
      title: a.title,
      type: 'announcement',
      date: a.createdAt,
      batch: a.batch?.name,
      icon: <Bell className="h-4 w-4" />,
      color: 'bg-navy text-lime',
    })),
  ].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  return (
    <div className="space-y-8 animate-in">
      <div>
        <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-navy">Academic Calendar</h1>
        <p className="text-muted-foreground text-sm sm:text-base mt-1">
          View upcoming classes and announcements
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        <Card className="lg:col-span-6 p-4 sm:p-6 space-y-5">
          <CalendarHeader />
          <div className="grid grid-cols-7 gap-1.5">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => (
              <div key={day} className="text-center text-xs font-bold uppercase tracking-wider text-muted-foreground py-1">
                {day}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: 30 }, (_, i) => i + 1).map((d) => (
              <div
                key={d}
                className="min-h-[36px] sm:min-h-[44px] max-h-[48px] flex items-center justify-center rounded-xl text-xs font-semibold text-navy bg-background hover:bg-primary hover:text-white cursor-pointer transition-colors tabular-nums"
              >
                {d}
              </div>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-6 p-4 sm:p-6 space-y-4">
          <h2 className="font-heading font-bold text-lg text-navy">Upcoming Events</h2>
          <div className="space-y-3">
            {events.slice(0, 10).map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
            {events.length === 0 && (
              <div className="text-center py-8 text-sm text-muted-foreground">No upcoming events</div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

function CalendarHeader() {
  return (
    <div className="flex items-center justify-between p-3.5 rounded-xl bg-primary-light/70 border border-primary/15">
      <button className="flex items-center gap-2 text-sm font-bold text-navy hover:text-primary transition-colors">
        <Calendar className="h-4 w-4 text-primary" />
        September 2025
      </button>
      <div className="flex gap-1.5">
        <button className="w-8 h-8 rounded-lg border border-border bg-white flex items-center justify-center text-sm font-bold text-navy hover:bg-primary hover:text-white transition-colors">
          ‹
        </button>
        <button className="w-8 h-8 rounded-lg border border-border bg-white flex items-center justify-center text-sm font-bold text-navy hover:bg-primary hover:text-white transition-colors">
          ›
        </button>
      </div>
    </div>
  );
}

function EventCard({ event }: { event: any }) {
  return (
    <div className="flex items-center gap-3.5 p-3.5 rounded-xl border border-border/70 bg-background/60 hover:bg-primary-light/50 transition-colors">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${event.color}`}>
        {event.icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className="font-semibold text-navy text-sm truncate">{event.title}</div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground mt-0.5">
          <Clock className="h-3 w-3 shrink-0" />
          <span>{formatDateTime(event.date)}</span>
          {event.batch && (
            <>
              <span>•</span>
              <span>{event.batch}</span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
