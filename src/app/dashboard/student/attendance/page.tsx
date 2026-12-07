import { prisma } from '@/lib/db';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { Card } from '@/components/ui/card';
import { Activity, CheckCircle2, XCircle, Clock } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function StudentAttendancePage() {
  const session = await getServerSession(authOptions);
  const user = (session?.user as any) || {};

  const attendances = user.id
    ? await prisma.attendance.findMany({
        where: { userId: user.id },
        include: {
          batch: { select: { name: true } },
          markedBy: { select: { name: true } },
        },
        orderBy: { date: 'desc' },
      })
    : [];

  const totalClasses = attendances.length;
  const presentCount = attendances.filter(
    (a) => a.status === 'PRESENT' || a.status === 'LATE'
  ).length;
  const absentCount = attendances.filter((a) => a.status === 'ABSENT').length;
  const rate = totalClasses > 0 ? Math.round((presentCount / totalClasses) * 100) : 0;

  return (
    <div className="space-y-8 animate-in">
      <div>
        <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-navy">My Attendance</h1>
        <p className="text-muted-foreground text-sm sm:text-base mt-1">
          View your class attendance records marked by your instructors
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <StatCard
          title="Attendance Rate"
          value={totalClasses > 0 ? `${rate}%` : '—'}
          icon={<Activity className="h-5 w-5" />}
          color="bg-primary-light text-primary"
        />
        <StatCard
          title="Total Marked Classes"
          value={totalClasses}
          icon={<Clock className="h-5 w-5" />}
          color="bg-navy text-lime"
        />
        <StatCard
          title="Present"
          value={presentCount}
          icon={<CheckCircle2 className="h-5 w-5" />}
          color="bg-success-light text-success"
        />
        <StatCard
          title="Absent"
          value={absentCount}
          icon={<XCircle className="h-5 w-5" />}
          color="bg-destructive-light text-destructive"
        />
      </div>

      <div className="table-shell">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-background/70 text-xs uppercase tracking-wider text-muted-foreground">
              <th className="text-left p-4 font-semibold">Date</th>
              <th className="text-left p-4 font-semibold">Batch</th>
              <th className="text-left p-4 font-semibold">Status</th>
              <th className="text-left p-4 font-semibold">Note</th>
              <th className="text-left p-4 font-semibold">Marked By</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {attendances.map((a) => (
              <tr key={a.id} className="hover:bg-primary-light/25 transition-colors">
                <td className="p-4 font-semibold text-navy tabular-nums">
                  {new Date(a.date).toLocaleDateString()}
                </td>
                <td className="p-4 text-muted-foreground">{a.batch?.name || 'General'}</td>
                <td className="p-4">
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                      a.status === 'PRESENT'
                        ? 'bg-success-light text-success border-success/20'
                        : a.status === 'ABSENT'
                        ? 'bg-destructive-light text-destructive border-destructive/20'
                        : a.status === 'LATE'
                        ? 'bg-primary-light text-primary border-primary/20'
                        : 'bg-muted text-muted-foreground border-border'
                    }`}
                  >
                    {a.status}
                  </span>
                </td>
                <td className="p-4 text-xs text-muted-foreground">{a.note || '—'}</td>
                <td className="p-4 text-xs text-muted-foreground">{a.markedBy?.name || 'Instructor'}</td>
              </tr>
            ))}
            {attendances.length === 0 && (
              <tr>
                <td colSpan={5} className="text-center py-10 text-muted-foreground">
                  No attendance records have been marked yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function StatCard({
  title,
  value,
  icon,
  color,
}: {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  color: string;
}) {
  return (
    <Card className="p-5 hover:-translate-y-0.5">
      <div className={`w-11 h-11 rounded-xl ${color} flex items-center justify-center mb-3.5`}>
        {icon}
      </div>
      <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{title}</h3>
      <div className="text-2xl font-heading font-extrabold text-navy mt-1 tabular-nums">{value}</div>
    </Card>
  );
}
