import { prisma } from '@/lib/db';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Search, BarChart3 } from 'lucide-react';
import { formatDate } from '@/lib/utils';

export default async function AdminResultsPage() {
  const attempts = await prisma.testAttempt.findMany({
    include: { user: true, test: true },
    orderBy: { submittedAt: 'desc' },
    take: 50,
  });

  return (
    <div className="space-y-8 animate-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-navy">Result Management</h1>
          <p className="text-muted-foreground text-sm sm:text-base mt-1">
            View and analyze student test results
          </p>
        </div>
        <Button>
          <Search className="h-4 w-4" />
          Export Results
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <StatCard
          title="Total Attempts"
          value={attempts.length}
          icon={<BarChart3 className="h-5 w-5" />}
        />
        <StatCard
          title="Average Score"
          value={
            attempts.length > 0
              ? Math.round(
                  attempts.reduce((a, t) => a + Number(t.percentage || 0), 0) / attempts.length
                ) + '%'
              : '—'
          }
        />
        <StatCard
          title="Passed"
          value={attempts.filter((a) => Number(a.percentage || 0) >= 60).length}
        />
        <StatCard
          title="Pending"
          value={attempts.filter((a) => !a.submittedAt).length}
        />
      </div>

      <div className="table-shell">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-background/70 text-xs uppercase tracking-wider text-muted-foreground">
              <th className="text-left p-4 font-semibold">Student</th>
              <th className="text-left p-4 font-semibold">Test</th>
              <th className="text-left p-4 font-semibold">Score</th>
              <th className="text-left p-4 font-semibold">Percentage</th>
              <th className="text-left p-4 font-semibold">Submitted</th>
              <th className="text-right p-4 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {attempts.map((a) => (
              <tr key={a.id} className="hover:bg-primary-light/30 transition-colors">
                <td className="p-4 font-semibold text-navy">{a.user.name}</td>
                <td className="p-4 text-muted-foreground">{a.test.title}</td>
                <td className="p-4 font-semibold text-navy tabular-nums">
                  {a.score} / {a.totalMarks}
                </td>
                <td className="p-4 font-semibold tabular-nums">
                  {a.percentage ? Number(a.percentage).toFixed(1) + '%' : '—'}
                </td>
                <td className="p-4 text-muted-foreground tabular-nums">
                  {a.submittedAt ? formatDate(a.submittedAt) : '—'}
                </td>
                <td className="p-4 text-right">
                  <Button size="sm" variant="outline" className="w-9 h-9 p-0">
                    <BarChart3 className="h-4 w-4" />
                  </Button>
                </td>
              </tr>
            ))}
            {attempts.length === 0 && (
              <tr>
                <td colSpan={6} className="text-center py-10 text-muted-foreground">
                  No test attempts found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon }: { title: string; value: string | number; icon?: React.ReactNode }) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{title}</h3>
          <div className="text-2xl font-heading font-extrabold text-navy mt-1 tabular-nums">{value}</div>
        </div>
        {icon && (
          <div className="w-11 h-11 rounded-xl bg-primary-light flex items-center justify-center text-primary shrink-0">
            {icon}
          </div>
        )}
      </div>
    </Card>
  );
}
