import { prisma } from '@/lib/db';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Plus, GraduationCap, ArrowRight } from 'lucide-react';
import Link from 'next/link';

export default async function AdminCoursesPage() {
  const courses = await prisma.course.findMany({
    include: { _count: { select: { batches: true, enrollments: true } } },
    orderBy: { createdAt: 'desc' },
  });

  return (
    <div className="space-y-8 animate-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-navy">Course Management</h1>
          <p className="text-muted-foreground text-sm sm:text-base mt-1">Create and manage Biology courses</p>
        </div>
        <Button>
          <Plus className="h-4 w-4" />
          Add Course
        </Button>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {courses.map((course) => (
          <CourseCard key={course.id} course={course} />
        ))}
        {courses.length === 0 && (
          <div className="sm:col-span-2 lg:col-span-3 card p-12 text-center">
            <div className="w-14 h-14 rounded-2xl bg-primary-light text-primary flex items-center justify-center mx-auto mb-4">
              <GraduationCap className="h-7 w-7" />
            </div>
            <h3 className="font-heading font-bold text-navy text-lg mb-2">No courses found</h3>
            <p className="text-muted-foreground text-sm">Create your first course to get started.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function CourseCard({ course }: any) {
  return (
    <Card className="p-6 flex flex-col justify-between hover:-translate-y-0.5 group">
      <div>
        <div className="flex items-start justify-between mb-4">
          <span className="text-xs font-bold uppercase tracking-wider text-primary bg-primary-light px-3 py-1 rounded-full border border-primary/15">
            {course.category}
          </span>
          <Link
            href={`/dashboard/admin/courses/${course.id}`}
            className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
          >
            Manage <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <h3 className="font-heading font-bold text-navy text-lg mb-2">{course.name}</h3>
        <p className="text-muted-foreground text-sm mb-5 leading-relaxed">{course.description}</p>
        <div className="grid grid-cols-2 gap-3 mb-5 p-3.5 rounded-xl bg-background border border-border/60">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Batches</div>
            <div className="text-lg font-heading font-extrabold text-navy tabular-nums">{course._count.batches}</div>
          </div>
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Enrollments</div>
            <div className="text-lg font-heading font-extrabold text-navy tabular-nums">{course._count.enrollments}</div>
          </div>
        </div>
      </div>
      <div className="pt-4 border-t border-border/70">
        <div className="text-xl font-heading font-extrabold text-navy tabular-nums">
          {course.price ? `₹${course.price}` : 'Free'}
        </div>
      </div>
    </Card>
  );
}
