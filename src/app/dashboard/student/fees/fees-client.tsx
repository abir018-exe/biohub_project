'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import {
  CreditCard,
  Calendar,
  Receipt,
  CheckCircle,
  ShieldCheck,
  Loader2,
  Building2,
  Clock,
  GraduationCap,
  MapPin,
  Wallet,
  Banknote,
  Landmark,
  AlertCircle,
  XCircle,
  Printer,
} from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/utils';
import type { BatchFeePlan } from '@/lib/fees';
import { useStudentProfile } from '@/components/student/profile-completion-provider';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, any>) => {
      open: () => void;
      on: (event: string, handler: (response: any) => void) => void;
    };
  }
}

export interface StudentFeeRecord {
  id: string;
  batchId: string | null;
  amount: number;
  status: string;
  dueDate: string | null;
  paymentDate: string | null;
  paymentId: string | null;
  method: string | null;
  installmentNo: number;
  note: string | null;
  batch: {
    id: string;
    name: string;
    code: string;
    mode: string;
    fee: number | null;
    courseName: string | null;
  } | null;
}

interface StudentInfo {
  name: string;
  email: string;
  phone: string;
}

type OfflineMode = 'CASH' | 'UPI_COUNTER' | 'BANK_TRANSFER' | 'CHEQUE';

const OFFLINE_OPTIONS: {
  value: OfflineMode;
  label: string;
  description: string;
  requiresRef: boolean;
}[] = [
  {
    value: 'CASH',
    label: 'Cash at Center Desk',
    description: 'Pay in cash at the BioHub institute reception desk',
    requiresRef: false,
  },
  {
    value: 'UPI_COUNTER',
    label: 'Offline UPI / QR at Desk',
    description: 'Scan QR at center desk and enter UTR / reference',
    requiresRef: false,
  },
  {
    value: 'BANK_TRANSFER',
    label: 'Bank Transfer (NEFT / IMPS)',
    description: 'Direct transfer to institute bank account with UTR',
    requiresRef: true,
  },
  {
    value: 'CHEQUE',
    label: 'Cheque / Demand Draft',
    description: 'Submit cheque at center with cheque number',
    requiresRef: true,
  },
];

function isPendingOffline(fee: StudentFeeRecord): boolean {
  return fee.status !== 'PAID' && Boolean(fee.method && fee.method.includes('(Pending Verification)'));
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') return resolve(false);
    if (window.Razorpay) return resolve(true);

    const existing = document.querySelector<HTMLScriptElement>('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () => resolve(false));
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function StudentFeesClient({
  initialFees,
  currentBatch,
  studentInfo,
  razorpayConfigured,
}: {
  initialFees: StudentFeeRecord[];
  currentBatch: BatchFeePlan | null;
  studentInfo: StudentInfo;
  razorpayConfigured: boolean;
}) {
  const router = useRouter();
  const { isProfileComplete, openProfileModal } = useStudentProfile();
  const [fees, setFees] = useState<StudentFeeRecord[]>(initialFees);
  const [selectedFees, setSelectedFees] = useState<StudentFeeRecord[]>([]);
  const [paymentTab, setPaymentTab] = useState<'ONLINE' | 'OFFLINE'>('ONLINE');
  const [offlineMode, setOfflineMode] = useState<OfflineMode>('CASH');
  const [referenceNo, setReferenceNo] = useState('');
  const [offlineNote, setOfflineNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successInfo, setSuccessInfo] = useState<{ title: string; message: string } | null>(null);
  const [receiptFee, setReceiptFee] = useState<StudentFeeRecord | null>(null);

  const totalPaid = fees
    .filter((f) => f.status === 'PAID')
    .reduce((sum, f) => sum + Number(f.amount || 0), 0);

  const totalDue = fees
    .filter((f) => f.status !== 'PAID' && f.status !== 'REFUNDED')
    .reduce((sum, f) => sum + Number(f.amount || 0), 0);

  const offlinePendingCount = fees.filter(isPendingOffline).length;

  // Current batch breakdown
  const currentBatchFees = currentBatch
    ? fees.filter((f) => f.batchId === currentBatch.batchId)
    : [];
  const currentBatchPaid = currentBatchFees
    .filter((f) => f.status === 'PAID')
    .reduce((sum, f) => sum + Number(f.amount || 0), 0);
  const currentBatchUnpaid = currentBatchFees.filter(
    (f) => f.status !== 'PAID' && f.status !== 'REFUNDED' && !isPendingOffline(f)
  );
  const currentBatchRemaining = currentBatchFees
    .filter((f) => f.status !== 'PAID' && f.status !== 'REFUNDED')
    .reduce((sum, f) => sum + Number(f.amount || 0), 0);

  const selectedTotal = selectedFees.reduce((sum, f) => sum + Number(f.amount || 0), 0);
  const selectedIds = selectedFees.map((f) => f.id);

  const openCheckout = (targets: StudentFeeRecord[], defaultTab: 'ONLINE' | 'OFFLINE' = 'ONLINE') => {
    if (!isProfileComplete) {
      openProfileModal('Please complete your student profile before buying or paying fees for any batch.');
      return;
    }
    setSelectedFees(targets);
    setPaymentTab(defaultTab);
    setErrorMsg(null);
    setReferenceNo('');
    setOfflineNote('');
  };

  const closeCheckout = () => {
    if (loading) return;
    setSelectedFees([]);
    setErrorMsg(null);
  };

  const handleRazorpayPayment = async () => {
    if (selectedFees.length === 0) return;
    setLoading(true);
    setErrorMsg(null);

    const targetsSnapshot = [...selectedFees];
    const targetIds = targetsSnapshot.map((f) => f.id);

    try {
      const orderRes = await fetch('/api/payments/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ feePaymentIds: targetIds }),
      });

      const orderData = await orderRes.json();
      if (!orderRes.ok) {
        throw new Error(orderData.message || 'Failed to initiate Razorpay payment');
      }

      if (orderData.isSimulation) {
        // Fallback sandbox mode when Razorpay keys are not yet configured in .env
        const simPaymentId = `pay_sim_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        await completeVerification({
          targetIds,
          orderId: orderData.orderId,
          paymentId: simPaymentId,
          isSimulation: true,
          amountRupees: orderData.amount / 100,
        });
        return;
      }

      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded || !window.Razorpay) {
        throw new Error('Could not load Razorpay Checkout SDK. Please check your internet connection.');
      }

      // Close Radix dialog before opening Razorpay modal so focus-trap does not block Razorpay inputs
      setSelectedFees([]);

      const batchLabel = targetsSnapshot[0]?.batch?.name || currentBatch?.batchName || 'BioHub Course Fee';
      const installmentLabel =
        targetsSnapshot.length > 1
          ? `${targetsSnapshot.length} Installments`
          : `Installment #${targetsSnapshot[0]?.installmentNo}`;

      const rzp = new window.Razorpay({
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency || 'INR',
        name: 'BioHub Biology LMS',
        description: `${batchLabel} — ${installmentLabel}`,
        order_id: orderData.orderId,
        prefill: {
          name: studentInfo.name,
          email: studentInfo.email,
          contact: studentInfo.phone,
        },
        notes: {
          batch: batchLabel,
          feePaymentIds: targetIds.join(','),
        },
        theme: {
          color: '#21866A',
        },
        modal: {
          ondismiss: () => {
            setLoading(false);
          },
        },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            await completeVerification({
              targetIds,
              orderId: response.razorpay_order_id,
              paymentId: response.razorpay_payment_id,
              signature: response.razorpay_signature,
              isSimulation: false,
              amountRupees: orderData.amount / 100,
            });
          } catch (verifyErr: any) {
            setErrorMsg(verifyErr.message || 'Payment verification failed');
            setSelectedFees(targetsSnapshot);
          } finally {
            setLoading(false);
          }
        },
      });

      rzp.on('payment.failed', (failure: any) => {
        const desc = failure?.error?.description || 'Razorpay payment failed or was declined.';
        setLoading(false);
        setSelectedFees(targetsSnapshot);
        setErrorMsg(desc);
      });

      rzp.open();
    } catch (err: any) {
      setErrorMsg(err.message || 'Payment processing error');
      setLoading(false);
    }
  };

  const completeVerification = async ({
    targetIds,
    orderId,
    paymentId,
    signature,
    isSimulation,
    amountRupees,
  }: {
    targetIds: string[];
    orderId: string;
    paymentId: string;
    signature?: string;
    isSimulation: boolean;
    amountRupees: number;
  }) => {
    const verifyRes = await fetch('/api/payments/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        feePaymentIds: targetIds,
        orderId,
        paymentId,
        signature,
        isSimulation,
      }),
    });

    const verifyData = await verifyRes.json();
    if (!verifyRes.ok) {
      throw new Error(verifyData.message || 'Payment verification failed');
    }

    const nowIso = new Date().toISOString();
    const methodLabel = isSimulation ? 'Online (Sandbox)' : 'Razorpay (Online)';

    setFees((prev) =>
      prev.map((f) =>
        targetIds.includes(f.id)
          ? {
              ...f,
              status: 'PAID',
              paymentId,
              paymentDate: nowIso,
              method: methodLabel,
            }
          : f
      )
    );
    setSelectedFees([]);
    setLoading(false);
    setSuccessInfo({
      title: 'Online Payment Confirmed!',
      message: `Payment of ${formatCurrency(amountRupees)} was verified via ${methodLabel}. Transaction ID: ${paymentId}`,
    });
    router.refresh();
  };

  const handleOfflineSubmit = async () => {
    if (selectedFees.length === 0) return;

    const selectedOption = OFFLINE_OPTIONS.find((o) => o.value === offlineMode);
    if (selectedOption?.requiresRef && !referenceNo.trim()) {
      setErrorMsg('Please enter the UTR / Transaction or Cheque reference number.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/payments/offline', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          feePaymentIds: selectedIds,
          offlineMode,
          referenceNo: referenceNo.trim(),
          note: offlineNote.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to submit offline payment request');
      }

      const updatedMap = new Map<string, any>((data.feePayments || []).map((u: any) => [u.id, u]));
      setFees((prev) =>
        prev.map((f) => {
          const updated = updatedMap.get(f.id);
          return updated
            ? {
                ...f,
                method: updated.method,
                paymentId: updated.paymentId,
                note: updated.note,
              }
            : f;
        })
      );

      const amountPaid = selectedTotal;
      setSelectedFees([]);
      setSuccessInfo({
        title: 'Offline Payment Request Recorded',
        message: `Your offline payment request for ${formatCurrency(amountPaid)} (${selectedOption?.label}) has been submitted. Status will change to PAID once verified by the admin.`,
      });
      router.refresh();
    } catch (err: any) {
      setErrorMsg(err.message || 'Could not submit offline payment request');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelOfflineRequest = async (fee: StudentFeeRecord) => {
    setLoading(true);
    try {
      const res = await fetch('/api/payments/offline', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ feePaymentId: fee.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to cancel offline request');
      }

      setFees((prev) =>
        prev.map((f) =>
          f.id === fee.id
            ? { ...f, method: null, paymentId: null, note: 'Offline request cancelled by student' }
            : f
        )
      );
      router.refresh();
    } catch (err: any) {
      alert(err.message || 'Unable to cancel offline request');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8 animate-in">
      <div>
        <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-navy">Fees &amp; Payments</h1>
        <p className="text-muted-foreground text-sm sm:text-base mt-1">
          Batch-based fee structure with secure Online (Razorpay) and Offline payment options
        </p>
      </div>

      {/* Current Batch Fee Overview */}
      {currentBatch ? (
        <Card className="overflow-hidden border-primary/20">
          <div className="bg-royal-gradient text-white p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/20 text-lime text-xs font-bold">
                  <GraduationCap className="w-3.5 h-3.5" />
                  Current Batch Fee Plan
                </span>
                <span className="px-2.5 py-1 rounded-full bg-white/10 text-white text-xs font-semibold">
                  {currentBatch.mode} BATCH
                </span>
              </div>
              <h2 className="font-heading text-xl sm:text-2xl font-extrabold text-white">
                {currentBatch.batchName}
              </h2>
              <p className="text-white/80 text-xs sm:text-sm flex flex-wrap items-center gap-x-4 gap-y-1">
                <span>Code: {currentBatch.batchCode}</span>
                {currentBatch.courseName && <span>• Course: {currentBatch.courseName}</span>}
                <span>
                  • {currentBatch.installmentsCount}{' '}
                  {currentBatch.installmentsCount === 1 ? 'Installment' : 'Installments'}
                </span>
                {currentBatch.location && (
                  <span className="inline-flex items-center gap-1">
                    • <MapPin className="w-3.5 h-3.5" /> {currentBatch.location}
                  </span>
                )}
              </p>
            </div>

            <div className="w-full lg:w-auto flex flex-col sm:flex-row items-start sm:items-center gap-4 bg-white/10 border border-white/15 rounded-2xl p-4 backdrop-blur-sm">
              <div className="sm:pr-4 sm:border-r border-white/15">
                <div className="text-[11px] uppercase tracking-wider text-white/70 font-semibold">
                  Batch Total Fee
                </div>
                <div className="text-2xl font-heading font-extrabold text-white tabular-nums mt-0.5">
                  {formatCurrency(currentBatch.totalFee)}
                </div>
                <div className="text-xs text-lime mt-0.5 tabular-nums">
                  Paid: {formatCurrency(currentBatchPaid)} • Due: {formatCurrency(currentBatchRemaining)}
                </div>
              </div>

              {currentBatchUnpaid.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    onClick={() => openCheckout([currentBatchUnpaid[0]], 'ONLINE')}
                    className="bg-lime text-navy hover:bg-lime/90 font-bold"
                  >
                    <CreditCard className="h-4 w-4" />
                    Pay Online ({formatCurrency(currentBatchUnpaid[0].amount)})
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openCheckout([currentBatchUnpaid[0]], 'OFFLINE')}
                    className="border-white/30 bg-white/10 text-white hover:bg-white hover:text-navy"
                  >
                    <Building2 className="h-4 w-4" />
                    Pay Offline
                  </Button>
                  {currentBatchUnpaid.length > 1 && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openCheckout(currentBatchUnpaid, 'ONLINE')}
                      className="border-lime/50 bg-transparent text-lime hover:bg-lime hover:text-navy"
                    >
                      Pay All Due ({formatCurrency(currentBatchUnpaid.reduce((s, f) => s + f.amount, 0))})
                    </Button>
                  )}
                </div>
              ) : currentBatchRemaining === 0 && currentBatch.totalFee > 0 ? (
                <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-lime/20 text-lime text-sm font-bold">
                  <CheckCircle className="h-4 w-4" />
                  Batch Fee Fully Paid
                </div>
              ) : (
                <div className="text-xs text-white/80 font-medium">
                  Offline payment verification in progress
                </div>
              )}
            </div>
          </div>
        </Card>
      ) : (
        <Card className="p-5 border-dashed border-border bg-primary-light/20">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-primary shrink-0 mt-0.5" />
            <div>
              <h3 className="font-heading font-bold text-navy text-sm">No Active Batch Assigned</h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Your fee amount will be automatically calculated once an admin assigns or approves your batch enrollment.
              </p>
            </div>
          </div>
        </Card>
      )}

      {/* Summary Stat Cards */}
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
          <h3 className="text-xs font-semibold uppercase tracking-wider text-navy/70">
            {offlinePendingCount > 0 ? 'Awaiting Offline Verification' : 'Total Installments'}
          </h3>
          <div className="text-2xl font-heading font-extrabold text-navy mt-1 tabular-nums">
            {offlinePendingCount > 0 ? `${offlinePendingCount} Pending` : fees.length}
          </div>
        </Card>
      </div>

      {/* Installments & Payment History Table */}
      <Card className="overflow-hidden">
        <CardHeader className="border-b border-border/60 pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <CardTitle className="text-lg text-navy">Payment History &amp; Dues</CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">
              Choose Online (Razorpay) for instant verification or Offline to pay via Cash / Bank / Cheque
            </p>
          </div>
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
                  <th className="text-left p-4 font-semibold">Method &amp; Ref</th>
                  <th className="text-left p-4 font-semibold">Status</th>
                  <th className="text-right p-4 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {fees.map((fee) => {
                  const offlinePending = isPendingOffline(fee);
                  return (
                    <tr key={fee.id} className="hover:bg-primary-light/30 transition-colors">
                      <td className="p-4">
                        <div className="font-semibold text-navy">{fee.batch?.name || 'General Batch'}</div>
                        {fee.batch?.code && (
                          <div className="text-xs text-muted-foreground">{fee.batch.code}</div>
                        )}
                      </td>
                      <td className="p-4 text-muted-foreground">Installment #{fee.installmentNo}</td>
                      <td className="p-4 font-bold text-navy tabular-nums">{formatCurrency(fee.amount)}</td>
                      <td className="p-4 text-muted-foreground tabular-nums">
                        {fee.dueDate ? formatDate(fee.dueDate) : '—'}
                      </td>
                      <td className="p-4">
                        <div className="text-xs font-medium text-navy">{fee.method || 'Not selected'}</div>
                        {fee.paymentId && (
                          <div className="text-[11px] text-muted-foreground font-mono mt-0.5">
                            Ref: {fee.paymentId}
                          </div>
                        )}
                      </td>
                      <td className="p-4">
                        {fee.status === 'PAID' ? (
                          <span className="px-2.5 py-1 rounded-full text-xs font-bold border bg-success-light text-success border-success/20">
                            PAID
                          </span>
                        ) : offlinePending ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border bg-cyan-light text-navy border-cyan/30">
                            <Clock className="h-3 w-3" />
                            Offline Pending
                          </span>
                        ) : (
                          <span
                            className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                              fee.status === 'OVERDUE'
                                ? 'bg-destructive-light text-destructive border-destructive/20'
                                : 'bg-primary-light text-primary border-primary/20'
                            }`}
                          >
                            {fee.status}
                          </span>
                        )}
                      </td>
                      <td className="p-4 text-right">
                        {fee.status === 'PAID' ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setReceiptFee(fee)}
                            className="text-xs"
                          >
                            <Receipt className="h-3.5 w-3.5" />
                            Receipt
                          </Button>
                        ) : offlinePending ? (
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={loading}
                              onClick={() => handleCancelOfflineRequest(fee)}
                              className="text-xs text-destructive hover:text-destructive"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Cancel Offline
                            </Button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              size="sm"
                              onClick={() => openCheckout([fee], 'ONLINE')}
                              className="text-xs"
                            >
                              Pay Now
                            </Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {fees.length === 0 && (
                  <tr>
                    <td colSpan={7} className="text-center py-10 text-muted-foreground">
                      No fee records found for your account yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Online / Offline Payment Checkout Dialog */}
      <Dialog open={selectedFees.length > 0} onOpenChange={(open) => !open && closeCheckout()}>
        <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Choose Fee Payment Option</DialogTitle>
            <DialogDescription>
              Amount is automatically calculated from your current batch fee plan.
            </DialogDescription>
          </DialogHeader>

          {selectedFees.length > 0 && (
            <div className="space-y-4 pt-1">
              {/* Batch & Amount Summary */}
              <div className="p-4 rounded-2xl bg-primary-light/60 border border-primary/15 space-y-2">
                <div className="flex justify-between text-sm gap-3">
                  <span className="text-muted-foreground">Batch:</span>
                  <span className="font-semibold text-navy text-right">
                    {selectedFees[0]?.batch?.name || currentBatch?.batchName || 'Current Batch'}
                  </span>
                </div>
                <div className="flex justify-between text-sm gap-3">
                  <span className="text-muted-foreground">Installment(s):</span>
                  <span className="font-semibold text-navy">
                    {selectedFees.map((f) => `#${f.installmentNo}`).join(', ')}
                  </span>
                </div>
                <div className="flex justify-between text-base font-extrabold border-t border-primary/15 pt-2.5 text-navy tabular-nums">
                  <span>Payable Amount:</span>
                  <span className="text-primary">{formatCurrency(selectedTotal)}</span>
                </div>
              </div>

              {errorMsg && (
                <div className="p-3 rounded-xl bg-destructive-light border border-destructive/20 text-destructive text-xs font-medium flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <Tabs
                value={paymentTab}
                onValueChange={(v) => {
                  setPaymentTab(v as 'ONLINE' | 'OFFLINE');
                  setErrorMsg(null);
                }}
              >
                <TabsList className="grid grid-cols-2 w-full">
                  <TabsTrigger value="ONLINE" className="gap-1.5">
                    <CreditCard className="h-4 w-4" />
                    Online (Razorpay)
                  </TabsTrigger>
                  <TabsTrigger value="OFFLINE" className="gap-1.5">
                    <Building2 className="h-4 w-4" />
                    Offline Payment
                  </TabsTrigger>
                </TabsList>

                {/* ONLINE TAB */}
                <TabsContent value="ONLINE" className="space-y-4 pt-2">
                  <div className="rounded-2xl border border-border p-4 space-y-3 bg-background/50">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-navy">Razorpay Secure Checkout</span>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-success-light text-success">
                        Instant Verification
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Pay instantly using UPI (Google Pay, PhonePe, Paytm), Credit/Debit Cards, NetBanking, or Wallets.
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-border text-[11px] font-semibold text-navy">
                        <Wallet className="h-3 w-3 text-primary" /> UPI
                      </span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-border text-[11px] font-semibold text-navy">
                        <CreditCard className="h-3 w-3 text-primary" /> Cards
                      </span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-border text-[11px] font-semibold text-navy">
                        <Landmark className="h-3 w-3 text-primary" /> NetBanking
                      </span>
                    </div>
                  </div>

                  {!razorpayConfigured && (
                    <div className="p-3 rounded-xl bg-accent-light/70 border border-accent text-navy text-xs leading-relaxed">
                      <strong>Sandbox Test Mode:</strong> Razorpay keys (<code>RAZORPAY_KEY_ID</code> &amp;{' '}
                      <code>RAZORPAY_KEY_SECRET</code>) are not configured in <code>.env</code> yet. Proceeding will run
                      a simulated online payment for testing.
                    </div>
                  )}

                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <ShieldCheck className="h-4 w-4 text-success shrink-0" />
                    <span>Server-verified HMAC signature &amp; 256-bit encrypted Razorpay checkout</span>
                  </div>

                  <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-1">
                    <Button variant="outline" onClick={closeCheckout} disabled={loading} className="w-full sm:w-auto">
                      Cancel
                    </Button>
                    <Button onClick={handleRazorpayPayment} disabled={loading} className="w-full sm:w-auto sm:min-w-[175px]">
                      {loading ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Opening Razorpay...
                        </>
                      ) : (
                        `Pay ${formatCurrency(selectedTotal)} Online`
                      )}
                    </Button>
                  </div>
                </TabsContent>

                {/* OFFLINE TAB */}
                <TabsContent value="OFFLINE" className="space-y-4 pt-2">
                  <div className="rounded-2xl border border-border p-3.5 bg-background/60 text-xs text-muted-foreground space-y-1">
                    <div className="font-bold text-navy flex items-center gap-1.5">
                      <Banknote className="h-4 w-4 text-primary" />
                      Offline Center / Bank Payment
                    </div>
                    <p>
                      Pay at the BioHub coaching desk
                      {currentBatch?.location ? ` (${currentBatch.location})` : ''} or via bank transfer, then submit
                      your details below for admin verification.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Select Offline Mode
                    </Label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {OFFLINE_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => {
                            setOfflineMode(opt.value);
                            setErrorMsg(null);
                          }}
                          className={`text-left p-3 rounded-xl border transition-all ${
                            offlineMode === opt.value
                              ? 'border-primary bg-primary-light/60 shadow-sm'
                              : 'border-border bg-white hover:border-primary/40'
                          }`}
                        >
                          <div className="text-xs font-bold text-navy">{opt.label}</div>
                          <div className="text-[11px] text-muted-foreground mt-0.5 leading-snug">
                            {opt.description}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="offline-ref">
                      Reference / UTR / Receipt No.{' '}
                      {OFFLINE_OPTIONS.find((o) => o.value === offlineMode)?.requiresRef ? '*' : '(Optional)'}
                    </Label>
                    <Input
                      id="offline-ref"
                      value={referenceNo}
                      onChange={(e) => setReferenceNo(e.target.value)}
                      placeholder={
                        offlineMode === 'BANK_TRANSFER'
                          ? 'Enter UTR / NEFT / IMPS Reference'
                          : offlineMode === 'CHEQUE'
                            ? 'Enter Cheque Number'
                            : 'Receipt # or leave blank if paying at desk'
                      }
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="offline-note">Remarks / Payment Date (Optional)</Label>
                    <Input
                      id="offline-note"
                      value={offlineNote}
                      onChange={(e) => setOfflineNote(e.target.value)}
                      placeholder="e.g. Paid in cash at reception / Will pay on 10 Dec"
                    />
                  </div>

                  <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-1">
                    <Button variant="outline" onClick={closeCheckout} disabled={loading} className="w-full sm:w-auto">
                      Cancel
                    </Button>
                    <Button onClick={handleOfflineSubmit} disabled={loading} className="w-full sm:w-auto sm:min-w-[190px]">
                      {loading ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Submitting...
                        </>
                      ) : (
                        'Submit Offline Request'
                      )}
                    </Button>
                  </div>
                </TabsContent>
              </Tabs>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Success Feedback Dialog */}
      <Dialog open={!!successInfo} onOpenChange={(open) => !open && setSuccessInfo(null)}>
        <DialogContent className="sm:max-w-[420px]">
          {successInfo && (
            <div className="text-center py-4 space-y-3">
              <div className="w-12 h-12 bg-success-light rounded-2xl flex items-center justify-center text-success mx-auto">
                <CheckCircle className="h-6 w-6" />
              </div>
              <h3 className="font-heading text-lg font-bold text-navy">{successInfo.title}</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">{successInfo.message}</p>
              <Button className="w-full mt-2" onClick={() => setSuccessInfo(null)}>
                Done
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Payment Receipt Dialog */}
      <Dialog open={!!receiptFee} onOpenChange={(open) => !open && setReceiptFee(null)}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle>Fee Payment Receipt</DialogTitle>
            <DialogDescription>Official BioHub LMS payment confirmation</DialogDescription>
          </DialogHeader>
          {receiptFee && (
            <div className="space-y-4 pt-2">
              <div className="p-4 rounded-2xl border border-border bg-background/70 space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Student</span>
                  <span className="font-semibold text-navy">{studentInfo.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Batch</span>
                  <span className="font-semibold text-navy">{receiptFee.batch?.name || 'General Batch'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Installment</span>
                  <span className="font-semibold text-navy">#{receiptFee.installmentNo}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Payment Method</span>
                  <span className="font-semibold text-navy">{receiptFee.method || 'Online'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Transaction / Ref ID</span>
                  <span className="font-mono text-xs font-semibold text-navy">
                    {receiptFee.paymentId || '—'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Paid Date</span>
                  <span className="font-semibold text-navy">
                    {receiptFee.paymentDate ? formatDate(receiptFee.paymentDate) : '—'}
                  </span>
                </div>
                <div className="flex justify-between pt-2.5 border-t border-border font-extrabold text-base text-navy">
                  <span>Amount Paid</span>
                  <span className="text-success tabular-nums">{formatCurrency(receiptFee.amount)}</span>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => window.print()}>
                  <Printer className="h-4 w-4" />
                  Print
                </Button>
                <Button onClick={() => setReceiptFee(null)}>Close</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
