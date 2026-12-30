import { prisma } from '@/lib/db';
import { getPortalSession } from '@/lib/auth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatCurrency, formatDate, formatDateTime } from '@/lib/utils';
import {
  Play,
  FileText,
  BookOpen,
  ClipboardList,
  CreditCard,
  Bell,
  GraduationCap,
  Users,
  ArrowRight,
  Microscope,
  Video,
  Activity,
  Trophy,
} from 'lucide-react';
import Link from 'next/link';
import { CellularLatticePattern } from '@/components/ui/bio-decorations';
import { syncStudentBatchFees } from '@/lib/fees';
import {
  getStudentAccessContext,
  getStudentAudienceContext,
  getStudentContentWhere,
} from '@/lib/media';
import { BatchAccessRequiredCard } from '@/components/student/batch-access-banner';

export const dynamic = 'force-dynamic';

export default async function StudentDashboardPage() {
  const session = await getPortalSession('student');
  const user = (session?.user as any) || {};

  if (user.id) {
    await syncStudentBatchFees(user.id);
  }

  const [access, contentWhere, audienceCtx] = user.id
    ? await Promise.all([
        getStudentAccessContext(user.id),
        getStudentContentWhere(user.id),
        getStudentAudienceContext(user.id),
      ])
    : [
        null,
        { id: '__NO_BATCH_ACCESS__' },
        { batchIds: [], notificationOr: [{ userId: null, batchId: null }], announcementOr: [{ batchId: null }] },
      ];

  const hasBatchAccess = Boolean(access?.isEnrolledStudent);

  const [
    enrollments,
    upcomingLiveClasses,
    recentVideos,
    recentNotifications,
    recentAnnouncements,
    upcomingTests,
    feePayments,
    attendanceRows,
  ] = await Promise.all([
    prisma.enrollment.findMany({
      where: { userId: user.id, isActive: true },
      include: { batch: true, course: true },
      orderBy: { enrolledAt: 'desc' },
      take: 3,
    }),
    prisma.liveClass.findMany({
      where: contentWhere,
      include: { batch: true },
      orderBy: { scheduledAt: 'asc' },
      take: 5,
    }),
    prisma.video.findMany({
      where: contentWhere,
      include: { batch: true, chapter: true },
      orderBy: { uploadDate: 'desc' },
      take: 4,
    }),
    prisma.notification.findMany({
      where: { OR: audienceCtx.notificationOr },
      orderBy: { createdAt: 'desc' },
      take: 6,
    }),
    prisma.announcement.findMany({
      where: { isPublished: true, OR: audienceCtx.announcementOr },
      orderBy: { createdAt: 'desc' },
      take: 3,
    }),
    prisma.mockTest.findMany({
      where: { ...contentWhere, testMode: 'ONLINE' },
      include: { _count: { select: { attempts: { where: { userId: user.id } } } } },
      orderBy: { createdAt: 'desc' },
      take: 4,
    }),
    prisma.feePayment.findMany({
      where: { userId: user.id },
      orderBy: [{ installmentNo: 'asc' }, { dueDate: 'asc' }],
    }),
    user.id
      ? prisma.attendance.findMany({
          where: { userId: user.id },
          select: { status: true },
        })
      : Promise.resolve([]),
  ]);

  const pendingBalance = feePayments.reduce(
    (acc, f) => acc + (f.status === 'PAID' || f.status === 'REFUNDED' ? 0 : Number(f.amount || 0)),
    0
  );
  const recentFeePayments = feePayments.slice(0, 3);
  const unreadCount = recentNotifications.filter(
    (n) => !n.isRead && (n.userId === user.id || n.userId === null)
  ).length;
  const totalAttendance = attendanceRows.length;
  const presentAttendance = attendanceRows.filter(
    (a) => a.status === 'PRESENT' || a.status === 'LATE'
  ).length;
  const attendancePct = totalAttendance > 0 ? Math.round((presentAttendance / totalAttendance) * 100) : null;

  return (
    <div className="space-y-5 sm:space-y-8 animate-in">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-royal-gradient text-white p-4 sm:p-8 shadow-elevated">
        <CellularLatticePattern className="absolute inset-0 text-white opacity-[0.06]" />
        <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-3.5 sm:gap-5">
          <div>
            <div className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full bg-white/10 border border-white/15 text-lime text-[11px] sm:text-xs font-bold mb-2 sm:mb-3">
              <Microscope className="w-3.5 h-3.5" />
              Student Portal
            </div>
            <h1 className="font-heading text-xl sm:text-3xl font-extrabold text-white tracking-tight">
              Welcome back, {user.name || 'Student'}
            </h1>
            <p className="text-white/80 text-xs sm:text-base mt-0.5 sm:mt-1">
              Here&apos;s what&apos;s happening with your Biology studies today.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/dashboard/student/profile" prefetch={false}>
              <button className="flex items-center gap-2.5 sm:gap-3 px-3 py-2 sm:px-4 sm:py-2.5 rounded-xl sm:rounded-2xl border border-white/20 bg-white/10 backdrop-blur-sm text-xs sm:text-sm font-semibold text-white hover:bg-white hover:text-navy transition-all duration-200">
                <div className="h-7 w-7 sm:h-8 sm:w-8 rounded-lg sm:rounded-xl bg-lime flex items-center justify-center text-navy text-[11px] sm:text-xs font-extrabold">
                  {user.name ? user.name.split(' ').map((n: string) => n[0]).join('').toUpperCase() : '?'}
                </div>
                <span>{user.name || 'Profile'}</span>
              </button>
            </Link>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-5">
        <StatCard
          title="Current Batch"
          value={enrollments[0]?.batch.name || 'Not Enrolled'}
          icon={<Users className="h-4 w-4 sm:h-5 sm:w-5" />}
          iconBg="bg-navy text-lime"
          variant="soft"
        />
        <StatCard
          title="Attendance"
          value={attendancePct !== null ? `${attendancePct}%` : '—'}
          icon={<Activity className="h-4 w-4 sm:h-5 sm:w-5" />}
          iconBg="bg-primary-light text-primary"
          trend={totalAttendance > 0 ? `${presentAttendance}/${totalAttendance}` : undefined}
        />
        <StatCard
          title="Pending Balance"
          value={formatCurrency(pendingBalance)}
          icon={<CreditCard className="h-4 w-4 sm:h-5 sm:w-5" />}
          iconBg={pendingBalance > 0 ? 'bg-destructive-light text-destructive' : 'bg-success-light text-success'}
        />
        <StatCard
          title="Notifications"
          value={unreadCount}
          icon={<Bell className="h-4 w-4 sm:h-5 sm:w-5" />}
          iconBg="bg-lime text-navy"
        />
      </div>

      {!hasBatchAccess && (
        <BatchAccessRequiredCard sectionName="video lectures, study materials, and mock tests" />
      )}

      {/* Quick Actions */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-5">
        <QuickActionCard
          title="Live Classes"
          description="Join your upcoming live classes"
          icon={<Play className="h-4 w-4 sm:h-5 sm:w-5" />}
          href="/dashboard/student/live-classes"
        />
        <QuickActionCard
          title="Study Materials"
          description="PPTs, notes and learning resources"
          icon={<BookOpen className="h-4 w-4 sm:h-5 sm:w-5" />}
          href="/dashboard/student/study-materials"
        />
        <QuickActionCard
          title="Mock Tests"
          description="Practice NEET-style tests"
          icon={<ClipboardList className="h-4 w-4 sm:h-5 sm:w-5" />}
          href="/dashboard/student/mock-tests"
        />
        <QuickActionCard
          title="Results & Reports"
          description="View test performance & report cards"
          icon={<FileText className="h-4 w-4 sm:h-5 sm:w-5" />}
          href="/dashboard/student/results"
        />
      </div>

      {/* Upcoming Live Classes & Recent Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
        <div className="lg:col-span-2 space-y-4 sm:space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between border-b border-border/60 pb-4">
              <CardTitle className="text-lg text-navy">Upcoming Live Classes</CardTitle>
              <Link href="/dashboard/student/live-classes" prefetch={false} className="text-xs font-semibold text-primary hover:underline">
                View all classes
              </Link>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="divide-y divide-border/60">
                {upcomingLiveClasses.map((cls) => (
                  <div key={cls.id} className="flex items-center justify-between py-4 first:pt-1 last:pb-1 gap-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-primary-light text-primary flex items-center justify-center shrink-0">
                        <Video className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-navy truncate">{cls.title}</div>
                        <div className="text-xs text-muted-foreground truncate">
                          {formatDateTime(cls.scheduledAt)} • {cls.batch?.name || 'All Students'}
                        </div>
                      </div>
                    </div>
                    {cls.meetingLink ? (
                      <a
                        href={cls.meetingLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-xl bg-primary text-white text-xs font-bold shrink-0 hover:bg-primary-hover transition-colors"
                      >
                        Join Meet
                      </a>
                    ) : (
                      <Badge variant="default" className="shrink-0">
                        {cls.isOnline ? 'Scheduled' : 'Offline'}
                      </Badge>
                    )}
                  </div>
                ))}
                {upcomingLiveClasses.length === 0 && (
                  <div className="text-center py-8 text-sm text-muted-foreground">
                    No live classes scheduled right now.
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between border-b border-border/60 pb-4">
              <CardTitle className="text-lg text-navy">Recent Video Lectures</CardTitle>
              <Link href="/dashboard/student/videos" prefetch={false} className="text-sm font-semibold text-primary hover:underline">
                View all
              </Link>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="divide-y divide-border/60">
                {recentVideos.map((video) => (
                  <Link
                    key={video.id}
                    href={`/dashboard/student/videos/${video.id}`}
                    prefetch={false}
                    className="flex items-center justify-between py-4 first:pt-1 last:pb-1 gap-4 hover:bg-primary-light/30 px-2 rounded-xl transition-colors"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-navy text-lime flex items-center justify-center shrink-0">
                        <Play className="w-4 h-4 fill-current" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-navy truncate">{video.title}</div>
                        <div className="text-xs text-muted-foreground truncate">
                          {video.batch?.name || video.category.replace('_', ' ')}
                        </div>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-primary-light text-primary text-xs font-bold tabular-nums shrink-0">
                      {video.duration ? `${Math.floor(video.duration / 60)} min` : 'Watch'}
                    </span>
                  </Link>
                ))}
                {recentVideos.length === 0 && (
                  <div className="text-center py-8 text-sm text-muted-foreground">
                    No video lectures uploaded yet.
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between border-b border-border/60 pb-4">
              <CardTitle className="text-lg text-navy">Available Mock Tests</CardTitle>
              <Link href="/dashboard/student/mock-tests" prefetch={false} className="text-xs font-semibold text-primary hover:underline">
                View all
              </Link>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="divide-y divide-border/60">
                {upcomingTests.map((test) => (
                  <Link
                    key={test.id}
                    href={`/dashboard/student/mock-tests/${test.id}/attempt`}
                    prefetch={false}
                    className="flex items-center justify-between py-3.5 first:pt-1 last:pb-1 gap-3 hover:bg-primary-light/25 px-1.5 rounded-xl transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-navy text-sm truncate">{test.title}</div>
                      <div className="text-xs text-muted-foreground mt-0.5">
                        {test.duration} min • {test.totalQuestions} Qs
                      </div>
                    </div>
                    <Badge variant={test._count.attempts > 0 ? 'success' : 'default'} className="shrink-0">
                      {test._count.attempts > 0 ? 'Attempted' : 'Start'}
                    </Badge>
                  </Link>
                ))}
                {upcomingTests.length === 0 && (
                  <div className="text-center py-6 text-sm text-muted-foreground">No mock tests available</div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between border-b border-border/60 pb-4">
              <CardTitle className="text-lg text-navy">Fee Payments</CardTitle>
              <Link href="/dashboard/student/fees" prefetch={false} className="text-xs font-semibold text-primary hover:underline">
                Pay / View all
              </Link>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="divide-y divide-border/60">
                {recentFeePayments.map((fee) => (
                  <div key={fee.id} className="flex items-center justify-between py-3.5 first:pt-1 last:pb-1 gap-3">
                    <div>
                      <div className="font-semibold text-navy text-sm">
                        Installment {fee.installmentNo} • {formatCurrency(Number(fee.amount || 0))}
                      </div>
                      <div className="text-xs text-muted-foreground">{formatDate(fee.dueDate || new Date())}</div>
                    </div>
                    <Badge variant={fee.status === 'PAID' ? 'success' : 'default'}>
                      {fee.status}
                    </Badge>
                  </div>
                ))}
                {recentFeePayments.length === 0 && (
                  <div className="text-center py-6 text-sm text-muted-foreground">No fee records</div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Recent Notifications & Rank Board Announcements */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between border-b border-border/60 pb-4">
          <CardTitle className="text-lg text-navy">Recent Notifications &amp; Rank Boards</CardTitle>
          <Link href="/dashboard/student/notifications" prefetch={false} className="text-sm font-semibold text-primary hover:underline">
            View all
          </Link>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="space-y-2">
            {recentAnnouncements.map((a) => (
              <Link
                key={`ann-${a.id}`}
                href="/dashboard/student/notifications"
                prefetch={false}
                className="flex items-start gap-3.5 p-3.5 rounded-xl bg-lime/20 border border-lime/40 hover:bg-lime/30 transition-colors"
              >
                <div className="w-9 h-9 rounded-xl bg-navy text-lime flex items-center justify-center shrink-0 mt-0.5">
                  <Trophy className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-navy text-sm">{a.title}</div>
                  <div className="text-muted-foreground text-xs mt-0.5">{a.content || 'View Rank Board leaderboard table'}</div>
                  <div className="text-[11px] text-primary font-semibold mt-1">Open Result Rank Board →</div>
                </div>
              </Link>
            ))}
            {recentNotifications.map((notification) => (
              <div
                key={notification.id}
                className="flex items-start gap-3.5 p-3.5 rounded-xl hover:bg-primary-light/50 transition-colors"
              >
                <div className="w-9 h-9 rounded-xl bg-primary-light flex items-center justify-center text-primary shrink-0 mt-0.5">
                  <Bell className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-navy text-sm">{notification.title}</div>
                  <div className="text-muted-foreground text-xs mt-0.5">{notification.message || ''}</div>
                  <div className="text-[11px] text-muted-foreground mt-1.5">{formatDate(notification.createdAt)}</div>
                </div>
              </div>
            ))}
            {recentNotifications.length === 0 && recentAnnouncements.length === 0 && (
              <div className="text-center py-6 text-sm text-muted-foreground">No notifications</div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function StatCard({
  title,
  value,
  icon,
  iconBg,
  trend,
  variant = 'default',
}: {
  title: string;
  value: React.ReactNode;
  icon: React.ReactNode;
  iconBg: string;
  trend?: string;
  variant?: 'default' | 'soft';
}) {
  return (
    <Card variant={variant} className="p-3.5 sm:p-5 hover:-translate-y-0.5">
      <div className="flex items-start justify-between gap-2 sm:gap-3 mb-2 sm:mb-4">
        <div className={`w-8 h-8 sm:w-11 sm:h-11 rounded-lg sm:rounded-xl ${iconBg} flex items-center justify-center shrink-0`}>
          {icon}
        </div>
        {trend && (
          <span className="px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full bg-accent-light text-navy text-[10px] sm:text-[11px] font-bold">
            {trend}
          </span>
        )}
      </div>
      <h3 className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-muted-foreground truncate">{title}</h3>
      <div className="text-lg sm:text-2xl font-heading font-extrabold text-navy mt-0.5 sm:mt-1 tabular-nums truncate">{value}</div>
    </Card>
  );
}

function QuickActionCard({
  title,
  description,
  icon,
  href,
}: {
  title: string;
  description: string;
  icon: React.ReactNode;
  href: string;
}) {
  return (
    <Link href={href} prefetch={false} className="block group">
      <Card className="p-3.5 sm:p-5 h-full hover:-translate-y-0.5 hover:border-primary/40 transition-all">
        <div className="w-8 h-8 sm:w-11 sm:h-11 rounded-lg sm:rounded-xl bg-primary-light text-primary flex items-center justify-center mb-2.5 sm:mb-4 group-hover:bg-primary group-hover:text-white transition-colors">
          {icon}
        </div>
        <h3 className="font-heading font-bold text-navy text-xs sm:text-base mb-0.5 sm:mb-1 flex items-center justify-between gap-1">
          <span className="truncate">{title}</span>
          <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0" />
        </h3>
        <p className="text-[11px] sm:text-xs text-muted-foreground leading-relaxed line-clamp-2">{description}</p>
      </Card>
    </Link>
  );
}
