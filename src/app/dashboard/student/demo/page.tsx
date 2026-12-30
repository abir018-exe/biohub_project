import { prisma } from '@/lib/db';
import { getPortalSession } from '@/lib/auth';
import { formatDate } from '@/lib/utils';
import { getGoogleDriveEmbedUrl, getStudentAccessContext } from '@/lib/media';
import { DemoClient, type DemoMockTestItem, type DemoVideoItem } from './demo-client';
import type { StudentMaterialItem } from '@/components/student/material-library-client';

export const dynamic = 'force-dynamic';

export default async function StudentDemoPage() {
  const session = await getPortalSession('student');
  const user = (session?.user as any) || {};

  const [access, mockTestsRaw, videosRaw, pptsRaw, notesRaw] = await Promise.all([
    user.id ? getStudentAccessContext(user.id) : Promise.resolve(null),
    prisma.mockTest.findMany({
      where: { isPublished: true, isDemo: true, testMode: 'ONLINE' },
      include: {
        batch: { select: { name: true } },
        _count: {
          select: {
            attempts: user.id ? { where: { userId: user.id } } : false,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.video.findMany({
      where: { isPublished: true, isDemo: true },
      include: { batch: { select: { name: true } }, chapter: { select: { name: true } } },
      orderBy: { uploadDate: 'desc' },
    }),
    prisma.ppt.findMany({
      where: { isPublished: true, isDemo: true },
      include: { batch: { select: { name: true } }, chapter: { select: { name: true } } },
      orderBy: { uploadDate: 'desc' },
    }),
    prisma.note.findMany({
      where: { isPublished: true, isDemo: true },
      include: { batch: { select: { name: true } }, chapter: { select: { name: true } } },
      orderBy: { uploadDate: 'desc' },
    }),
  ]);

  const demoTests: DemoMockTestItem[] = mockTestsRaw.map((t) => ({
    id: t.id,
    title: t.title,
    category: t.category,
    duration: t.duration,
    totalQuestions: t.totalQuestions,
    totalMarks: t.totalMarks,
    negativeMarking: t.negativeMarking,
    attempted: (t._count?.attempts || 0) > 0,
    batchName: t.batch?.name || null,
  }));

  const demoVideos: DemoVideoItem[] = videosRaw.map((v) => ({
    id: v.id,
    title: v.title,
    description: v.description,
    thumbnailUrl: v.thumbnailUrl,
    duration: v.duration,
    category: v.category,
    batchName: v.batch?.name || v.chapter?.name || null,
  }));

  const demoMaterials: StudentMaterialItem[] = [
    ...pptsRaw.map((p) => ({
      id: p.id,
      title: p.title,
      description: p.description,
      type: 'PPT' as const,
      subtitle: p.batch?.name || p.chapter?.name || p.category.replace(/_/g, ' ') || 'Free Demo',
      dateLabel: formatDate(p.uploadDate),
      sizeLabel: null,
      fileUrl: p.fileUrl,
      embedUrl: getGoogleDriveEmbedUrl(p.fileUrl),
    })),
    ...notesRaw.map((n) => ({
      id: n.id,
      title: n.title,
      description: n.description,
      type: 'PDF' as const,
      subtitle: n.batch?.name || n.chapter?.name || n.category.replace(/_/g, ' ') || 'Free Demo',
      dateLabel: formatDate(n.uploadDate),
      sizeLabel: null,
      fileUrl: n.fileUrl,
      embedUrl: getGoogleDriveEmbedUrl(n.fileUrl),
    })),
  ];

  return (
    <DemoClient
      tests={demoTests}
      videos={demoVideos}
      materials={demoMaterials}
      isEnrolledStudent={Boolean(access?.isEnrolledStudent)}
    />
  );
}
