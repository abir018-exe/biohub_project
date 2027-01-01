import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getPortalSession } from '@/lib/auth';
import { prisma } from '@/lib/db';

function revalidateBatchPaths() {
  revalidatePath('/');
  revalidatePath('/courses');
  revalidatePath('/dashboard/student/courses');
  revalidatePath('/dashboard/admin/batches');
}

async function checkAdmin() {
  const session = await getPortalSession('admin');
  const user = session?.user as any;
  if (!user || (user.role !== 'ADMIN' && user.role !== 'TEACHER')) {
    return null;
  }
  return user;
}

function serializeBatch(batch: any) {
  return {
    id: batch.id,
    name: batch.name,
    code: batch.code,
    category: batch.category,
    mode: batch.mode,
    description: batch.description,
    startDate: batch.startDate instanceof Date ? batch.startDate.toISOString() : batch.startDate,
    endDate: batch.endDate instanceof Date ? batch.endDate.toISOString() : batch.endDate,
    location: batch.location,
    roomNumber: batch.roomNumber,
    fee: batch.fee != null ? Number(batch.fee) : null,
    installments: batch.installments ?? 1,
    isActive: batch.isActive,
    capacity: batch.capacity ?? null,
    courseId: batch.courseId,
    course: batch.course
      ? {
          id: batch.course.id,
          name: batch.course.name,
          price: batch.course.price != null ? Number(batch.course.price) : null,
        }
      : null,
    _count: batch._count || { enrollments: 0 },
  };
}

export async function GET() {
  const admin = await checkAdmin();
  if (!admin) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const batches = await prisma.batch.findMany({
    include: { _count: { select: { enrollments: true } }, course: true },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json(batches.map(serializeBatch));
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
      code,
      category,
      mode = 'ONLINE',
      description,
      courseId,
      fee,
      installments = 1,
      capacity,
      startDate,
      endDate,
      location,
      roomNumber,
      isActive = true,
    } = body;

    if (!name || !category || !mode) {
      return NextResponse.json(
        { message: 'Batch name, category, and mode are required' },
        { status: 400 }
      );
    }

    const generatedCode =
      code && String(code).trim().length > 0
        ? String(code).trim().toUpperCase().replace(/\s+/g, '-')
        : `BIO-${String(category).slice(0, 6)}-${Date.now().toString().slice(-4)}`;

    const duplicate = await prisma.batch.findUnique({ where: { code: generatedCode } });
    if (duplicate) {
      return NextResponse.json(
        { message: `Batch code "${generatedCode}" already exists. Please use a unique code.` },
        { status: 409 }
      );
    }

    const batch = await prisma.batch.create({
      data: {
        name: String(name).trim(),
        code: generatedCode,
        category,
        mode,
        description: description ? String(description).trim() : null,
        courseId: courseId || null,
        fee: fee !== undefined && fee !== '' && fee !== null ? Number(fee) : null,
        installments: Math.max(1, Number(installments) || 1),
        capacity: capacity !== undefined && capacity !== '' && capacity !== null ? Number(capacity) : null,
        startDate: startDate ? new Date(startDate) : null,
        endDate: endDate ? new Date(endDate) : null,
        location: location ? String(location).trim() : null,
        roomNumber: roomNumber ? String(roomNumber).trim() : null,
        isActive: Boolean(isActive),
      },
      include: { _count: { select: { enrollments: true } }, course: true },
    });

    revalidateBatchPaths();
    return NextResponse.json({ success: true, batch: serializeBatch(batch) }, { status: 201 });
  } catch (error) {
    console.error('Create batch error:', error);
    return NextResponse.json({ message: 'Failed to create batch' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const admin = await checkAdmin();
  if (!admin) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const {
      id,
      name,
      category,
      mode,
      description,
      courseId,
      fee,
      installments,
      capacity,
      startDate,
      endDate,
      location,
      roomNumber,
      isActive,
    } = body;

    if (!id) {
      return NextResponse.json({ message: 'Batch ID is required' }, { status: 400 });
    }

    const updated = await prisma.batch.update({
      where: { id },
      data: {
        name: name !== undefined ? String(name).trim() : undefined,
        category: category || undefined,
        mode: mode || undefined,
        description: description !== undefined ? (description ? String(description).trim() : null) : undefined,
        courseId: courseId !== undefined ? courseId || null : undefined,
        fee:
          fee !== undefined
            ? fee === '' || fee === null
              ? null
              : Number(fee)
            : undefined,
        installments:
          installments !== undefined && installments !== ''
            ? Math.max(1, Number(installments) || 1)
            : undefined,
        capacity:
          capacity !== undefined
            ? capacity === '' || capacity === null
              ? null
              : Number(capacity)
            : undefined,
        startDate: startDate !== undefined ? (startDate ? new Date(startDate) : null) : undefined,
        endDate: endDate !== undefined ? (endDate ? new Date(endDate) : null) : undefined,
        location: location !== undefined ? (location ? String(location).trim() : null) : undefined,
        roomNumber: roomNumber !== undefined ? (roomNumber ? String(roomNumber).trim() : null) : undefined,
        isActive: typeof isActive === 'boolean' ? isActive : undefined,
      },
      include: { _count: { select: { enrollments: true } }, course: true },
    });

    revalidateBatchPaths();
    return NextResponse.json({ success: true, batch: serializeBatch(updated) });
  } catch (error) {
    console.error('Update batch error:', error);
    return NextResponse.json({ message: 'Failed to update batch' }, { status: 500 });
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
      return NextResponse.json({ message: 'Batch ID is required' }, { status: 400 });
    }

    const existing = await prisma.batch.findUnique({
      where: { id },
      include: { _count: { select: { enrollments: true, FeePayment: true } } },
    });

    if (!existing) {
      return NextResponse.json({ message: 'Batch not found' }, { status: 404 });
    }

    if (existing._count.enrollments > 0 || existing._count.FeePayment > 0) {
      return NextResponse.json(
        { message: 'Cannot delete a batch with enrollments or fee records. Mark it inactive instead.' },
        { status: 400 }
      );
    }

    await prisma.batch.delete({ where: { id } });
    revalidateBatchPaths();
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete batch error:', error);
    return NextResponse.json({ message: 'Failed to delete batch' }, { status: 500 });
  }
}
