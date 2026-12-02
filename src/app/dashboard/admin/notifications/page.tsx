import { prisma } from '@/lib/db';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Plus, Bell } from 'lucide-react';
import { formatDate } from '@/lib/utils';

export default async function AdminNotificationsPage() {
  const notifications = await prisma.notification.findMany({
    include: { user: true, batch: true },
    orderBy: { createdAt: 'desc' },
  });

  return (
    <div className="space-y-8 animate-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-navy">
            Notification Management
          </h1>
          <p className="text-muted-foreground text-sm sm:text-base mt-1">
            Send notifications to students
          </p>
        </div>
        <Button>
          <Plus className="h-4 w-4" />
          Send Notification
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
        <StatCard title="Total" value={notifications.length} icon={<Bell className="h-5 w-5" />} />
        <StatCard title="Unread" value={notifications.filter((n) => !n.isRead).length} />
        <StatCard title="Read" value={notifications.filter((n) => n.isRead).length} />
      </div>

      <div className="table-shell">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-background/70 text-xs uppercase tracking-wider text-muted-foreground">
              <th className="text-left p-4 font-semibold">Title</th>
              <th className="text-left p-4 font-semibold">Recipient</th>
              <th className="text-left p-4 font-semibold">Type</th>
              <th className="text-left p-4 font-semibold">Read</th>
              <th className="text-left p-4 font-semibold">Created</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {notifications.map((n) => (
              <tr key={n.id} className="hover:bg-primary-light/30 transition-colors">
                <td className="p-4 font-semibold text-navy">{n.title}</td>
                <td className="p-4 text-muted-foreground">
                  {n.user?.name || n.batch?.name || 'All Students'}
                </td>
                <td className="p-4">
                  <span className="text-xs font-bold text-muted-foreground uppercase">{n.type}</span>
                </td>
                <td className="p-4">
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                      n.isRead
                        ? 'bg-success-light text-success border-success/20'
                        : 'bg-primary-light text-primary border-primary/20'
                    }`}
                  >
                    {n.isRead ? 'Read' : 'Unread'}
                  </span>
                </td>
                <td className="p-4 text-muted-foreground tabular-nums">{formatDate(n.createdAt)}</td>
              </tr>
            ))}
            {notifications.length === 0 && (
              <tr>
                <td colSpan={5} className="text-center py-10 text-muted-foreground">
                  No notifications found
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
