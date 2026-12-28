import { prisma } from '@/lib/db';
import { getPortalSession } from '@/lib/auth';
import { formatDate } from '@/lib/utils';
import { getGoogleDriveEmbedUrl, getStudentContentWhere } from '@/lib/media';
import {
  MaterialLibraryClient,
  type StudentMaterialItem,
} from '@/components/student/material-library-client';

export const dynamic = 'force-dynamic';

export default async function StudentPptsPage() {
  const session = await getPortalSession('student');
  const user = (session?.user as any) || {};

  const whereClause = user.id ? await getStudentContentWhere(user.id) : { isPublished: true };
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
