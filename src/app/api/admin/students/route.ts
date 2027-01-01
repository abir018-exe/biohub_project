import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getPortalSession } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { hashPassword } from '@/lib/hash';
import { syncStudentBatchFees } from '@/lib/fees';
import { ENROLLED_STUDENT_WHERE } from '@/lib/admin-helpers';

function revalidateAdminUserPaths() {
  revalidatePath('/dashboard/admin');
  revalidatePath('/dashboard/admin/students');
  revalidatePath('/dashboard/admin/users');
  revalidatePath('/dashboard/admin/fees');
  revalidatePath('/dashboard/admin/attendance');
  revalidatePath('/dashboard/student');
  revalidatePath('/dashboard/student/courses');
  revalidatePath('/enrolled-students');
}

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
  const scope = searchParams.get('scope'); // 'all' -> every signed-up user; default -> batch-enrolled students only

  const searchFilter = query
    ? [
        { name: { contains: query, mode: 'insensitive' as const } },
        { email: { contains: query, mode: 'insensitive' as const } },
        { phone: { contains: query, mode: 'insensitive' as const } },
      ]
    : null;

  const where =
    scope === 'all'
      ? {
          role: 'STUDENT' as const,
          ...(searchFilter ? { OR: searchFilter } : {}),
        }
      : searchFilter
        ? {
            role: 'STUDENT' as const,
            AND: [{ OR: ENROLLED_STUDENT_WHERE.OR }, { OR: searchFilter }],
          }
        : ENROLLED_STUDENT_WHERE;

  const students = await prisma.user.findMany({
    where,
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
    const {
      studentId,
      isApproved,
      isActive,
      batchId,
      unenroll,
      replaceBatches,
      approveAllPending,
      rejectRequestBatchId,
    } = body;

    if (!studentId) {
      return NextResponse.json({ message: 'Student ID is required' }, { status: 400 });
    }

    if (typeof rejectRequestBatchId === 'string' && rejectRequestBatchId.trim()) {
      await prisma.batchJoinRequest.updateMany({
        where: {
          userId: studentId,
          batchId: rejectRequestBatchId.trim(),
          status: 'PENDING',
        },
        data: { status: 'REJECTED', updatedAt: new Date() },
      });
      revalidateAdminUserPaths();
      return NextResponse.json({ success: true });
    }

    const dataToUpdate: any = {};
    if (typeof isApproved === 'boolean') dataToUpdate.isApproved = isApproved;
    if (typeof isActive === 'boolean') dataToUpdate.isActive = isActive;

    const isUnenrolling = unenroll === true || batchId === null || batchId === '';
    let targetBatchIds: string[] = [];

    if (isUnenrolling && (unenroll === true || 'batchId' in body)) {
      dataToUpdate.preferredBatchId = null;
    } else if (approveAllPending === true) {
      const pendingRequests = await prisma.batchJoinRequest.findMany({
        where: { userId: studentId, status: 'PENDING' },
        orderBy: { updatedAt: 'desc' },
        select: { batchId: true },
      });
      targetBatchIds = pendingRequests.map((r) => r.batchId);
      dataToUpdate.isApproved = true;
      if (targetBatchIds[0]) {
        dataToUpdate.preferredBatchId = targetBatchIds[0];
      }
    } else if (typeof batchId === 'string' && batchId.trim()) {
      const trimmed = batchId.trim();
      dataToUpdate.preferredBatchId = trimmed;
      targetBatchIds = [trimmed];
      if (typeof isApproved !== 'boolean') {
        dataToUpdate.isApproved = true;
      }
    } else if (isApproved === true) {
      // Automatically join every pending requested batch when admin approves the user
      const pendingRequests = await prisma.batchJoinRequest.findMany({
        where: { userId: studentId, status: 'PENDING' },
        orderBy: { updatedAt: 'desc' },
        select: { batchId: true },
      });
      if (pendingRequests.length > 0) {
        targetBatchIds = pendingRequests.map((r) => r.batchId);
        dataToUpdate.preferredBatchId = targetBatchIds[0];
      }
    }

    const updatedUser = await prisma.user.update({
      where: { id: studentId },
      data: dataToUpdate,
    });

    if (isUnenrolling && (unenroll === true || 'batchId' in body)) {
      await prisma.enrollment.updateMany({
        where: { userId: studentId, isActive: true },
        data: { isActive: false },
      });
    } else {
      const effectiveApproved =
        typeof isApproved === 'boolean' ? isApproved : updatedUser.isApproved;
      const fallbackIds =
        targetBatchIds.length > 0
          ? targetBatchIds
          : updatedUser.preferredBatchId
            ? [updatedUser.preferredBatchId]
            : [];

      if (fallbackIds.length > 0 && effectiveApproved) {
        if (replaceBatches === true && fallbackIds.length === 1) {
          await prisma.enrollment.updateMany({
            where: { userId: studentId, batchId: { not: fallbackIds[0] }, isActive: true },
            data: { isActive: false },
          });
        }

        const approvedBatchNames: string[] = [];
        let approvedRequestCount = 0;

        for (const tBatchId of fallbackIds) {
          const batch = await prisma.batch.findUnique({ where: { id: tBatchId } });
          if (!batch) continue;

          await prisma.enrollment.upsert({
            where: {
              userId_batchId: {
                userId: studentId,
                batchId: tBatchId,
              },
            },
            update: {
              isActive: true,
              ...(batch.courseId ? { courseId: batch.courseId } : {}),
            },
            create: {
              userId: studentId,
              batchId: tBatchId,
              courseId: batch.courseId ?? null,
              isActive: true,
            },
          });

          const reqUpdate = await prisma.batchJoinRequest.updateMany({
            where: {
              userId: studentId,
              batchId: tBatchId,
              status: 'PENDING',
            },
            data: { status: 'APPROVED', updatedAt: new Date() },
          });

          if (reqUpdate.count > 0) {
            approvedRequestCount += reqUpdate.count;
            approvedBatchNames.push(batch.name);
          }
        }

        if (approvedRequestCount > 0 && approvedBatchNames.length > 0) {
          await prisma.notification.create({
            data: {
              userId: studentId,
              batchId: fallbackIds[0],
              title: 'Batch Request Approved',
              message:
                approvedBatchNames.length === 1
                  ? `Your request to join "${approvedBatchNames[0]}" has been approved by Admin. Welcome to your batch!`
                  : `Your requests to join ${approvedBatchNames.map((n) => `"${n}"`).join(', ')} have been approved by Admin.`,
              type: 'SUCCESS',
            },
          });
        }
      }

      if (fallbackIds.length > 0 || effectiveApproved) {
        await syncStudentBatchFees(studentId);
      }
    }

    revalidateAdminUserPaths();
    return NextResponse.json({
      success: true,
      user: updatedUser,
      enrolledBatchIds: targetBatchIds,
    });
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

    if (!batchId || typeof batchId !== 'string' || !batchId.trim()) {
      return NextResponse.json(
        { message: 'Please select a specific batch to enroll this student' },
        { status: 400 }
      );
    }

    const batch = await prisma.batch.findUnique({ where: { id: batchId.trim() } });
    if (!batch) {
      return NextResponse.json({ message: 'Selected batch not found' }, { status: 404 });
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
        preferredBatchId: batch.id,
        address,
        password: hashedPassword,
        role: 'STUDENT',
        isApproved,
        isActive: true,
      },
    });

    if (batch.courseId) {
      await prisma.enrollment.create({
        data: {
          userId: user.id,
          batchId: batch.id,
          courseId: batch.courseId,
          isActive: true,
        },
      });
    }
    await syncStudentBatchFees(user.id);

    revalidateAdminUserPaths();
    return NextResponse.json({ success: true, user }, { status: 201 });
  } catch (error) {
    console.error('Create student error:', error);
    return NextResponse.json({ message: 'Failed to create student' }, { status: 500 });
  }
}
