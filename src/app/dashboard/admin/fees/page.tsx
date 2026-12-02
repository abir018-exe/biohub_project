import { prisma } from '@/lib/db';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Plus, CreditCard } from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/utils';

export default async function AdminFeesPage() {
  const payments = await prisma.feePayment.findMany({
    include: { user: true, batch: true },
    orderBy: { createdAt: 'desc' },
  });

  return (
    <div className="space-y-8 animate-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-navy">Fee Management</h1>
          <p className="text-muted-foreground text-sm sm:text-base mt-1">
            Track student fee payments and dues
          </p>
        </div>
        <Button>
          <Plus className="h-4 w-4" />
          Add Payment
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <StatCard
          title="Total Collected"
          value={formatCurrency(payments.reduce((a, p) => a + Number(p.amount || 0), 0))}
          icon={<CreditCard className="h-5 w-5" />}
        />
        <StatCard title="Paid" value={payments.filter((p) => p.status === 'PAID').length} />
        <StatCard title="Pending" value={payments.filter((p) => p.status === 'PENDING').length} />
        <StatCard title="Overdue" value={payments.filter((p) => p.status === 'OVERDUE').length} />
      </div>

      <div className="table-shell">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-background/70 text-xs uppercase tracking-wider text-muted-foreground">
              <th className="text-left p-4 font-semibold">Student</th>
              <th className="text-left p-4 font-semibold">Batch</th>
              <th className="text-left p-4 font-semibold">Amount</th>
              <th className="text-left p-4 font-semibold">Due Date</th>
              <th className="text-left p-4 font-semibold">Status</th>
              <th className="text-left p-4 font-semibold">Method</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {payments.map((p) => (
              <tr key={p.id} className="hover:bg-primary-light/30 transition-colors">
                <td className="p-4 font-semibold text-navy">{p.user.name}</td>
                <td className="p-4 text-muted-foreground">{p.batch?.name || '—'}</td>
                <td className="p-4 font-bold text-navy tabular-nums">{formatCurrency(Number(p.amount))}</td>
                <td className="p-4 text-muted-foreground tabular-nums">{formatDate(p.dueDate || new Date())}</td>
                <td className="p-4">
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                      p.status === 'PAID'
                        ? 'bg-success-light text-success border-success/20'
                        : p.status === 'PENDING'
                        ? 'bg-primary-light text-primary border-primary/20'
                        : p.status === 'OVERDUE'
                        ? 'bg-destructive-light text-destructive border-destructive/20'
                        : 'bg-muted text-muted-foreground border-border'
                    }`}
                  >
                    {p.status}
                  </span>
                </td>
                <td className="p-4 text-muted-foreground text-xs font-medium">{p.method || '—'}</td>
              </tr>
            ))}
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
