import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import * as z from 'zod';
import { getPortalSession } from '@/lib/auth';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

const topperSchema = z.object({
  studentName: z.string().trim().min(2, 'Student name is required'),
  classLevel: z.enum(['CLASS_9', 'CLASS_10', 'CLASS_11', 'CLASS_12']),
  academicYear: z.string().trim().min(2, 'Academic year is required').default('2025-26'),
  rank: z.coerce.number().int().min(1).max(100).default(1),
  score: z.string().trim().min(1, 'Score or percentage is required'),
  schoolOrNote: z.string().trim().optional().nullable(),
  photoUrl: z.string().trim().optional().nullable(),
  isPublished: z.boolean().optional().default(true),
});

async function checkAdmin() {
  const session = await getPortalSession('admin');
  const user = session?.user as any;
  if (!user || (user.role !== 'ADMIN' && user.role !== 'TEACHER')) {
    return null;
  }
  return user;
}

export async function GET() {
  const admin = await checkAdmin();
  if (!admin) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const toppers = await prisma.annualTopper.findMany({
    orderBy: [{ classLevel: 'asc' }, { rank: 'asc' }, { updatedAt: 'desc' }],
  });

  return NextResponse.json(toppers);
}

export async function POST(req: Request) {
  const admin = await checkAdmin();
  if (!admin) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = topperSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { message: parsed.error.issues[0]?.message || 'Invalid topper details' },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const created = await prisma.annualTopper.create({
      data: {
        studentName: d.studentName,
        classLevel: d.classLevel,
        academicYear: d.academicYear,
        rank: d.rank,
        score: d.score,
        schoolOrNote: d.schoolOrNote || null,
        photoUrl: d.photoUrl || null,
        isPublished: d.isPublished,
      },
    });

    revalidatePath('/');
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    console.error('Create annual topper error:', error);
    return NextResponse.json({ message: 'Failed to create topper' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const admin = await checkAdmin();
  if (!admin) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const id = typeof body?.id === 'string' ? body.id.trim() : '';
    if (!id) {
      return NextResponse.json({ message: 'Topper ID is required' }, { status: 400 });
    }

    // Allow quick publish toggle without resending every field
    if (typeof body.isPublished === 'boolean' && Object.keys(body).length === 2) {
      const updated = await prisma.annualTopper.update({
        where: { id },
        data: { isPublished: body.isPublished },
      });
      revalidatePath('/');
      return NextResponse.json(updated);
    }

    const parsed = topperSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { message: parsed.error.issues[0]?.message || 'Invalid topper details' },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const updated = await prisma.annualTopper.update({
      where: { id },
      data: {
        studentName: d.studentName,
        classLevel: d.classLevel,
        academicYear: d.academicYear,
        rank: d.rank,
        score: d.score,
        schoolOrNote: d.schoolOrNote || null,
        photoUrl: d.photoUrl || null,
        isPublished: d.isPublished,
      },
    });

    revalidatePath('/');
    return NextResponse.json(updated);
  } catch (error) {
    console.error('Update annual topper error:', error);
    return NextResponse.json({ message: 'Failed to update topper' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const admin = await checkAdmin();
  if (!admin) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    let id = searchParams.get('id') || '';

    if (!id) {
      const body = await req.json().catch(() => null);
      id = typeof body?.id === 'string' ? body.id.trim() : '';
    }

    if (!id) {
      return NextResponse.json({ message: 'Topper ID is required' }, { status: 400 });
    }

    await prisma.annualTopper.delete({ where: { id } });
    revalidatePath('/');
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete annual topper error:', error);
    return NextResponse.json({ message: 'Failed to delete topper' }, { status: 500 });
  }
}
