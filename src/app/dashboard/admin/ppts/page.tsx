import { prisma } from '@/lib/db';
import { PptsClient } from './ppts-client';

export default async function AdminPptsPage() {
  const [ppts, batches] = await Promise.all([
    prisma.ppt.findMany({
      include: { batch: true, chapter: true },
      orderBy: { uploadDate: 'desc' },
    }),
    prisma.batch.findMany({
      where: { isActive: true },
      select: { id: true, name: true, code: true },
      orderBy: { name: 'asc' },
    }),
  ]);

  return <PptsClient initialPpts={ppts as any} batches={batches} />;
}
