import { prisma } from '@/lib/db';
import { LiveClassesClient } from './live-classes-client';

export const dynamic = 'force-dynamic';

export default async function AdminLiveClassesPage() {
  const [classes, batches] = await Promise.all([
    prisma.liveClass.findMany({
      include: { batch: true },
      orderBy: { scheduledAt: 'desc' },
    }),
    prisma.batch.findMany({
      where: { isActive: true },
      select: { id: true, name: true, code: true, category: true, mode: true },
      orderBy: { name: 'asc' },
    }),
  ]);

  const serializedClasses = classes.map((c) => ({
    id: c.id,
    title: c.title,
    description: c.description,
    scheduledAt: c.scheduledAt.toISOString(),
    duration: c.duration ?? 60,
    meetingLink: c.meetingLink,
    category: c.category,
    batchId: c.batchId,
    isOnline: c.isOnline,
    location: c.location,
    isPublished: c.isPublished,
    batch: c.batch
      ? { id: c.batch.id, name: c.batch.name, code: c.batch.code }
      : null,
  }));

  return <LiveClassesClient initialClasses={serializedClasses} batches={batches} />;
}
