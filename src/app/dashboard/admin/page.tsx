import { prisma } from '@/lib/db';
import { getPortalSession } from '@/lib/auth';
import { ENROLLED_STUDENT_WHERE } from '@/lib/admin-helpers';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatCurrency } from '@/lib/utils';
import {
  User,
  Users,
  GraduationCap,
  Play,
  FileText,
  CreditCard,
  ClipboardList,
  BarChart3,
  Bell,
  Settings,
  ArrowRight,
  Microscope,
} from 'lucide-react';
import Link from 'next/link';
import { CellularLatticePattern } from '@/components/ui/bio-decorations';

export default async function AdminDashboardPage() {
  const session = await getPortalSession('admin');
  void session;

  const [totalStudents, totalUsers, totalCourses, totalBatches, totalRevenue, pendingBatchRequestsCount, recentStudents, upcomingClasses] =
    await Promise.all([
      prisma.user.count({ where: ENROLLED_STUDENT_WHERE }),
      prisma.user.count({ where: { role: 'STUDENT' } }),
      prisma.course.count(),
      prisma.batch.count(),
      prisma.feePayment.aggregate({ where: { status: 'PAID' }, _sum: { amount: true } }),
      prisma.batchJoinRequest.count({ where: { status: 'PENDING' } }),
      prisma.user.findMany({
        where: ENROLLED_STUDENT_WHERE,
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: { enrollments: { include: { batch: true } }, preferredBatch: true },
      }),
      prisma.liveClass.findMany({
        where: { isPublished: true },
        orderBy: { scheduledAt: 'asc' },
        take: 5,
        include: { batch: true },
      }),
    ]);

  return (
    <div className="space-y-5 sm:space-y-8 animate-in">
      {/* Admin Hero Header */}
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-navy-gradient text-white p-4 sm:p-8 shadow-elevated">
        <CellularLatticePattern className="absolute inset-0 text-white opacity-[0.06]" />
        <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-3 sm:gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full bg-white/10 border border-white/15 text-lime text-[11px] sm:text-xs font-bold mb-2 sm:mb-3">
              <Microscope className="w-3.5 h-3.5" />
              Institute Control Center
            </div>
            <h1 className="font-heading text-xl sm:text-3xl font-extrabold text-white">Dashboard Overview</h1>
            <p className="text-white/75 text-xs sm:text-base mt-0.5 sm:mt-1">Manage your Biology coaching institute</p>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/dashboard/admin/settings" prefetch={false}>
              <button className="inline-flex items-center gap-2 px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-xl border border-white/20 bg-white/10 text-xs sm:text-sm font-semibold text-white hover:bg-lime hover:text-navy hover:border-lime transition-all duration-200">
                <Settings className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                Settings
              </button>
            </Link>
          </div>
        </div>
      </div>

      {/* Pending Batch Approval Banner */}
      {pendingBatchRequestsCount > 0 && (
        <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 font-heading font-extrabold">
              {pendingBatchRequestsCount}
            </div>
            <div>
              <p className="font-heading font-bold text-navy text-sm sm:text-base">
                Pending Batch Approval Request{pendingBatchRequestsCount > 1 ? 's' : ''}
              </p>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Users are waiting for your approval to automatically join their requested batch.
              </p>
            </div>
          </div>
          <Link
            href="/dashboard/admin/users?filter=pending"
            prefetch={false}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-navy text-lime text-xs sm:text-sm font-bold hover:opacity-90 transition-opacity shrink-0"
          >
            Review Requests
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-5">
        <StatCard
          title="Total Students"
          value={totalStudents}
          icon={<Users className="h-4 w-4 sm:h-5 sm:w-5" />}
          iconBg="bg-primary-light text-primary"
        />
        <StatCard
          title="Courses"
          value={totalCourses}
          icon={<GraduationCap className="h-4 w-4 sm:h-5 sm:w-5" />}
          iconBg="bg-navy text-lime"
        />
        <StatCard
          title="Batches"
          value={totalBatches}
          icon={<Play className="h-4 w-4 sm:h-5 sm:w-5" />}
          iconBg="bg-cyan-light text-navy"
        />
        <StatCard
          title="Total Revenue"
          value={formatCurrency(Number(totalRevenue._sum.amount || 0))}
          icon={<CreditCard className="h-4 w-4 sm:h-5 sm:w-5" />}
          iconBg="bg-lime text-navy"
          variant="soft"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
        <div className="lg:col-span-2 space-y-4 sm:space-y-6">
          <Card className="overflow-hidden">
            <CardHeader className="flex flex-row items-center justify-between border-b border-border/60 pb-4">
              <CardTitle className="text-lg text-navy">Recent Students</CardTitle>
              <Link href="/dashboard/admin/students" prefetch={false} className="text-sm font-semibold text-primary hover:underline">
                View all
              </Link>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-background/70 text-xs uppercase tracking-wider text-muted-foreground">
                      <th className="text-left p-4 font-semibold">Student</th>
                      <th className="text-left p-4 font-semibold">Batch</th>
                      <th className="text-left p-4 font-semibold">Joined</th>
                      <th className="text-right p-4 font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {recentStudents.map((s) => (
                      <tr key={s.id} className="hover:bg-primary-light/30 transition-colors">
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-navy flex items-center justify-center text-lime text-xs font-extrabold shrink-0">
                              {s.name ? s.name.split(' ').map((n: string) => n[0]).join('').toUpperCase() : '?'}
                            </div>
                            <div className="min-w-0">
                              <div className="font-semibold text-navy truncate">{s.name}</div>
                              <div className="text-xs text-muted-foreground truncate">{s.email}</div>
                            </div>
                          </div>
                        </td>
                        <td className="p-4">
                          {s.enrollments[0]?.batch?.name || s.preferredBatch?.name ? (
                            <span className="px-2.5 py-1 rounded-full bg-primary-light text-primary text-xs font-semibold">
                              {s.enrollments[0]?.batch?.name || s.preferredBatch?.name}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </td>
                        <td className="p-4 text-muted-foreground tabular-nums">
                          {new Date(s.createdAt).toLocaleDateString()}
                        </td>
                        <td className="p-4 text-right">
                          <Link
                            href={`/dashboard/admin/students?studentId=${s.id}`}
                            prefetch={false}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-border bg-white text-xs font-semibold text-navy hover:bg-primary-light hover:text-primary hover:border-primary/30 transition-colors"
                          >
                            Student Details
                          </Link>
                        </td>
                      </tr>
                    ))}
                    {recentStudents.length === 0 && (
                      <tr>
                        <td colSpan={4} className="text-center py-8 text-muted-foreground">
                          No recent students
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between border-b border-border/60 pb-4">
              <CardTitle className="text-lg text-navy">Upcoming Live Classes</CardTitle>
              <Link href="/dashboard/admin/live-classes" prefetch={false} className="text-sm font-semibold text-primary hover:underline">
                View all
              </Link>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="divide-y divide-border/60">
                {upcomingClasses.map((cls) => (
                  <div key={cls.id} className="py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-primary-light text-primary flex items-center justify-center shrink-0">
                        <Play className="w-4 h-4 fill-current" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-navy truncate">{cls.title}</div>
                        <div className="text-xs text-muted-foreground">{cls.batch?.name || 'General'}</div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-xs sm:text-sm font-semibold text-navy tabular-nums">
                        {new Date(cls.scheduledAt).toLocaleDateString()}
                      </div>
                      <div className="text-xs text-muted-foreground">{cls.duration} min</div>
                    </div>
                  </div>
                ))}
                {upcomingClasses.length === 0 && (
                  <div className="text-center py-6 text-sm text-muted-foreground">No upcoming classes</div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <div>
          <Card>
            <CardHeader className="border-b border-border/60 pb-4">
              <CardTitle className="text-lg text-navy">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 pt-4">
              <QuickActionLink
                icon={<User className="h-4 w-4" />}
                title={`Registered Users (${totalUsers})`}
                href="/dashboard/admin/users"
              />
              <QuickActionLink
                icon={<Users className="h-4 w-4" />}
                title="Manage Students"
                href="/dashboard/admin/students"
              />
              <QuickActionLink
                icon={<GraduationCap className="h-4 w-4" />}
                title="Manage Courses"
                href="/dashboard/admin/courses"
              />
              <QuickActionLink
                icon={<Play className="h-4 w-4" />}
                title="Manage Live Classes"
                href="/dashboard/admin/live-classes"
              />
              <QuickActionLink
                icon={<FileText className="h-4 w-4" />}
                title="Upload PPTs & Notes"
                href="/dashboard/admin/ppts"
              />
              <QuickActionLink
                icon={<CreditCard className="h-4 w-4" />}
                title="Manage Fees"
                href="/dashboard/admin/fees"
              />
              <QuickActionLink
                icon={<ClipboardList className="h-4 w-4" />}
                title="Mock Tests"
                href="/dashboard/admin/mock-tests"
              />
              <QuickActionLink
                icon={<Bell className="h-4 w-4" />}
                title="Send Notification"
                href="/dashboard/admin/notifications"
              />
              <QuickActionLink
                icon={<BarChart3 className="h-4 w-4" />}
                title="Reports & Analytics"
                href="/dashboard/admin/reports"
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  title,
  value,
  icon,
  iconBg,
  variant = 'default',
}: {
  title: string;
  value: number | string;
  icon: React.ReactNode;
  iconBg: string;
  variant?: 'default' | 'soft';
}) {
  return (
    <Card variant={variant} className="p-3.5 sm:p-5 hover:-translate-y-0.5">
      <div className={`w-8 h-8 sm:w-11 sm:h-11 rounded-lg sm:rounded-xl ${iconBg} flex items-center justify-center mb-2 sm:mb-3.5`}>
        {icon}
      </div>
      <h3 className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-muted-foreground truncate">{title}</h3>
      <div className="text-lg sm:text-2xl font-heading font-extrabold text-navy mt-0.5 sm:mt-1 tabular-nums truncate">{value}</div>
    </Card>
  );
}

function QuickActionLink({ icon, title, href }: { icon: React.ReactNode; title: string; href: string }) {
  return (
    <Link
      href={href}
      prefetch={false}
      className="flex items-center justify-between p-3 rounded-xl border border-transparent hover:border-primary/15 hover:bg-primary-light/60 transition-all group"
    >
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-primary-light flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-colors">
          {icon}
        </div>
        <span className="text-sm font-semibold text-navy">{title}</span>
      </div>
      <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
    </Link>
  );
}
