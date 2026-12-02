import { prisma } from '@/lib/db';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';

export default async function AdminAttendancePage() {
  const attendances = await prisma.attendance.findMany({
    include: { user: true, batch: true, markedBy: true },
    orderBy: { date: 'desc' },
    take: 50,
  });

  return (
    <div className="space-y-8 animate-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-navy">Attendance Management</h1>
          <p className="text-muted-foreground text-sm sm:text-base mt-1">Track student class attendance</p>
        </div>
        <Button>
          <Plus className="h-4 w-4" />
          Mark Attendance
        </Button>
      </div>

      <div className="table-shell">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-background/70 text-xs uppercase tracking-wider text-muted-foreground">
              <th className="text-left p-4 font-semibold">Student</th>
              <th className="text-left p-4 font-semibold">Batch</th>
              <th className="text-left p-4 font-semibold">Date</th>
              <th className="text-left p-4 font-semibold">Status</th>
              <th className="text-left p-4 font-semibold">Marked By</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {attendances.map((a) => (
              <tr key={a.id} className="hover:bg-primary-light/30 transition-colors">
                <td className="p-4 font-semibold text-navy">{a.user.name}</td>
                <td className="p-4 text-muted-foreground">{a.batch?.name || '—'}</td>
                <td className="p-4 text-muted-foreground tabular-nums">
                  {new Date(a.date).toLocaleDateString()}
                </td>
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
                <td className="p-4 text-muted-foreground">{a.markedBy?.name || '—'}</td>
              </tr>
            ))}
            {attendances.length === 0 && (
              <tr>
                <td colSpan={5} className="text-center py-10 text-muted-foreground">
                  No attendance records found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
