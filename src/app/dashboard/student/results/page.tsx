import { prisma } from '@/lib/db';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BarChart3, ClipboardList, Clock, Award } from 'lucide-react';

export default async function StudentResultsPage() {
  const session = await getServerSession(authOptions);
  const user = (session?.user as any) || {};

  const attempts = await prisma.testAttempt.findMany({
    where: { userId: user.id },
    include: { test: true },
    orderBy: { submittedAt: 'desc' },
  });

  const averageScore =
    attempts.length > 0
      ? Math.round(
          attempts.reduce((a, t) => a + Number(t.percentage || 0), 0) / attempts.length
        )
      : 0;

  const totalTests = attempts.length;
  const passedTests = attempts.filter((a) => Number(a.percentage || 0) >= 60).length;

  return (
    <div className="space-y-8 animate-in">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-navy">Results &amp; Performance</h1>
          <p className="text-muted-foreground text-sm sm:text-base mt-1">
            Track your mock test performance and progress
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <StatCard
          title="Average Score"
          value={averageScore + '%'}
          icon={<BarChart3 className="h-5 w-5" />}
          color="bg-primary-light text-primary"
        />
        <StatCard
          title="Tests Taken"
          value={totalTests}
          icon={<ClipboardList className="h-5 w-5" />}
          color="bg-navy text-lime"
        />
        <StatCard
          title="Tests Passed"
          value={passedTests}
          icon={<Award className="h-5 w-5" />}
          color="bg-success-light text-success"
        />
        <StatCard
          title="Pass Rate"
          value={totalTests > 0 ? Math.round((passedTests / totalTests) * 100) + '%' : '0%'}
          icon={<Clock className="h-5 w-5" />}
          color="bg-cyan-light text-navy"
        />
      </div>

      <Card className="overflow-hidden">
        <CardHeader className="border-b border-border/60 pb-4">
          <CardTitle className="text-lg text-navy">Test Attempts</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-background/70 text-xs uppercase tracking-wider text-muted-foreground">
                  <th className="text-left p-4 font-semibold">Test</th>
                  <th className="text-left p-4 font-semibold">Score</th>
                  <th className="text-left p-4 font-semibold">Percentage</th>
                  <th className="text-left p-4 font-semibold">Submitted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {attempts.map((a) => (
                  <tr key={a.id} className="hover:bg-primary-light/30 transition-colors">
                    <td className="p-4 font-semibold text-navy">{a.test.title}</td>
                    <td className="p-4 font-semibold text-navy tabular-nums">
                      {a.score} / {a.totalMarks}
                    </td>
                    <td className="p-4">
                      <span
                        className={`text-xs font-bold px-2.5 py-1 rounded-full border tabular-nums ${
                          Number(a.percentage || 0) >= 60
                            ? 'bg-success-light text-success border-success/20'
                            : 'bg-destructive-light text-destructive border-destructive/20'
                        }`}
                      >
                        {a.percentage ? Number(a.percentage).toFixed(1) + '%' : '—'}
                      </span>
                    </td>
                    <td className="p-4 text-muted-foreground">
                      {a.submittedAt ? new Date(a.submittedAt).toLocaleDateString() : '—'}
                    </td>
                  </tr>
                ))}
                {attempts.length === 0 && (
                  <tr>
                    <td colSpan={4} className="text-center py-10 text-muted-foreground">
                      No test attempts found. Take a mock test to see your results here.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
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
  color,
}: {
  title: string;
  value: string | number;
  icon?: React.ReactNode;
  color?: string;
}) {
  return (
    <Card className="p-5 hover:-translate-y-0.5">
      {icon && (
        <div className={`w-11 h-11 rounded-xl ${color || 'bg-primary-light text-primary'} flex items-center justify-center mb-3.5`}>
          {icon}
        </div>
      )}
      <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{title}</h3>
      <div className="text-2xl font-heading font-extrabold text-navy mt-1 tabular-nums">{value}</div>
    </Card>
  );
}
