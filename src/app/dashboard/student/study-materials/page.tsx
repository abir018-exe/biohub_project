import { prisma } from '@/lib/db';
import { getPortalSession } from '@/lib/auth';
import { formatDate } from '@/lib/utils';
import {
  getGoogleDriveEmbedUrl,
  getStudentAccessContext,
  getStudentContentWhere,
} from '@/lib/media';
import {
  MaterialLibraryClient,
  type StudentMaterialItem,
} from '@/components/student/material-library-client';
import { BatchAccessRequiredCard } from '@/components/student/batch-access-banner';

export const dynamic = 'force-dynamic';

export default async function StudyMaterialsPage() {
  const session = await getPortalSession('student');
  const user = (session?.user as any) || {};

  const access = user.id ? await getStudentAccessContext(user.id) : null;
  if (!access?.isEnrolledStudent) {
    return (
      <div className="space-y-5 sm:space-y-7 animate-in">
        <div>
          <h1 className="font-heading text-xl sm:text-3xl font-extrabold text-navy">Study Materials</h1>
          <p className="text-muted-foreground text-xs sm:text-base mt-1">
            Batch-specific PPTs, PDF notes, and learning resources
          </p>
        </div>
        <BatchAccessRequiredCard sectionName="study materials" />
      </div>
    );
  }

  const whereClause = await getStudentContentWhere(user.id);
  const [ppts, notes] = await Promise.all([
    prisma.ppt.findMany({
      where: whereClause,
      include: { batch: true, chapter: true },
      orderBy: { uploadDate: 'desc' },
      take: 25,
    }),
    prisma.note.findMany({
      where: whereClause,
      include: { batch: true, chapter: true },
      orderBy: { uploadDate: 'desc' },
      take: 25,
    }),
  ]);

  const combined: Array<StudentMaterialItem & { sortTime: number }> = [
    ...ppts.map((p) => ({
      id: p.id,
      title: p.title,
      description: p.description,
      type: 'PPT' as const,
      subtitle: p.batch?.name || p.chapter?.name || p.category.replace(/_/g, ' ') || 'General',
      dateLabel: formatDate(p.uploadDate),
      sizeLabel: p.fileSize ? `${(p.fileSize / (1024 * 1024)).toFixed(1)} MB` : 'Google Drive',
      fileUrl: p.fileUrl,
      embedUrl: getGoogleDriveEmbedUrl(p.fileUrl),
      sortTime: p.uploadDate.getTime(),
    })),
    ...notes.map((n) => ({
      id: n.id,
      title: n.title,
      description: n.description,
      type: 'PDF' as const,
      subtitle: n.batch?.name || n.chapter?.name || n.category.replace(/_/g, ' ') || 'General',
      dateLabel: formatDate(n.uploadDate),
      sizeLabel: n.fileSize ? `${(n.fileSize / (1024 * 1024)).toFixed(1)} MB` : 'Google Drive',
      fileUrl: n.fileUrl,
      embedUrl: getGoogleDriveEmbedUrl(n.fileUrl),
      sortTime: n.uploadDate.getTime(),
    })),
  ].sort((a, b) => b.sortTime - a.sortTime);

  const items: StudentMaterialItem[] = combined.map(({ sortTime: _s, ...rest }) => rest);

  return (
    <MaterialLibraryClient
      heading="Study Materials"
      subheading="View PPTs, PDF notes, and learning resources directly inside your BioHub portal"
      searchPlaceholder="Search materials..."
      emptyTitle="No study materials available"
      emptySubtitle="PPTs and PDF notes will appear here once published by your instructor."
      items={items}
      showTypeFilters
    />
  );
}
