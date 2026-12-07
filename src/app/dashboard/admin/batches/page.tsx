import { prisma } from '@/lib/db';
import { BatchesClient } from './batches-client';

export const dynamic = 'force-dynamic';

export default async function AdminBatchesPage({
  searchParams,
}: {
  searchParams?: { courseId?: string };
}) {
  const [batches, courses] = await Promise.all([
    prisma.batch.findMany({
      include: { _count: { select: { enrollments: true } }, course: true },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.course.findMany({
      where: { isActive: true },
      select: { id: true, name: true, category: true, price: true },
      orderBy: { name: 'asc' },
    }),
  ]);

  const serializedBatches = batches.map((b) => ({
    id: b.id,
    name: b.name,
    code: b.code,
    category: b.category,
    mode: b.mode,
    description: b.description,
    startDate: b.startDate ? b.startDate.toISOString() : null,
    endDate: b.endDate ? b.endDate.toISOString() : null,
    location: b.location,
    roomNumber: b.roomNumber,
    fee: b.fee != null ? Number(b.fee) : null,
    installments: b.installments ?? 1,
    isActive: b.isActive,
    capacity: b.capacity ?? null,
    courseId: b.courseId,
    course: b.course
      ? {
          id: b.course.id,
          name: b.course.name,
          price: b.course.price != null ? Number(b.course.price) : null,
        }
      : null,
    _count: b._count,
  }));

  const serializedCourses = courses.map((c) => ({
    id: c.id,
    name: c.name,
    category: c.category,
    price: c.price != null ? Number(c.price) : null,
  }));

  return (
    <BatchesClient
      initialBatches={serializedBatches}
      courses={serializedCourses}
      initialCourseId={searchParams?.courseId || null}
    />
  );
}
