import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { getPortalSession } from '@/lib/auth';
import { isStudentProfileComplete } from '@/lib/student-profile';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const session = await getPortalSession('student');
    const sessionUser = session?.user as any;

    if (!sessionUser?.id || sessionUser.role !== 'STUDENT') {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const batchId = typeof body?.batchId === 'string' ? body.batchId.trim() : '';

    if (!batchId) {
      return NextResponse.json({ message: 'Batch ID is required' }, { status: 400 });
    }

    const dbUser = await prisma.user.findUnique({
      where: { id: sessionUser.id },
      select: {
        id: true,
        name: true,
        phone: true,
        dateOfBirth: true,
        guardianName: true,
        guardianPhone: true,
        academicCategory: true,
        preferredMode: true,
        preferredBatchId: true,
        address: true,
        isActive: true,
        enrollments: {
          where: { isActive: true },
          select: { batchId: true },
        },
      },
    });

    if (!dbUser || !dbUser.isActive) {
      return NextResponse.json({ message: 'Student account is inactive' }, { status: 403 });
    }

    if (!isStudentProfileComplete(dbUser)) {
      return NextResponse.json(
        {
          code: 'PROFILE_INCOMPLETE',
          message: 'Please complete your student profile before requesting to join any batch.',
        },
        { status: 403 }
      );
    }

    const batch = await prisma.batch.findUnique({
      where: { id: batchId },
      select: { id: true, name: true, isActive: true },
    });

    if (!batch || !batch.isActive) {
      return NextResponse.json({ message: 'Selected batch is not available' }, { status: 404 });
    }

    const alreadyJoined =
      dbUser.preferredBatchId === batch.id ||
      dbUser.enrollments.some((e) => e.batchId === batch.id);

    if (alreadyJoined) {
      return NextResponse.json({
        success: true,
        alreadyJoined: true,
        pendingApproval: false,
        batchId: batch.id,
        batchName: batch.name,
        message: `You are already enrolled in "${batch.name}".`,
      });
    }

    // Create or reopen a pending approval request — do NOT directly enroll the user
    await prisma.batchJoinRequest.upsert({
      where: {
        userId_batchId: {
          userId: dbUser.id,
          batchId: batch.id,
        },
      },
      update: {
        status: 'PENDING',
        updatedAt: new Date(),
      },
      create: {
        userId: dbUser.id,
        batchId: batch.id,
        status: 'PENDING',
      },
    });

    revalidatePath('/dashboard/admin');
    revalidatePath('/dashboard/admin/users');
    revalidatePath('/dashboard/student/courses');

    return NextResponse.json({
      success: true,
      pendingApproval: true,
      batchId: batch.id,
      batchName: batch.name,
      message: `Join request sent for "${batch.name}". You will automatically join once the Admin approves.`,
    });
  } catch (error) {
    console.error('Join batch request error:', error);
    return NextResponse.json({ message: 'Failed to submit batch join request' }, { status: 500 });
  }
}
