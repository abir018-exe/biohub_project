'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Plus, CreditCard, CheckCircle2, XCircle, Clock, Loader2 } from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/utils';

interface AdminFeeRow {
  id: string;
  amount: number;
  status: string;
  dueDate: string | null;
  paymentDate: string | null;
  paymentId: string | null;
  method: string | null;
  installmentNo: number;
  note: string | null;
  user: { id: string; name: string; email: string };
  batch: { id: string; name: string; code: string } | null;
}

interface StudentOption {
  id: string;
  name: string;
  email: string;
  currentBatch: {
    id: string;
    name: string;
    code: string;
    fee: number;
    installments: number;
  } | null;
}

function isOfflinePending(p: AdminFeeRow) {
  return p.status !== 'PAID' && Boolean(p.method && p.method.includes('(Pending Verification)'));
}

export function AdminFeesClient({
  initialPayments,
  students,
}: {
  initialPayments: AdminFeeRow[];
  students: StudentOption[];
}) {
  const router = useRouter();
  const [payments, setPayments] = useState<AdminFeeRow[]>(initialPayments);
  const [filter, setFilter] = useState<'ALL' | 'OFFLINE_PENDING' | 'PAID' | 'DUE'>('ALL');
  const [busyId, setBusyId] = useState<string | null>(null);

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const firstStudent = students[0];
  const [selectedStudentId, setSelectedStudentId] = useState(firstStudent?.id || '');
  const [amount, setAmount] = useState(
    firstStudent?.currentBatch
      ? String(Math.round(firstStudent.currentBatch.fee / firstStudent.currentBatch.installments))
      : ''
  );
  const [installmentNo, setInstallmentNo] = useState('1');
  const [status, setStatus] = useState<'PENDING' | 'PAID'>('PAID');
  const [method, setMethod] = useState('Offline - Cash (Verified)');
  const [paymentId, setPaymentId] = useState('');
  const [dueDate, setDueDate] = useState(new Date().toISOString().slice(0, 10));

  const selectedStudent = students.find((s) => s.id === selectedStudentId);

  const handleStudentChange = (newId: string) => {
    setSelectedStudentId(newId);
    const st = students.find((s) => s.id === newId);
    if (st?.currentBatch) {
      setAmount(String(Math.round(st.currentBatch.fee / st.currentBatch.installments)));
    } else {
      setAmount('');
    }
  };

  const totalCollected = payments
    .filter((p) => p.status === 'PAID')
    .reduce((a, p) => a + Number(p.amount || 0), 0);
  const paidCount = payments.filter((p) => p.status === 'PAID').length;
  const offlinePendingCount = payments.filter(isOfflinePending).length;
  const pendingDueCount = payments.filter((p) => p.status === 'PENDING' || p.status === 'OVERDUE').length;

  const filteredPayments = payments.filter((p) => {
    if (filter === 'OFFLINE_PENDING') return isOfflinePending(p);
    if (filter === 'PAID') return p.status === 'PAID';
    if (filter === 'DUE') return p.status === 'PENDING' || p.status === 'OVERDUE';
    return true;
  });

  const handleOfflineAction = async (feeId: string, action: 'verify_offline' | 'reject_offline') => {
    setBusyId(feeId);
    try {
      const res = await fetch('/api/admin/fees', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ feeId, action }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.message || 'Failed to update fee record');
        return;
      }

      setPayments((prev) =>
        prev.map((p) =>
          p.id === feeId
            ? {
                ...p,
                status: data.fee.status,
                method: data.fee.method,
                paymentId: data.fee.paymentId,
                paymentDate: data.fee.paymentDate,
                note: data.fee.note,
              }
            : p
        )
      );
      router.refresh();
    } catch {
      alert('Network error while updating fee');
    } finally {
      setBusyId(null);
    }
  };

  const handleAddFee = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);

    try {
      const res = await fetch('/api/admin/fees', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: selectedStudentId,
          batchId: selectedStudent?.currentBatch?.id || null,
          amount: Number(amount),
          installmentNo: Number(installmentNo) || 1,
          status,
          method: status === 'PAID' ? method : null,
          paymentId: paymentId.trim() || null,
          dueDate,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.message || 'Failed to create fee record');
        return;
      }

      const created: AdminFeeRow = {
        id: data.fee.id,
        amount: Number(data.fee.amount),
        status: data.fee.status,
        dueDate: data.fee.dueDate,
        paymentDate: data.fee.paymentDate,
        paymentId: data.fee.paymentId,
        method: data.fee.method,
        installmentNo: data.fee.installmentNo,
        note: data.fee.note,
        user: {
          id: data.fee.user.id,
          name: data.fee.user.name || 'Unnamed Student',
          email: data.fee.user.email || '',
        },
        batch: data.fee.batch
          ? { id: data.fee.batch.id, name: data.fee.batch.name, code: data.fee.batch.code }
          : null,
      };
      setPayments((prev) => [created, ...prev]);
      setIsAddOpen(false);
      setPaymentId('');
      router.refresh();
    } catch {
      setFormError('Network error while adding payment');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8 animate-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-navy">Fee Management</h1>
          <p className="text-muted-foreground text-sm sm:text-base mt-1">
            Monitor Razorpay online payments, verify offline payments, and manage batch dues
          </p>
        </div>
        <Button onClick={() => setIsAddOpen(true)}>
          <Plus className="h-4 w-4" />
          Add Payment
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <StatCard
          title="Total Collected"
          value={formatCurrency(totalCollected)}
          icon={<CreditCard className="h-5 w-5" />}
        />
        <StatCard title="Paid Records" value={paidCount} />
        <StatCard title="Offline To Verify" value={offlinePendingCount} />
        <StatCard title="Total Pending / Overdue" value={pendingDueCount} />
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          [
            { key: 'ALL', label: `All (${payments.length})` },
            { key: 'OFFLINE_PENDING', label: `Offline Verification (${offlinePendingCount})` },
            { key: 'DUE', label: `Unpaid / Due (${pendingDueCount})` },
            { key: 'PAID', label: `Paid (${paidCount})` },
          ] as const
        ).map((tab) => (
          <Button
            key={tab.key}
            size="sm"
            variant={filter === tab.key ? 'default' : 'outline'}
            onClick={() => setFilter(tab.key)}
            className="text-xs"
          >
            {tab.label}
          </Button>
        ))}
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
              <th className="text-left p-4 font-semibold">Method &amp; Ref</th>
              <th className="text-right p-4 font-semibold">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {filteredPayments.map((p) => {
              const pendingOffline = isOfflinePending(p);
              return (
                <tr key={p.id} className="hover:bg-primary-light/30 transition-colors">
                  <td className="p-4">
                    <div className="font-semibold text-navy">{p.user.name}</div>
                    <div className="text-xs text-muted-foreground">{p.user.email}</div>
                  </td>
                  <td className="p-4 text-muted-foreground">
                    <div>{p.batch?.name || '—'}</div>
                    <div className="text-xs">Installment #{p.installmentNo}</div>
                  </td>
                  <td className="p-4 font-bold text-navy tabular-nums">{formatCurrency(p.amount)}</td>
                  <td className="p-4 text-muted-foreground tabular-nums">
                    {p.dueDate ? formatDate(p.dueDate) : '—'}
                  </td>
                  <td className="p-4">
                    {pendingOffline ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border bg-cyan-light text-navy border-cyan/30">
                        <Clock className="h-3 w-3" />
                        Verify Offline
                      </span>
                    ) : (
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
                    )}
                  </td>
                  <td className="p-4 text-xs">
                    <div className="font-medium text-navy">{p.method || '—'}</div>
                    {p.paymentId && <div className="font-mono text-[11px] text-muted-foreground">{p.paymentId}</div>}
                  </td>
                  <td className="p-4 text-right">
                    {pendingOffline ? (
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          size="sm"
                          disabled={busyId === p.id}
                          onClick={() => handleOfflineAction(p.id, 'verify_offline')}
                          className="text-xs"
                        >
                          {busyId === p.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          )}
                          Verify Paid
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busyId === p.id}
                          onClick={() => handleOfflineAction(p.id, 'reject_offline')}
                          className="text-xs text-destructive hover:text-destructive"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Reject
                        </Button>
                      </div>
                    ) : p.status !== 'PAID' ? (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busyId === p.id}
                        onClick={() => handleOfflineAction(p.id, 'verify_offline')}
                        className="text-xs"
                      >
                        Mark Paid Offline
                      </Button>
                    ) : (
                      <span className="text-xs text-success font-semibold">Completed</span>
                    )}
                  </td>
                </tr>
              );
            })}
            {filteredPayments.length === 0 && (
              <tr>
                <td colSpan={7} className="text-center py-10 text-muted-foreground">
                  No fee records match the selected filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Add Fee / Record Offline Payment Dialog */}
      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent className="sm:max-w-[460px]">
          <DialogHeader>
            <DialogTitle>Record / Add Student Fee</DialogTitle>
            <DialogDescription>
              Amount defaults to the student&apos;s current batch fee structure.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddFee} className="space-y-4 pt-2">
            {formError && (
              <div className="p-3 text-xs bg-destructive-light text-destructive rounded-xl border border-destructive/20 font-medium">
                {formError}
              </div>
            )}

            <div className="space-y-1.5">
              <Label>Student *</Label>
              <select
                className="input"
                value={selectedStudentId}
                onChange={(e) => handleStudentChange(e.target.value)}
                required
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.email})
                  </option>
                ))}
              </select>
              {selectedStudent?.currentBatch && (
                <p className="text-xs text-muted-foreground">
                  Current Batch: <strong>{selectedStudent.currentBatch.name}</strong> — Batch Fee:{' '}
                  <strong>{formatCurrency(selectedStudent.currentBatch.fee)}</strong> (
                  {selectedStudent.currentBatch.installments} installment(s))
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="fee-amount">Amount (₹) *</Label>
                <Input
                  id="fee-amount"
                  type="number"
                  min={1}
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="fee-inst">Installment #</Label>
                <Input
                  id="fee-inst"
                  type="number"
                  min={1}
                  value={installmentNo}
                  onChange={(e) => setInstallmentNo(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Status</Label>
                <select
                  className="input"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as 'PENDING' | 'PAID')}
                >
                  <option value="PAID">Paid (Offline)</option>
                  <option value="PENDING">Pending Due</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="fee-due">Due Date</Label>
                <Input
                  id="fee-due"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>
            </div>

            {status === 'PAID' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Offline Method</Label>
                  <select className="input" value={method} onChange={(e) => setMethod(e.target.value)}>
                    <option value="Offline - Cash (Verified)">Cash at Desk</option>
                    <option value="Offline - Bank Transfer (Verified)">Bank Transfer</option>
                    <option value="Offline - Cheque (Verified)">Cheque / DD</option>
                    <option value="Offline - Center UPI (Verified)">Center UPI</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="fee-ref">Receipt / Ref ID</Label>
                  <Input
                    id="fee-ref"
                    value={paymentId}
                    onChange={(e) => setPaymentId(e.target.value)}
                    placeholder="Optional ref #"
                  />
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting || !selectedStudentId}>
                {submitting ? 'Saving...' : 'Save Fee Record'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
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
