import { prisma } from '@/lib/db';
import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { authOptions } from '@/lib/auth';
import { syncStudentBatchFees } from '@/lib/fees';
import { StudentFeesClient } from './fees-client';

export const dynamic = 'force-dynamic';

export default async function StudentFeesPage() {
  const session = await getServerSession(authOptions);
  const sessionUser = session?.user as any;

  if (!sessionUser?.id) {
    redirect('/auth/login');
  }

  // Sync batch-based fee installments for the student's current batch
  const currentBatchPlan = await syncStudentBatchFees(sessionUser.id);

  const [feePayments, dbUser] = await Promise.all([
    prisma.feePayment.findMany({
      where: { userId: sessionUser.id },
      include: { batch: { include: { course: true } } },
      orderBy: [{ installmentNo: 'asc' }, { dueDate: 'asc' }],
    }),
    prisma.user.findUnique({
      where: { id: sessionUser.id },
      select: { name: true, email: true, phone: true },
    }),
  ]);

  const serializedFees = feePayments.map((f) => ({
    id: f.id,
    batchId: f.batchId,
    amount: Number(f.amount || 0),
    status: f.status,
    dueDate: f.dueDate ? f.dueDate.toISOString() : null,
    paymentDate: f.paymentDate ? f.paymentDate.toISOString() : null,
    paymentId: f.paymentId,
    method: f.method,
    installmentNo: f.installmentNo,
    note: f.note,
    batch: f.batch
      ? {
          id: f.batch.id,
          name: f.batch.name,
          code: f.batch.code,
          mode: f.batch.mode,
          fee: f.batch.fee ? Number(f.batch.fee) : null,
          courseName: f.batch.course?.name || null,
        }
      : null,
  }));

  const razorpayConfigured = Boolean(
    (process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID) &&
      process.env.RAZORPAY_KEY_SECRET
  );

  return (
    <StudentFeesClient
      initialFees={serializedFees}
      currentBatch={currentBatchPlan}
      studentInfo={{
        name: dbUser?.name || sessionUser.name || 'Student',
        email: dbUser?.email || sessionUser.email || '',
        phone: dbUser?.phone || '',
      }}
      razorpayConfigured={razorpayConfigured}
    />
  );
}
