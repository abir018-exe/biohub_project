import { prisma } from '@/lib/db';
import { getPortalSession } from '@/lib/auth';
import { Card } from '@/components/ui/card';
import { GraduationCap, Play, Users, Clock, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { AvailableBatches } from '@/components/student/available-batches';

export const dynamic = 'force-dynamic';

export default async function StudentCoursesPage() {
  const session = await getPortalSession('student');
  const user = (session?.user as any) || {};

  const [enrollments, activeBatches, dbUser, pendingRequests] = await Promise.all([
    prisma.enrollment.findMany({
      where: { userId: user.id, isActive: true },
      include: { batch: true, course: true },
      orderBy: { enrolledAt: 'desc' },
    }),
    prisma.batch.findMany({
      where: { isActive: true },
      include: { course: true },
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    }),
    user.id
      ? prisma.user.findUnique({
          where: { id: user.id },
          select: { preferredBatchId: true },
        })
      : Promise.resolve(null),
    user.id
      ? prisma.batchJoinRequest.findMany({
          where: { userId: user.id, status: 'PENDING' },
          select: { batchId: true },
        })
      : Promise.resolve([]),
  ]);

  const joinedBatchIds = Array.from(
    new Set([
      ...enrollments.map((e) => e.batchId),
      ...(dbUser?.preferredBatchId ? [dbUser.preferredBatchId] : []),
    ])
  );
  const pendingBatchIds = pendingRequests
    .map((r) => r.batchId)
    .filter((id) => !joinedBatchIds.includes(id));

  const joinableBatches = activeBatches.map((b) => ({
    id: b.id,
    name: b.name,
    code: b.code,
    category: b.category,
    mode: b.mode,
    description: b.description,
    location: b.location,
    courseName: b.course?.name || null,
  }));

  return (
    <div className="space-y-8 animate-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-navy">My Courses</h1>
          <p className="text-muted-foreground text-sm sm:text-base mt-1">
            Your enrolled Biology courses and batches
          </p>
        </div>
        <Link
          href="/courses"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
        >
          <span>Browse all courses</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {enrollments.map((e) => (
          <CourseCard key={e.id} enrollment={e} />
        ))}
        {enrollments.length === 0 && (
          <div className="md:col-span-2 lg:col-span-3 card p-12 text-center">
            <div className="w-14 h-14 rounded-2xl bg-primary-light text-primary flex items-center justify-center mx-auto mb-4">
              <GraduationCap className="h-7 w-7" />
            </div>
            <h3 className="font-heading font-bold text-navy text-lg mb-2">No courses enrolled yet</h3>
            <p className="text-muted-foreground text-sm max-w-md mx-auto">
              Choose an available batch below or wait for your selected batch to be activated.
            </p>
          </div>
        )}
      </div>

      <AvailableBatches
        batches={joinableBatches}
        joinedBatchIds={joinedBatchIds}
        pendingBatchIds={pendingBatchIds}
      />
    </div>
  );
}

function CourseCard({ enrollment }: { enrollment: any }) {
  const batch = enrollment.batch;
  const course = enrollment.course;
  const category = (course?.category || batch?.category || 'COURSE') as string;
  const title = course?.name || batch?.name || 'Enrolled Batch';
  const description = course?.description || batch?.description || '';
  const isNeet = category.includes('NEET');

  return (
    <Card className="p-6 flex flex-col justify-between hover:-translate-y-0.5 group">
      <div>
        <div className="flex items-start justify-between gap-2 mb-4">
          <span
            className={`text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full ${
              isNeet
                ? 'bg-cyan-light text-navy border border-cyan/30'
                : 'bg-primary-light text-primary border border-primary/15'
            }`}
          >
            {category.replace(/_/g, ' ')}
          </span>
          <span
            className={`text-xs font-bold px-3 py-1 rounded-full ${
              batch.mode === 'ONLINE'
                ? 'bg-navy text-lime'
                : 'bg-accent-light text-navy border border-accent'
            }`}
          >
            {batch.mode}
          </span>
        </div>

        <h3 className="font-heading font-bold text-navy text-lg mb-2 group-hover:text-primary transition-colors">
          {title}
        </h3>
        {description && (
          <p className="text-muted-foreground text-sm leading-relaxed mb-5">{description}</p>
        )}

        <div className="space-y-2.5 mb-6 p-3.5 rounded-xl bg-background border border-border/60">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm text-foreground">
            <Users className="h-4 w-4 text-primary shrink-0" />
            <span className="font-medium truncate">{batch.name}</span>
          </div>
          {course?.duration && (
            <div className="flex items-center gap-2.5 text-xs sm:text-sm text-muted-foreground">
              <Clock className="h-4 w-4 text-primary shrink-0" />
              <span>{course.duration}</span>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 pt-2">
        <Link
          href="/dashboard/student/videos"
          className="flex items-center justify-center py-2.5 px-3 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-primary-hover transition-colors shadow-sm"
        >
          <Play className="h-4 w-4 mr-1.5" /> Videos
        </Link>
        <Link
          href="/dashboard/student/study-materials"
          className="flex items-center justify-center py-2.5 px-3 rounded-xl border border-border bg-white text-sm font-semibold text-navy hover:bg-primary-light hover:text-primary hover:border-primary/30 transition-colors"
        >
          <GraduationCap className="h-4 w-4 mr-1.5" /> Materials
        </Link>
      </div>
    </Card>
  );
}
