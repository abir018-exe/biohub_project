import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getPortalSession } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { hashPassword } from '@/lib/hash';
import { syncStudentBatchFees } from '@/lib/fees';

async function checkAdmin() {
  const session = await getPortalSession('admin');
  const user = session?.user as any;
  if (!user || (user.role !== 'ADMIN' && user.role !== 'TEACHER')) {
    return null;
  }
  return user;
}

export async function GET(req: Request) {
  const admin = await checkAdmin();
  if (!admin) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const query = searchParams.get('q') || '';

  const students = await prisma.user.findMany({
    where: {
      role: 'STUDENT',
      OR: query
        ? [
            { name: { contains: query, mode: 'insensitive' } },
            { email: { contains: query, mode: 'insensitive' } },
            { phone: { contains: query, mode: 'insensitive' } },
          ]
        : undefined,
    },
    orderBy: { createdAt: 'desc' },
    include: {
      preferredBatch: true,
      enrollments: { include: { batch: true, course: true } },
      feePayments: { include: { batch: true }, orderBy: { installmentNo: 'asc' } },
      studentProfile: true,
      _count: { select: { attendances: true, feePayments: true, testAttempts: true } },
    },
  });

  return NextResponse.json(students);
}

export async function PATCH(req: Request) {
  const admin = await checkAdmin();
  if (!admin) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { studentId, isApproved, isActive, batchId } = body;

    if (!studentId) {
      return NextResponse.json({ message: 'Student ID is required' }, { status: 400 });
    }

    const dataToUpdate: any = {};
    if (typeof isApproved === 'boolean') dataToUpdate.isApproved = isApproved;
    if (typeof isActive === 'boolean') dataToUpdate.isActive = isActive;
    if (batchId) dataToUpdate.preferredBatchId = batchId;

    const updatedUser = await prisma.user.update({
      where: { id: studentId },
      data: dataToUpdate,
    });

    // If approved (either newly or previously), ensure an Enrollment record exists for batchId or preferredBatchId
    const effectiveApproved =
      typeof isApproved === 'boolean' ? isApproved : updatedUser.isApproved;
    const targetBatchId = batchId || updatedUser.preferredBatchId;
    if (targetBatchId && effectiveApproved) {
      if (batchId) {
        await prisma.enrollment.updateMany({
          where: { userId: studentId, batchId: { not: batchId }, isActive: true },
          data: { isActive: false },
        });
      }
      const batch = await prisma.batch.findUnique({ where: { id: targetBatchId } });
      if (batch?.courseId) {
        await prisma.enrollment.upsert({
          where: {
            userId_batchId: {
              userId: studentId,
              batchId: targetBatchId,
            },
          },
          update: { isActive: true },
          create: {
            userId: studentId,
            batchId: targetBatchId,
            courseId: batch.courseId,
            isActive: true,
          },
        });
      }
    }

    if (targetBatchId || effectiveApproved) {
      await syncStudentBatchFees(studentId);
    }

    return NextResponse.json({ success: true, user: updatedUser });
  } catch (error) {
    console.error('Update student error:', error);
    return NextResponse.json({ message: 'Failed to update student' }, { status: 500 });
  }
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
      email,
      phone,
      guardianName,
      guardianPhone,
      academicCategory,
      preferredMode,
      batchId,
      address,
      password,
      isApproved = true,
    } = body;

    if (!email || !password || !name) {
      return NextResponse.json({ message: 'Missing required fields' }, { status: 400 });
    }

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return NextResponse.json({ message: 'Email already registered' }, { status: 409 });
    }

    const hashedPassword = await hashPassword(password);

    const user = await prisma.user.create({
      data: {
        name,
        email,
        phone,
        guardianName,
        guardianPhone,
        academicCategory: academicCategory || undefined,
        preferredMode: preferredMode || undefined,
        preferredBatchId: batchId || undefined,
        address,
        password: hashedPassword,
        role: 'STUDENT',
        isApproved,
        isActive: true,
      },
    });

    if (batchId) {
      const batch = await prisma.batch.findUnique({ where: { id: batchId } });
      if (batch?.courseId) {
        await prisma.enrollment.create({
          data: {
            userId: user.id,
            batchId: batchId,
            courseId: batch.courseId,
            isActive: true,
          },
        });
      }
      await syncStudentBatchFees(user.id);
    }

    revalidatePath('/enrolled-students');
    return NextResponse.json({ success: true, user }, { status: 201 });
  } catch (error) {
    console.error('Create student error:', error);
    return NextResponse.json({ message: 'Failed to create student' }, { status: 500 });
  }
}
