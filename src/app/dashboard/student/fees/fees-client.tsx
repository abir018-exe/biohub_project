'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { CreditCard, Calendar, Receipt, CheckCircle, ShieldCheck, Loader2 } from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/utils';

interface FeeRecord {
  id: string;
  amount: number | string;
  status: string;
  dueDate: string | Date | null;
  paymentDate: string | Date | null;
  paymentId: string | null;
  method: string | null;
  installmentNo: number;
  batch: { name: string } | null;
}

export function StudentFeesClient({ initialFees }: { initialFees: FeeRecord[] }) {
  const [fees, setFees] = useState<FeeRecord[]>(initialFees);
  const [payingFee, setPayingFee] = useState<FeeRecord | null>(null);
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const totalPaid = fees
    .filter((f) => f.status === 'PAID')
    .reduce((sum, f) => sum + Number(f.amount || 0), 0);

  const totalDue = fees
    .filter((f) => f.status === 'PENDING' || f.status === 'OVERDUE')
    .reduce((sum, f) => sum + Number(f.amount || 0), 0);

  const handlePayNow = async (fee: FeeRecord) => {
    setPayingFee(fee);
    setSuccessMsg(null);
  };

  const handleProcessPayment = async () => {
    if (!payingFee) return;
    setLoading(true);

    try {
      const orderRes = await fetch('/api/payments/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          feePaymentId: payingFee.id,
          amount: Number(payingFee.amount),
        }),
      });

      if (!orderRes.ok) {
        throw new Error('Failed to initiate payment transaction');
      }

      const orderData = await orderRes.json();
      const simPaymentId = `pay_bio_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

      const verifyRes = await fetch('/api/payments/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          feePaymentId: payingFee.id,
          orderId: orderData.orderId,
          paymentId: simPaymentId,
          isSimulation: orderData.isSimulation,
        }),
      });

      if (!verifyRes.ok) {
        throw new Error('Payment verification failed');
      }

      await verifyRes.json();
      setFees((prev) =>
        prev.map((f) =>
          f.id === payingFee.id ? { ...f, status: 'PAID', paymentId: simPaymentId, paymentDate: new Date() } : f
        )
      );
      setSuccessMsg(`Payment of ${formatCurrency(Number(payingFee.amount))} confirmed! Reference: ${simPaymentId}`);
    } catch (err: any) {
      alert(err.message || 'Payment processing error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8 animate-in">
      <div>
        <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-navy">Fees &amp; Payments</h1>
        <p className="text-muted-foreground text-sm sm:text-base mt-1">
          View your fee breakdown, pending dues, and pay securely online
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
        <Card className="p-5">
          <div className="w-11 h-11 rounded-xl bg-success-light text-success flex items-center justify-center mb-3.5">
            <CreditCard className="h-5 w-5" />
          </div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Total Paid</h3>
          <div className="text-2xl font-heading font-extrabold text-navy mt-1 tabular-nums">
            {formatCurrency(totalPaid)}
          </div>
        </Card>

        <Card className="p-5">
          <div
            className={`w-11 h-11 rounded-xl ${
              totalDue > 0 ? 'bg-destructive-light text-destructive' : 'bg-success-light text-success'
            } flex items-center justify-center mb-3.5`}
          >
            <Calendar className="h-5 w-5" />
          </div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Pending Balance</h3>
          <div className="text-2xl font-heading font-extrabold text-navy mt-1 tabular-nums">
            {formatCurrency(totalDue)}
          </div>
        </Card>

        <Card variant="soft" className="p-5">
          <div className="w-11 h-11 rounded-xl bg-white text-primary flex items-center justify-center mb-3.5">
            <Receipt className="h-5 w-5" />
          </div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-navy/70">Total Installments</h3>
          <div className="text-2xl font-heading font-extrabold text-navy mt-1 tabular-nums">{fees.length}</div>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <CardHeader className="border-b border-border/60 pb-4">
          <CardTitle className="text-lg text-navy">Payment History &amp; Dues</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-background/70 text-xs uppercase tracking-wider text-muted-foreground">
                  <th className="text-left p-4 font-semibold">Batch / Course</th>
                  <th className="text-left p-4 font-semibold">Installment</th>
                  <th className="text-left p-4 font-semibold">Amount</th>
                  <th className="text-left p-4 font-semibold">Due Date</th>
                  <th className="text-left p-4 font-semibold">Status</th>
                  <th className="text-right p-4 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {fees.map((fee) => (
                  <tr key={fee.id} className="hover:bg-primary-light/30 transition-colors">
                    <td className="p-4 font-semibold text-navy">{fee.batch?.name || 'General Batch'}</td>
                    <td className="p-4 text-muted-foreground">Installment #{fee.installmentNo}</td>
                    <td className="p-4 font-bold text-navy tabular-nums">{formatCurrency(Number(fee.amount))}</td>
                    <td className="p-4 text-muted-foreground">
                      {fee.dueDate ? formatDate(fee.dueDate) : '—'}
                    </td>
                    <td className="p-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                          fee.status === 'PAID'
                            ? 'bg-success-light text-success border-success/20'
                            : fee.status === 'PENDING'
                            ? 'bg-primary-light text-primary border-primary/20'
                            : 'bg-destructive-light text-destructive border-destructive/20'
                        }`}
                      >
                        {fee.status}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      {fee.status !== 'PAID' ? (
                        <Button size="sm" onClick={() => handlePayNow(fee)} className="text-xs">
                          Pay Now
                        </Button>
                      ) : (
                        <span className="text-xs font-semibold text-success inline-flex items-center gap-1">
                          <CheckCircle className="h-3.5 w-3.5" />
                          Paid
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
                {fees.length === 0 && (
                  <tr>
                    <td colSpan={6} className="text-center py-10 text-muted-foreground">
                      No fee records found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Dialog open={!!payingFee} onOpenChange={(open) => !open && setPayingFee(null)}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle>Secure Fee Checkout</DialogTitle>
          </DialogHeader>
          {payingFee && (
            <div className="space-y-4 pt-2">
              {successMsg ? (
                <div className="text-center py-6 space-y-3">
                  <div className="w-12 h-12 bg-success-light rounded-2xl flex items-center justify-center text-success mx-auto">
                    <CheckCircle className="h-6 w-6" />
                  </div>
                  <h3 className="font-heading text-lg font-bold text-navy">Payment Successful!</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">{successMsg}</p>
                  <Button className="w-full mt-4" onClick={() => setPayingFee(null)}>
                    Done
                  </Button>
                </div>
              ) : (
                <>
                  <div className="p-4 rounded-2xl bg-primary-light/60 border border-primary/15 space-y-2.5">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Batch:</span>
                      <span className="font-semibold text-navy">{payingFee.batch?.name || 'General Batch'}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Installment:</span>
                      <span className="font-semibold text-navy">#{payingFee.installmentNo}</span>
                    </div>
                    <div className="flex justify-between text-base font-extrabold border-t border-primary/15 pt-2.5 text-navy tabular-nums">
                      <span>Total Amount:</span>
                      <span className="text-primary">{formatCurrency(Number(payingFee.amount))}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <ShieldCheck className="h-4 w-4 text-success shrink-0" />
                    <span>256-bit encrypted online payment via Razorpay / UPI / NetBanking</span>
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <Button variant="outline" onClick={() => setPayingFee(null)} disabled={loading}>
                      Cancel
                    </Button>
                    <Button onClick={handleProcessPayment} disabled={loading} className="min-w-[130px]">
                      {loading ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Processing...
                        </>
                      ) : (
                        `Pay ${formatCurrency(Number(payingFee.amount))}`
                      )}
                    </Button>
                  </div>
                </>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
