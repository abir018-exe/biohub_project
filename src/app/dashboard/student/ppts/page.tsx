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

export default async function StudentPptsPage() {
  const session = await getPortalSession('student');
  const user = (session?.user as any) || {};

  const access = user.id ? await getStudentAccessContext(user.id) : null;
  if (!access?.isEnrolledStudent) {
    return (
      <div className="space-y-5 sm:space-y-7 animate-in">
        <div>
          <h1 className="font-heading text-xl sm:text-3xl font-extrabold text-navy">PPT Library</h1>
          <p className="text-muted-foreground text-xs sm:text-base mt-1">
            Batch-specific PowerPoint presentations inside your BioHub portal
          </p>
        </div>
        <BatchAccessRequiredCard sectionName="the PPT Library" />
      </div>
    );
  }

  const whereClause = await getStudentContentWhere(user.id);
  const ppts = await prisma.ppt.findMany({
    where: whereClause,
    include: { batch: true, chapter: true },
    orderBy: { uploadDate: 'desc' },
  });

  const items: StudentMaterialItem[] = ppts.map((p) => ({
    id: p.id,
    title: p.title,
    description: p.description,
    type: 'PPT',
    subtitle: p.batch?.name || p.chapter?.name || 'General',
    dateLabel: formatDate(p.uploadDate),
    sizeLabel: null,
    fileUrl: p.fileUrl,
    embedUrl: getGoogleDriveEmbedUrl(p.fileUrl),
  }));

  return (
    <MaterialLibraryClient
      heading="PPT Library"
      subheading="View chapter-wise PowerPoint presentations directly inside your BioHub portal"
      searchPlaceholder="Search PPTs..."
      emptyTitle="No PPTs available"
      emptySubtitle="Presentations will appear here once published by your instructor."
      items={items}
    />
  );
}
