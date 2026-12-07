import { prisma } from '@/lib/db';
import { CoursesClient } from './courses-client';

export const dynamic = 'force-dynamic';

export default async function AdminCoursesPage() {
  const courses = await prisma.course.findMany({
    include: { _count: { select: { batches: true, enrollments: true } } },
    orderBy: { createdAt: 'desc' },
  });

  const serializedCourses = courses.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    category: c.category,
    description: c.description,
    duration: c.duration,
    totalChapters: c.totalChapters ?? 0,
    isActive: c.isActive,
    featured: c.featured,
    price: c.price != null ? Number(c.price) : null,
    createdAt: c.createdAt.toISOString(),
    _count: c._count,
  }));

  return <CoursesClient initialCourses={serializedCourses} />;
}
