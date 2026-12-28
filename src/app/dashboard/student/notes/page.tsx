import { prisma } from '@/lib/db';
import { getPortalSession } from '@/lib/auth';
import { formatDate } from '@/lib/utils';
import { getGoogleDriveEmbedUrl, getStudentContentWhere } from '@/lib/media';
import {
  MaterialLibraryClient,
  type StudentMaterialItem,
} from '@/components/student/material-library-client';

export const dynamic = 'force-dynamic';

export default async function StudentNotesPage() {
  const session = await getPortalSession('student');
  const user = (session?.user as any) || {};

  const whereClause = user.id ? await getStudentContentWhere(user.id) : { isPublished: true };
  const notes = await prisma.note.findMany({
    where: whereClause,
    include: { batch: true, chapter: true },
    orderBy: { uploadDate: 'desc' },
  });

  const items: StudentMaterialItem[] = notes.map((n) => ({
    id: n.id,
    title: n.title,
    description: n.description,
    type: 'PDF',
    subtitle: n.batch?.name || n.chapter?.name || 'General',
    dateLabel: formatDate(n.uploadDate),
    sizeLabel: null,
    fileUrl: n.fileUrl,
    embedUrl: getGoogleDriveEmbedUrl(n.fileUrl),
  }));

  return (
    <MaterialLibraryClient
      heading="Notes Library"
      subheading="Read PDF study notes for your chapters directly inside your BioHub portal"
      searchPlaceholder="Search notes..."
      emptyTitle="No notes available"
      emptySubtitle="Study notes will appear here once published by your instructor."
      items={items}
    />
  );
}
