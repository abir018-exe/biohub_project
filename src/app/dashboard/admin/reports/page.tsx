import { prisma } from '@/lib/db';
import { serializeReport } from '@/lib/admin-helpers';
import { ReportsClient } from './reports-client';

export const dynamic = 'force-dynamic';

export default async function AdminReportsPage() {
  const [reportsRaw, studentsRaw, batchesRaw] = await Promise.all([
    prisma.studentReport.findMany({
      include: {
        user: { select: { id: true, name: true, email: true, academicCategory: true } },
        batch: { select: { id: true, name: true } },
        generatedBy: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
    }),
    prisma.user.findMany({
      where: { role: 'STUDENT' },
      select: { id: true, name: true, email: true, preferredBatchId: true },
      orderBy: { name: 'asc' },
    }),
    prisma.batch.findMany({
      where: { isActive: true },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    }),
  ]);

  return (
    <ReportsClient
      initialReports={reportsRaw.map(serializeReport)}
      students={studentsRaw}
      batches={batchesRaw}
    />
  );
}
