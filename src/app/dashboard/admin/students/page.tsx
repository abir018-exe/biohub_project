import { prisma } from '@/lib/db';
import { StudentsClient } from './students-client';

export default async function AdminStudentsPage() {
  const [students, batches] = await Promise.all([
    prisma.user.findMany({
      where: { role: 'STUDENT' },
      orderBy: { createdAt: 'desc' },
      include: {
        enrollments: { include: { batch: true } },
        _count: { select: { attendances: true, feePayments: true } },
      },
    }),
    prisma.batch.findMany({
      where: { isActive: true },
      select: { id: true, name: true, code: true },
      orderBy: { name: 'asc' },
    }),
  ]);

  return <StudentsClient initialStudents={students as any} batches={batches} />;
}
