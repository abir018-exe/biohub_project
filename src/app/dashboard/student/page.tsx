import { prisma } from '@/lib/db';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatCurrency, formatDate } from '@/lib/utils';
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
} from 'lucide-react';
import Link from 'next/link';
import { CellularLatticePattern } from '@/components/ui/bio-decorations';
import { syncStudentBatchFees } from '@/lib/fees';

export default async function StudentDashboardPage() {
  const session = await getServerSession(authOptions);
  const user = (session?.user as any) || {};

  if (user.id) {
    await syncStudentBatchFees(user.id);
  }

  // Fetch real data
  const [enrollments, recentNotifications, upcomingTests, feePayments] = await Promise.all([
    prisma.enrollment.findMany({
      where: { userId: user.id, isActive: true },
      include: { batch: true, course: true },
      orderBy: { enrolledAt: 'desc' },
      take: 3,
    }),
    prisma.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 5,
    }),
    prisma.mockTest.findMany({
      where: { isPublished: true },
      include: { _count: { select: { attempts: { where: { userId: user.id } } } } },
      take: 3,
    }),
    prisma.feePayment.findMany({
      where: { userId: user.id },
      orderBy: [{ installmentNo: 'asc' }, { dueDate: 'asc' }],
    }),
  ]);

  const pendingBalance = feePayments.reduce(
    (acc, f) => acc + (f.status === 'PAID' || f.status === 'REFUNDED' ? 0 : Number(f.amount || 0)),
    0
  );
  const recentFeePayments = feePayments.slice(0, 3);
  const unreadCount = recentNotifications.filter((n) => !n.isRead).length;

  return (
    <div className="space-y-8 animate-in">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-royal-gradient text-white p-6 sm:p-8 shadow-elevated">
        <CellularLatticePattern className="absolute inset-0 text-white opacity-[0.06]" />
        <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-5">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-lime text-xs font-bold mb-3">
              <Microscope className="w-3.5 h-3.5" />
              Student Portal
            </div>
            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Welcome back, {user.name || 'Student'}
            </h1>
            <p className="text-white/80 text-sm sm:text-base mt-1">
              Here&apos;s what&apos;s happening with your Biology studies today.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/dashboard/student/profile">
              <button className="flex items-center gap-3 px-4 py-2.5 rounded-2xl border border-white/20 bg-white/10 backdrop-blur-sm text-sm font-semibold text-white hover:bg-white hover:text-navy transition-all duration-200">
                <div className="h-8 w-8 rounded-xl bg-lime flex items-center justify-center text-navy text-xs font-extrabold">
                  {user.name ? user.name.split(' ').map((n: string) => n[0]).join('').toUpperCase() : '?'}
                </div>
                <span>{user.name || 'Profile'}</span>
              </button>
            </Link>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <StatCard
          title="Enrolled Courses"
          value={enrollments.length}
          icon={<GraduationCap className="h-5 w-5" />}
          iconBg="bg-primary-light text-primary"
          trend="+2 this month"
        />
        <StatCard
          title="Current Batch"
          value={enrollments[0]?.batch.name || '—'}
          icon={<Users className="h-5 w-5" />}
          iconBg="bg-navy text-lime"
          variant="soft"
        />
        <StatCard
          title="Pending Balance"
          value={formatCurrency(pendingBalance)}
          icon={<CreditCard className="h-5 w-5" />}
          iconBg={pendingBalance > 0 ? 'bg-destructive-light text-destructive' : 'bg-success-light text-success'}
        />
        <StatCard
          title="Notifications"
          value={unreadCount}
          icon={<Bell className="h-5 w-5" />}
          iconBg="bg-lime text-navy"
        />
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <QuickActionCard
          title="Live Classes"
          description="Join your upcoming live classes"
          icon={<Play className="h-5 w-5" />}
          href="/dashboard/student/live-classes"
        />
        <QuickActionCard
          title="Study Materials"
          description="PPTs, notes and video lectures"
          icon={<BookOpen className="h-5 w-5" />}
          href="/dashboard/study-materials"
        />
        <QuickActionCard
          title="Mock Tests"
          description="Practice NEET-style tests"
          icon={<ClipboardList className="h-5 w-5" />}
          href="/dashboard/student/mock-tests"
        />
        <QuickActionCard
          title="Results"
          description="View your test performance"
          icon={<FileText className="h-5 w-5" />}
          href="/dashboard/student/results"
        />
      </div>

      {/* Upcoming Classes & Recent Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between border-b border-border/60 pb-4">
              <CardTitle className="text-lg text-navy">Upcoming Classes</CardTitle>
              <Link href="/dashboard/student/live-classes" className="text-xs font-semibold text-primary hover:underline">
                View schedule
              </Link>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="divide-y divide-border/60">
                {enrollments.map((e) => (
                  <div key={e.id} className="flex items-center justify-between py-4 first:pt-1 last:pb-1 gap-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-primary-light text-primary flex items-center justify-center shrink-0">
                        <GraduationCap className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-navy truncate">{e.batch.name}</div>
                        <div className="text-xs text-muted-foreground truncate">{e.course.name}</div>
                      </div>
                    </div>
                    <Badge variant="default" className="shrink-0">Scheduled</Badge>
                  </div>
                ))}
                {enrollments.length === 0 && (
                  <div className="text-center py-8 text-sm text-muted-foreground">
                    No upcoming classes. Enroll in a batch to get started.
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between border-b border-border/60 pb-4">
              <CardTitle className="text-lg text-navy">Recent Video Lectures</CardTitle>
              <Link href="/dashboard/student/videos" className="text-sm font-semibold text-primary hover:underline">
                View all
              </Link>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="divide-y divide-border/60">
                <div className="flex items-center justify-between py-4 first:pt-1 gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-navy text-lime flex items-center justify-center shrink-0">
                      <Play className="w-4 h-4 fill-current" />
                    </div>
                    <div>
                      <div className="font-semibold text-navy">Cell Structure &amp; Function</div>
                      <div className="text-xs text-muted-foreground">Class 11 • Chapter 8</div>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-primary-light text-primary text-xs font-bold tabular-nums">
                    12:40
                  </span>
                </div>
                <div className="flex items-center justify-between py-4 last:pb-1 gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-navy text-skycyan flex items-center justify-center shrink-0">
                      <Play className="w-4 h-4 fill-current" />
                    </div>
                    <div>
                      <div className="font-semibold text-navy">Genetics Fundamentals</div>
                      <div className="text-xs text-muted-foreground">Class 12 • Chapter 5</div>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-primary-light text-primary text-xs font-bold tabular-nums">
                    18:20
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader className="border-b border-border/60 pb-4">
              <CardTitle className="text-lg text-navy">Upcoming Mock Tests</CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="divide-y divide-border/60">
                {upcomingTests.map((test) => (
                  <div key={test.id} className="flex items-center justify-between py-3.5 first:pt-1 last:pb-1 gap-3">
                    <div className="min-w-0">
                      <div className="font-semibold text-navy text-sm truncate">{test.title}</div>
                      <div className="text-xs text-muted-foreground mt-0.5">
                        {test.category} • {test.duration} min
                      </div>
                    </div>
                    <Badge variant={test._count.attempts > 0 ? 'success' : 'outline'} className="shrink-0">
                      {test._count.attempts > 0 ? 'Attempted' : 'Not Attempted'}
                    </Badge>
                  </div>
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
              <Link href="/dashboard/student/fees" className="text-xs font-semibold text-primary hover:underline">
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

      {/* Recent Notifications */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between border-b border-border/60 pb-4">
          <CardTitle className="text-lg text-navy">Recent Notifications</CardTitle>
          <Link href="/dashboard/student/notifications" className="text-sm font-semibold text-primary hover:underline">
            View all
          </Link>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="space-y-2">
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
            {recentNotifications.length === 0 && (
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
    <Card variant={variant} className="p-5 hover:-translate-y-0.5">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className={`w-11 h-11 rounded-xl ${iconBg} flex items-center justify-center shrink-0`}>
          {icon}
        </div>
        {trend && (
          <span className="px-2.5 py-1 rounded-full bg-accent-light text-navy text-[11px] font-bold">
            {trend}
          </span>
        )}
      </div>
      <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{title}</h3>
      <div className="text-2xl font-heading font-extrabold text-navy mt-1 tabular-nums truncate">{value}</div>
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
    <Link
      href={href}
      className="bg-white rounded-2xl border border-border/80 p-5 shadow-card hover:shadow-card-hover hover:-translate-y-0.5 hover:border-primary/30 transition-all duration-300 group flex flex-col justify-between"
    >
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="w-11 h-11 rounded-xl bg-primary-light flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-colors">
            {icon}
          </div>
          <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all" />
        </div>
        <h3 className="font-heading font-bold text-navy">{title}</h3>
        <p className="text-muted-foreground text-xs mt-1 leading-relaxed">{description}</p>
      </div>
    </Link>
  );
}
