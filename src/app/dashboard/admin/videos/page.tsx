import { prisma } from '@/lib/db';
import { VideosClient } from './videos-client';

export const dynamic = 'force-dynamic';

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

  const serializedVideos = videos.map((v) => ({
    id: v.id,
    title: v.title,
    description: v.description,
    videoUrl: v.videoUrl,
    duration: v.duration,
    category: v.category,
    uploadDate: v.uploadDate.toISOString(),
    isPublished: v.isPublished,
    batch: v.batch ? { name: v.batch.name } : null,
    chapter: v.chapter ? { name: v.chapter.name } : null,
  }));

  return <VideosClient initialVideos={serializedVideos} batches={batches} />;
}
