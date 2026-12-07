import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { slugify } from '@/lib/utils';

async function checkAdmin() {
  const session = await getServerSession(authOptions);
  const user = session?.user as any;
  if (!user || (user.role !== 'ADMIN' && user.role !== 'TEACHER')) {
    return null;
  }
  return user;
}

function serializeCourse(course: any) {
  return {
    id: course.id,
    name: course.name,
    slug: course.slug,
    category: course.category,
    description: course.description,
    duration: course.duration,
    totalChapters: course.totalChapters ?? 0,
    isActive: course.isActive,
    featured: course.featured,
    price: course.price != null ? Number(course.price) : null,
    createdAt: course.createdAt instanceof Date ? course.createdAt.toISOString() : course.createdAt,
    _count: course._count || { batches: 0, enrollments: 0 },
  };
}

export async function GET() {
  const admin = await checkAdmin();
  if (!admin) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const courses = await prisma.course.findMany({
    include: { _count: { select: { batches: true, enrollments: true } } },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json(courses.map(serializeCourse));
}

export async function POST(req: Request) {
  const admin = await checkAdmin();
  if (!admin) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const {
      name,
      category,
      description,
      duration,
      totalChapters,
      price,
      isActive = true,
      featured = false,
    } = body;

    if (!name || !category) {
      return NextResponse.json({ message: 'Course name and category are required' }, { status: 400 });
    }

    const baseSlug = slugify(String(name).trim()) || `course-${Date.now()}`;
    const existing = await prisma.course.findUnique({ where: { slug: baseSlug } });
    const uniqueSlug = existing ? `${baseSlug}-${Date.now().toString().slice(-5)}` : baseSlug;

    const course = await prisma.course.create({
      data: {
        name: String(name).trim(),
        slug: uniqueSlug,
        category,
        description: description ? String(description).trim() : null,
        duration: duration ? String(duration).trim() : null,
        totalChapters: totalChapters !== undefined && totalChapters !== '' ? Number(totalChapters) : 0,
        price: price !== undefined && price !== '' && price !== null ? Number(price) : null,
        isActive: Boolean(isActive),
        featured: Boolean(featured),
      },
      include: { _count: { select: { batches: true, enrollments: true } } },
    });

    return NextResponse.json({ success: true, course: serializeCourse(course) }, { status: 201 });
  } catch (error) {
    console.error('Create course error:', error);
    return NextResponse.json({ message: 'Failed to create course' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const admin = await checkAdmin();
  if (!admin) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { id, name, category, description, duration, totalChapters, price, isActive, featured } = body;

    if (!id) {
      return NextResponse.json({ message: 'Course ID is required' }, { status: 400 });
    }

    const updated = await prisma.course.update({
      where: { id },
      data: {
        name: name !== undefined ? String(name).trim() : undefined,
        category: category || undefined,
        description: description !== undefined ? (description ? String(description).trim() : null) : undefined,
        duration: duration !== undefined ? (duration ? String(duration).trim() : null) : undefined,
        totalChapters:
          totalChapters !== undefined && totalChapters !== '' ? Number(totalChapters) : undefined,
        price:
          price !== undefined
            ? price === '' || price === null
              ? null
              : Number(price)
            : undefined,
        isActive: typeof isActive === 'boolean' ? isActive : undefined,
        featured: typeof featured === 'boolean' ? featured : undefined,
      },
      include: { _count: { select: { batches: true, enrollments: true } } },
    });

    return NextResponse.json({ success: true, course: serializeCourse(updated) });
  } catch (error) {
    console.error('Update course error:', error);
    return NextResponse.json({ message: 'Failed to update course' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const admin = await checkAdmin();
  if (!admin) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id } = await req.json();
    if (!id) {
      return NextResponse.json({ message: 'Course ID is required' }, { status: 400 });
    }

    const counts = await prisma.course.findUnique({
      where: { id },
      include: { _count: { select: { batches: true, enrollments: true } } },
    });

    if (!counts) {
      return NextResponse.json({ message: 'Course not found' }, { status: 404 });
    }

    if (counts._count.batches > 0 || counts._count.enrollments > 0) {
      return NextResponse.json(
        { message: 'Cannot delete a course with existing batches or enrollments. Mark it inactive instead.' },
        { status: 400 }
      );
    }

    await prisma.course.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete course error:', error);
    return NextResponse.json({ message: 'Failed to delete course' }, { status: 500 });
  }
}
