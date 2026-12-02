import { prisma } from '@/lib/db';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { StudentFeesClient } from './fees-client';

export default async function StudentFeesPage() {
  const session = await getServerSession(authOptions);
  const user = (session?.user as any) || {};

  const feePayments = await prisma.feePayment.findMany({
    where: { userId: user.id },
    include: { batch: true },
    orderBy: { dueDate: 'asc' },
  });

  return <StudentFeesClient initialFees={feePayments as any} />;
}
