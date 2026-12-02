import { prisma } from '@/lib/db';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';

export default async function AdminLiveClassesPage() {
  const classes = await prisma.liveClass.findMany({
    include: { batch: true },
    orderBy: { scheduledAt: 'desc' },
  });

  return (
    <div className="space-y-8 animate-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-navy">Live Class Management</h1>
          <p className="text-muted-foreground text-sm sm:text-base mt-1">
            Schedule and manage online and offline classes
          </p>
        </div>
        <Button>
          <Plus className="h-4 w-4" />
          Schedule Class
        </Button>
      </div>

      <div className="table-shell">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-background/70 text-xs uppercase tracking-wider text-muted-foreground">
              <th className="text-left p-4 font-semibold">Title</th>
              <th className="text-left p-4 font-semibold">Batch</th>
              <th className="text-left p-4 font-semibold">Scheduled At</th>
              <th className="text-left p-4 font-semibold">Type</th>
              <th className="text-left p-4 font-semibold">Meeting Link</th>
              <th className="text-left p-4 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {classes.map((c) => (
              <tr key={c.id} className="hover:bg-primary-light/30 transition-colors">
                <td className="p-4 font-semibold text-navy">{c.title}</td>
                <td className="p-4 text-muted-foreground">{c.batch?.name || '—'}</td>
                <td className="p-4 text-muted-foreground tabular-nums">
                  {new Date(c.scheduledAt).toLocaleDateString()}
                </td>
                <td className="p-4">
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                      c.isOnline !== false
                        ? 'bg-primary-light text-primary border-primary/20'
                        : 'bg-accent-light text-navy border-accent'
                    }`}
                  >
                    {c.isOnline !== false ? 'Online' : 'Offline'}
                  </span>
                </td>
                <td className="p-4">
                  {c.meetingLink ? (
                    <a
                      href={c.meetingLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-semibold text-primary hover:underline"
                    >
                      Join
                    </a>
                  ) : (
                    <span className="text-sm text-muted-foreground">—</span>
                  )}
                </td>
                <td className="p-4">
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                      c.isPublished
                        ? 'bg-success-light text-success border-success/20'
                        : 'bg-muted text-muted-foreground border-border'
                    }`}
                  >
                    {c.isPublished ? 'Published' : 'Draft'}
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
