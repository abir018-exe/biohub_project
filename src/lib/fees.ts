import { prisma } from '@/lib/db';

export const OFFLINE_PENDING_MARKER = '(Pending Verification)';

export interface BatchFeePlan {
  batchId: string;
  batchName: string;
  batchCode: string;
  mode: 'ONLINE' | 'OFFLINE';
  location: string | null;
  roomNumber: string | null;
  courseName: string | null;
  totalFee: number;
  installmentsCount: number;
  installmentAmounts: number[];
}

/**
 * Splits a total fee into whole-rupee installments whose sum equals totalFee.
 */
export function splitFeeIntoInstallments(totalFee: number, installmentsCount: number): number[] {
  const safeTotal = Math.max(0, Math.round(totalFee));
  const count = Math.max(1, Math.floor(installmentsCount || 1));

  if (safeTotal === 0) return [];
  if (count === 1) return [safeTotal];

  const base = Math.floor(safeTotal / count);
  const remainder = safeTotal - base * count;

  return Array.from({ length: count }, (_, index) => (index === 0 ? base + remainder : base));
}

/**
 * Resolves the student's current batch from active enrollments, falling back to preferredBatch.
 */
export async function getStudentCurrentBatch(userId: string): Promise<BatchFeePlan | null> {
  if (!userId) return null;

  const activeEnrollment = await prisma.enrollment.findFirst({
    where: { userId, isActive: true },
    include: {
      batch: { include: { course: true } },
      course: true,
    },
    orderBy: { enrolledAt: 'desc' },
  });

  let batch = activeEnrollment?.batch ?? null;
  let course = activeEnrollment?.course ?? activeEnrollment?.batch?.course ?? null;

  if (!batch) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        preferredBatch: { include: { course: true } },
      },
    });
    batch = user?.preferredBatch ?? null;
    course = user?.preferredBatch?.course ?? null;
  }

  if (!batch) return null;

  const rawFee = batch.fee ?? course?.price ?? 0;
  const totalFee = Math.max(0, Number(rawFee));
  const installmentsCount = Math.max(1, Number(batch.installments ?? 1));

  return {
    batchId: batch.id,
    batchName: batch.name,
    batchCode: batch.code,
    mode: batch.mode,
    location: batch.location,
    roomNumber: batch.roomNumber,
    courseName: course?.name ?? null,
    totalFee,
    installmentsCount,
    installmentAmounts: splitFeeIntoInstallments(totalFee, installmentsCount),
  };
}

/**
 * Ensures FeePayment installment records exist for the student's current batch
 * when the batch has a configured fee and no fee records exist for that batch yet.
 */
export async function syncStudentBatchFees(userId: string): Promise<BatchFeePlan | null> {
  const plan = await getStudentCurrentBatch(userId);
  if (!plan || plan.totalFee <= 0) {
    return plan;
  }

  const existingCount = await prisma.feePayment.count({
    where: {
      userId,
      batchId: plan.batchId,
    },
  });

  if (existingCount === 0 && plan.installmentAmounts.length > 0) {
    const now = new Date();
    await prisma.feePayment.createMany({
      data: plan.installmentAmounts.map((amount, index) => {
        const dueDate = new Date(now);
        dueDate.setDate(dueDate.getDate() + index * 30);
        return {
          userId,
          batchId: plan.batchId,
          amount,
          status: 'PENDING',
          installmentNo: index + 1,
          dueDate,
          note: `Auto-generated from batch ${plan.batchName} (${plan.batchCode})`,
        };
      }),
    });
  }

  return plan;
}

export function isOfflinePendingVerification(method?: string | null, status?: string): boolean {
  return status !== 'PAID' && Boolean(method && method.includes(OFFLINE_PENDING_MARKER));
}
