import { prisma } from '@/lib/db';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';

export default async function AdminBatchesPage() {
  const batches = await prisma.batch.findMany({
    include: { _count: { select: { enrollments: true } }, course: true },
    orderBy: { createdAt: 'desc' },
  });

  return (
    <div className="space-y-8 animate-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-navy">Batch Management</h1>
          <p className="text-muted-foreground text-sm sm:text-base mt-1">Create and manage class batches</p>
        </div>
        <Button>
          <Plus className="h-4 w-4" />
          Add Batch
        </Button>
      </div>

      <div className="table-shell">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-background/70 text-xs uppercase tracking-wider text-muted-foreground">
              <th className="text-left p-4 font-semibold">Batch Name</th>
              <th className="text-left p-4 font-semibold">Course</th>
              <th className="text-left p-4 font-semibold">Category</th>
              <th className="text-left p-4 font-semibold">Mode</th>
              <th className="text-left p-4 font-semibold">Students</th>
              <th className="text-left p-4 font-semibold">Fee</th>
              <th className="text-left p-4 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {batches.map((b) => (
              <tr key={b.id} className="hover:bg-primary-light/30 transition-colors">
                <td className="p-4 font-semibold text-navy">{b.name}</td>
                <td className="p-4 text-muted-foreground">{b.course?.name || '—'}</td>
                <td className="p-4">
                  <span className="text-xs font-bold text-muted-foreground uppercase">{b.category}</span>
                </td>
                <td className="p-4">
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                      b.mode === 'ONLINE'
                        ? 'bg-primary-light text-primary border-primary/20'
                        : 'bg-accent-light text-navy border-accent'
                    }`}
                  >
                    {b.mode}
                  </span>
                </td>
                <td className="p-4 font-semibold text-navy tabular-nums">{b._count.enrollments}</td>
                <td className="p-4 font-semibold text-navy tabular-nums">{b.fee ? `₹${b.fee}` : '—'}</td>
                <td className="p-4">
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                      b.isActive
                        ? 'bg-success-light text-success border-success/20'
                        : 'bg-muted text-muted-foreground border-border'
                    }`}
                  >
                    {b.isActive ? 'Active' : 'Inactive'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
