import { prisma } from '@/lib/db';
import { VideosClient } from './videos-client';

export default async function AdminVideosPage() {
  const [videos, batches] = await Promise.all([
    prisma.video.findMany({
      include: { batch: true, chapter: true },
      orderBy: { uploadDate: 'desc' },
    }),
    prisma.batch.findMany({
      where: { isActive: true },
      select: { id: true, name: true, code: true },
      orderBy: { name: 'asc' },
    }),
  ]);

  return <VideosClient initialVideos={videos as any} batches={batches} />;
}
