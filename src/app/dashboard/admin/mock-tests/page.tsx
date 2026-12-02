import { prisma } from '@/lib/db';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';

export default async function AdminMockTestsPage() {
  const tests = await prisma.mockTest.findMany({
    include: { batch: true, chapter: true, _count: { select: { attempts: true } } },
    orderBy: { createdAt: 'desc' },
  });

  return (
    <div className="space-y-8 animate-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-navy">Mock Test Management</h1>
          <p className="text-muted-foreground text-sm sm:text-base mt-1">
            Create and manage NEET-style mock tests
          </p>
        </div>
        <Button>
          <Plus className="h-4 w-4" />
          Create Test
        </Button>
      </div>

      <div className="table-shell">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-background/70 text-xs uppercase tracking-wider text-muted-foreground">
              <th className="text-left p-4 font-semibold">Title</th>
              <th className="text-left p-4 font-semibold">Category</th>
              <th className="text-left p-4 font-semibold">Batch / Chapter</th>
              <th className="text-left p-4 font-semibold">Duration</th>
              <th className="text-left p-4 font-semibold">Questions</th>
              <th className="text-left p-4 font-semibold">Attempts</th>
              <th className="text-left p-4 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {tests.map((t) => (
              <tr key={t.id} className="hover:bg-primary-light/30 transition-colors">
                <td className="p-4 font-semibold text-navy">{t.title}</td>
                <td className="p-4">
                  <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-primary-light text-primary uppercase">
                    {t.category}
                  </span>
                </td>
                <td className="p-4 text-muted-foreground">
                  {t.batch?.name || t.chapter?.name || '—'}
                </td>
                <td className="p-4 text-muted-foreground tabular-nums">{t.duration} min</td>
                <td className="p-4 font-semibold text-navy tabular-nums">{t.totalQuestions}</td>
                <td className="p-4 font-semibold text-navy tabular-nums">{t._count.attempts}</td>
                <td className="p-4">
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                      t.isPublished
                        ? 'bg-success-light text-success border-success/20'
                        : 'bg-muted text-muted-foreground border-border'
                    }`}
                  >
                    {t.isPublished ? 'Published' : 'Draft'}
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
