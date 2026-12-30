import { prisma } from '@/lib/db';
import { AdminDemoClient } from './demo-client';

export const dynamic = 'force-dynamic';

export default async function AdminDemoPage() {
  const [tests, videos, ppts, notes, batches] = await Promise.all([
    prisma.mockTest.findMany({
      where: { isDemo: true },
      include: { batch: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.video.findMany({
      where: { isDemo: true },
      include: { batch: { select: { name: true } } },
      orderBy: { uploadDate: 'desc' },
    }),
    prisma.ppt.findMany({
      where: { isDemo: true },
      include: { batch: { select: { name: true } } },
      orderBy: { uploadDate: 'desc' },
    }),
    prisma.note.findMany({
      where: { isDemo: true },
      include: { batch: { select: { name: true } } },
      orderBy: { uploadDate: 'desc' },
    }),
    prisma.batch.findMany({
      where: { isActive: true },
      select: { id: true, name: true, code: true },
      orderBy: { name: 'asc' },
    }),
  ]);

  return (
    <AdminDemoClient
      initialTests={tests.map((t) => ({
        id: t.id,
        title: t.title,
        category: t.category,
        duration: t.duration,
        totalQuestions: t.totalQuestions,
        totalMarks: t.totalMarks,
        isPublished: t.isPublished,
        batchName: t.batch?.name || null,
      }))}
      initialVideos={videos.map((v) => ({
        id: v.id,
        title: v.title,
        description: v.description,
        url: v.videoUrl,
        category: v.category,
        batchId: v.batchId,
        batchName: v.batch?.name || null,
        duration: v.duration,
        isPublished: v.isPublished,
      }))}
      initialPpts={ppts.map((p) => ({
        id: p.id,
        title: p.title,
        description: p.description,
        url: p.fileUrl,
        category: p.category,
        batchId: p.batchId,
        batchName: p.batch?.name || null,
        isPublished: p.isPublished,
      }))}
      initialNotes={notes.map((n) => ({
        id: n.id,
        title: n.title,
        description: n.description,
        url: n.fileUrl,
        category: n.category,
        batchId: n.batchId,
        batchName: n.batch?.name || null,
        isPublished: n.isPublished,
      }))}
      batches={batches}
    />
  );
}
