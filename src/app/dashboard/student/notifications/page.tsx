import { prisma } from '@/lib/db';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Bell, Trophy, Medal } from 'lucide-react';
import Link from 'next/link';
import { MarkReadButton } from './student-notifications-client';

export const dynamic = 'force-dynamic';

export default async function StudentNotificationsPage() {
  const session = await getServerSession(authOptions);
  const user = (session?.user as any) || {};

  const studentRecord = user.id
    ? await prisma.user.findUnique({
        where: { id: user.id },
        select: {
          preferredBatchId: true,
          enrollments: { where: { isActive: true }, select: { batchId: true } },
        },
      })
    : null;

  const batchIds = Array.from(
    new Set([
      ...(studentRecord?.preferredBatchId ? [studentRecord.preferredBatchId] : []),
      ...(studentRecord?.enrollments.map((e) => e.batchId) || []),
    ])
  );

  const audienceOr: any[] = [{ userId: null, batchId: null }];
  if (user.id) audienceOr.push({ userId: user.id });
  if (batchIds.length > 0) audienceOr.push({ batchId: { in: batchIds }, userId: null });

  const announcementOr: any[] = [{ batchId: null }];
  if (batchIds.length > 0) announcementOr.push({ batchId: { in: batchIds } });

  const [notifications, announcements] = await Promise.all([
    prisma.notification.findMany({
      where: { OR: audienceOr },
      orderBy: { createdAt: 'desc' },
      take: 100,
    }),
    prisma.announcement.findMany({
      where: {
        isPublished: true,
        OR: announcementOr,
      },
      include: {
        batch: { select: { name: true } },
        mockTest: {
          select: {
            id: true,
            title: true,
            testMode: true,
            totalMarks: true,
            attempts: {
              include: {
                user: {
                  select: {
                    id: true,
                    name: true,
                    preferredBatch: { select: { name: true } },
                  },
                },
              },
              orderBy: [{ score: 'desc' }, { timeTaken: 'asc' }],
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 30,
    }),
  ]);

  return (
    <div className="space-y-8 animate-in">
      <div>
        <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-navy">
          Notifications & Result Rank Board
        </h1>
        <p className="text-muted-foreground text-sm sm:text-base mt-1">
          View alerts from your instructors and official merit rank board announcements
        </p>
      </div>

      {/* Published Result Rank Boards & Announcements */}
      {announcements.length > 0 && (
        <div className="space-y-5">
          <div className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-primary" />
            <h2 className="font-heading text-xl font-bold text-navy">
              Result Rank Board & Merit Leaderboard
            </h2>
          </div>

          {announcements.map((a) => (
            <Card key={a.id} className="overflow-hidden border-primary/25 shadow-sm">
              <div className="p-5 bg-navy text-white">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-lime text-navy flex items-center justify-center shrink-0">
                      <Trophy className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-heading font-bold text-base sm:text-lg">{a.title}</h3>
                      {a.content && <p className="text-xs sm:text-sm text-white/80 mt-0.5">{a.content}</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className="bg-white/15 text-white border-white/20">
                      {a.batch?.name || 'All Students'}
                    </Badge>
                    <span className="text-xs text-white/70">
                      {new Date(a.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>

              {a.mockTest && (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left border-collapse">
                    <thead>
                      <tr className="border-b border-border bg-primary-light/40 text-xs uppercase tracking-wider text-muted-foreground">
                        <th className="py-3 px-4">Rank</th>
                        <th className="py-3 px-4">Student</th>
                        <th className="py-3 px-4">Batch</th>
                        <th className="py-3 px-4">Score</th>
                        <th className="py-3 px-4">Percentage</th>
                        <th className="py-3 px-4">Remarks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {a.mockTest.attempts.map((att, idx) => {
                        const displayRank = att.rank ?? idx + 1;
                        const isMe = att.userId === user.id;
                        const pct = Math.round(Number(att.percentage || 0));
                        return (
                          <tr
                            key={att.id}
                            className={
                              isMe
                                ? 'bg-lime/25 font-semibold'
                                : 'hover:bg-primary-light/20 transition-colors'
                            }
                          >
                            <td className="py-3 px-4 font-extrabold text-navy tabular-nums">
                              <span className="inline-flex items-center gap-1.5">
                                {displayRank <= 3 && (
                                  <Medal
                                    className={`h-4 w-4 ${
                                      displayRank === 1
                                        ? 'text-amber-500'
                                        : displayRank === 2
                                        ? 'text-slate-400'
                                        : 'text-amber-700'
                                    }`}
                                  />
                                )}
                                #{displayRank}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-navy font-semibold">
                              {att.user?.name || 'Student'}
                              {isMe && (
                                <span className="ml-2 text-[11px] font-bold px-2 py-0.5 rounded-full bg-navy text-lime">
                                  You
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-muted-foreground">
                              {att.user?.preferredBatch?.name || 'General'}
                            </td>
                            <td className="py-3 px-4 font-bold text-navy tabular-nums">
                              {att.score} / {att.totalMarks}
                            </td>
                            <td className="py-3 px-4">
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-xs font-bold tabular-nums ${
                                  pct >= 60 ? 'bg-success-light text-success' : 'bg-destructive/10 text-destructive'
                                }`}
                              >
                                {pct}%
                              </span>
                            </td>
                            <td className="py-3 px-4 text-xs text-muted-foreground">
                              {att.remarks || '—'}
                            </td>
                          </tr>
                        );
                      })}
                      {a.mockTest.attempts.length === 0 && (
                        <tr>
                          <td colSpan={6} className="py-6 text-center text-muted-foreground">
                            No scores published in this rank board yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      {/* Individual & Broadcast Notifications */}
      <div className="space-y-3.5">
        <h2 className="font-heading text-xl font-bold text-navy">Recent Alerts</h2>
        {notifications.map((n) => (
          <Card key={n.id} className="p-5 hover:bg-primary-light/30 transition-colors">
            <div className="flex items-start gap-4">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                  !n.isRead ? 'bg-navy text-lime' : 'bg-primary-light text-primary'
                }`}
              >
                <Bell className="h-4 w-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="font-heading font-bold text-navy text-sm sm:text-base">
                      {n.title}
                    </div>
                    {!n.isRead && n.userId === user.id && (
                      <span className="w-2 h-2 rounded-full bg-primary shrink-0" />
                    )}
                    {!n.userId && (
                      <Badge variant="outline" className="text-[10px]">
                        {n.batchId ? 'Batch Alert' : 'Announcement'}
                      </Badge>
                    )}
                  </div>
                  {!n.isRead && n.userId === user.id && <MarkReadButton id={n.id} />}
                </div>
                {n.message && (
                  <p className="text-muted-foreground text-sm mt-1 leading-relaxed">{n.message}</p>
                )}
                <div className="flex items-center gap-3 text-xs text-muted-foreground mt-2 font-medium">
                  <span>
                    {new Date(n.createdAt).toLocaleDateString()} • {n.type}
                  </span>
                  {n.link && (
                    <Link href={n.link} className="text-primary font-semibold hover:underline">
                      Open Link →
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </Card>
        ))}

        {notifications.length === 0 && announcements.length === 0 && (
          <div className="card p-12 text-center">
            <div className="w-14 h-14 rounded-2xl bg-primary-light text-primary flex items-center justify-center mx-auto mb-4">
              <Bell className="h-7 w-7" />
            </div>
            <h3 className="font-heading font-bold text-navy text-lg mb-2">No notifications</h3>
            <p className="text-muted-foreground text-sm">
              You will receive notifications and merit rank boards here from your instructors.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
