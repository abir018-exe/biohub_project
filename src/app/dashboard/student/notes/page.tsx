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

export default async function StudentNotesPage() {
  const session = await getPortalSession('student');
  const user = (session?.user as any) || {};

  const access = user.id ? await getStudentAccessContext(user.id) : null;
  if (!access?.isEnrolledStudent) {
    return (
      <div className="space-y-5 sm:space-y-7 animate-in">
        <div>
          <h1 className="font-heading text-xl sm:text-3xl font-extrabold text-navy">Notes Library</h1>
          <p className="text-muted-foreground text-xs sm:text-base mt-1">
            Batch-specific PDF study notes inside your BioHub portal
          </p>
        </div>
        <BatchAccessRequiredCard sectionName="the Notes Library" />
      </div>
    );
  }

  const whereClause = await getStudentContentWhere(user.id);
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
