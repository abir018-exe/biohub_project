import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { getPortalSession } from '@/lib/auth';
import { isStudentProfileComplete } from '@/lib/student-profile';
import { syncStudentBatchFees } from '@/lib/fees';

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
        address: true,
        isActive: true,
      },
    });

    if (!dbUser || !dbUser.isActive) {
      return NextResponse.json({ message: 'Student account is inactive' }, { status: 403 });
    }

    if (!isStudentProfileComplete(dbUser)) {
      return NextResponse.json(
        {
          code: 'PROFILE_INCOMPLETE',
          message: 'Please complete your student profile before joining or buying a batch.',
        },
        { status: 403 }
      );
    }

    const batch = await prisma.batch.findUnique({
      where: { id: batchId },
      include: { course: true },
    });

    if (!batch || !batch.isActive) {
      return NextResponse.json({ message: 'Selected batch is not available' }, { status: 404 });
    }

    await prisma.user.update({
      where: { id: dbUser.id },
      data: { preferredBatchId: batch.id },
    });

    if (batch.courseId) {
      await prisma.enrollment.upsert({
        where: {
          userId_batchId: {
            userId: dbUser.id,
            batchId: batch.id,
          },
        },
        update: {
          courseId: batch.courseId,
          isActive: true,
        },
        create: {
          userId: dbUser.id,
          batchId: batch.id,
          courseId: batch.courseId,
          isActive: true,
        },
      });
    }

    await syncStudentBatchFees(dbUser.id);

    revalidatePath('/enrolled-students');
    revalidatePath('/dashboard/admin');
    revalidatePath('/dashboard/admin/students');
    revalidatePath('/dashboard/admin/users');
    const hasFee = Number(batch.fee ?? batch.course?.price ?? 0) > 0;

    return NextResponse.json({
      success: true,
      batchName: batch.name,
      hasFee,
      redirectTo: hasFee ? '/dashboard/student/fees' : '/dashboard/student/courses',
    });
  } catch (error) {
    console.error('Join batch error:', error);
    return NextResponse.json({ message: 'Failed to join batch' }, { status: 500 });
  }
}
