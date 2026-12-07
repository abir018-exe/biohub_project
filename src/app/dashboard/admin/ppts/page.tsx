import { prisma } from '@/lib/db';
import { PptsClient } from './ppts-client';

export const dynamic = 'force-dynamic';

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

  const serializedPpts = ppts.map((p) => ({
    id: p.id,
    title: p.title,
    description: p.description,
    fileUrl: p.fileUrl,
    category: p.category,
    uploadDate: p.uploadDate.toISOString(),
    isPublished: p.isPublished,
    batch: p.batch ? { name: p.batch.name } : null,
    chapter: p.chapter ? { name: p.chapter.name } : null,
  }));

  return <PptsClient initialPpts={serializedPpts} batches={batches} />;
}
