import { prisma } from '@/lib/db';
import { ENROLLED_STUDENT_WHERE } from '@/lib/admin-helpers';
import { AdminFeesClient } from './fees-client';

export const dynamic = 'force-dynamic';

export default async function AdminFeesPage() {
  const [payments, students] = await Promise.all([
    prisma.feePayment.findMany({
      include: { user: true, batch: true },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.user.findMany({
      where: ENROLLED_STUDENT_WHERE,
      include: {
        enrollments: {
          where: { isActive: true },
          include: { batch: { include: { course: true } } },
          orderBy: { enrolledAt: 'desc' },
          take: 1,
        },
        preferredBatch: { include: { course: true } },
      },
      orderBy: { name: 'asc' },
    }),
  ]);

  const serializedPayments = payments.map((p) => ({
    id: p.id,
    amount: Number(p.amount || 0),
    status: p.status,
    dueDate: p.dueDate ? p.dueDate.toISOString() : null,
    paymentDate: p.paymentDate ? p.paymentDate.toISOString() : null,
    paymentId: p.paymentId,
    method: p.method,
    installmentNo: p.installmentNo,
    note: p.note,
    user: {
      id: p.user.id,
      name: p.user.name || 'Unnamed Student',
      email: p.user.email || '',
    },
    batch: p.batch
      ? {
          id: p.batch.id,
          name: p.batch.name,
          code: p.batch.code,
        }
      : null,
  }));

  const serializedStudents = students.map((s) => {
    const activeBatch = s.enrollments[0]?.batch ?? s.preferredBatch ?? null;
    const batchFee = activeBatch ? Number(activeBatch.fee ?? activeBatch.course?.price ?? 0) : 0;
    const installments = Math.max(1, Number(activeBatch?.installments ?? 1));
    return {
      id: s.id,
      name: s.name || 'Unnamed Student',
      email: s.email || '',
      currentBatch: activeBatch
        ? {
            id: activeBatch.id,
            name: activeBatch.name,
            code: activeBatch.code,
            fee: batchFee,
            installments,
          }
        : null,
    };
  });

  return <AdminFeesClient initialPayments={serializedPayments} students={serializedStudents} />;
}
