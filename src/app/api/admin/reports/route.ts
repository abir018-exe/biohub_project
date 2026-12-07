import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { serializeReport } from '@/lib/admin-helpers';

async function checkAdmin() {
  const session = await getServerSession(authOptions);
  const user = session?.user as any;
  if (!user || (user.role !== 'ADMIN' && user.role !== 'TEACHER')) {
    return null;
  }
  return user;
}

function autoGrade(avg: number, testsAttempted: number): string {
  if (testsAttempted === 0) return 'N/A';
  if (avg >= 90) return 'A+';
  if (avg >= 80) return 'A';
  if (avg >= 70) return 'B+';
  if (avg >= 60) return 'B';
  if (avg >= 50) return 'C';
  return 'Needs Improvement';
}

export async function GET() {
  const admin = await checkAdmin();
  if (!admin) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });

  const reports = await prisma.studentReport.findMany({
    include: {
      user: { select: { id: true, name: true, email: true, academicCategory: true } },
      batch: { select: { id: true, name: true } },
      generatedBy: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 200,
  });

  return NextResponse.json(reports.map(serializeReport));
}

export async function POST(req: Request) {
  const admin = await checkAdmin();
  if (!admin) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });

  try {
    const body = await req.json();
    const {
      scope = 'STUDENT',
      userId,
      batchId,
      title,
      period,
      grade,
      teacherRemarks,
      isPublished = true,
    } = body;

    if (!title?.trim()) {
      return NextResponse.json({ message: 'Report title is required' }, { status: 400 });
    }

    let targetStudents: Array<{ id: string; preferredBatchId: string | null }> = [];
    if (scope === 'STUDENT') {
      if (!userId) {
        return NextResponse.json({ message: 'Please select a student' }, { status: 400 });
      }
      const s = await prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, preferredBatchId: true },
      });
      if (s) targetStudents = [s];
    } else if (scope === 'BATCH') {
      if (!batchId) {
        return NextResponse.json({ message: 'Please select a batch' }, { status: 400 });
      }
      targetStudents = await prisma.user.findMany({
        where: {
          role: 'STUDENT',
          OR: [
            { preferredBatchId: batchId },
            { enrollments: { some: { batchId, isActive: true } } },
          ],
        },
        select: { id: true, preferredBatchId: true },
      });
    } else {
      targetStudents = await prisma.user.findMany({
        where: { role: 'STUDENT' },
        select: { id: true, preferredBatchId: true },
      });
    }

    if (targetStudents.length === 0) {
      return NextResponse.json({ message: 'No matching students found' }, { status: 400 });
    }

    let createdCount = 0;

    for (const student of targetStudents) {
      const [attendanceRows, attemptRows, feeRows] = await Promise.all([
        prisma.attendance.findMany({
          where: { userId: student.id },
          select: { status: true },
        }),
        prisma.testAttempt.findMany({
          where: { userId: student.id },
          select: { percentage: true },
        }),
        prisma.feePayment.findMany({
          where: { userId: student.id },
          select: { amount: true, status: true },
        }),
      ]);

      const totalClasses = attendanceRows.length;
      const totalPresent = attendanceRows.filter(
        (a) => a.status === 'PRESENT' || a.status === 'LATE'
      ).length;
      const attendanceRate =
        totalClasses > 0 ? Math.round((totalPresent / totalClasses) * 100) : 0;

      const testsAttempted = attemptRows.length;
      const averageScore =
        testsAttempted > 0
          ? Math.round(
              (attemptRows.reduce((sum, a) => sum + Number(a.percentage || 0), 0) /
                testsAttempted) *
                10
            ) / 10
          : 0;

      const totalFeePaid = feeRows
        .filter((f) => f.status === 'PAID')
        .reduce((sum, f) => sum + Number(f.amount || 0), 0);

      const pendingFee = feeRows
        .filter((f) => f.status === 'PENDING' || f.status === 'PARTIAL' || f.status === 'OVERDUE')
        .reduce((sum, f) => sum + Number(f.amount || 0), 0);

      const computedGrade = grade?.trim() || autoGrade(averageScore, testsAttempted);

      await prisma.studentReport.create({
        data: {
          userId: student.id,
          batchId: batchId || student.preferredBatchId || null,
          title: title.trim(),
          period: period?.trim() || null,
          attendanceRate,
          averageScore,
          testsAttempted,
          totalPresent,
          totalClasses,
          totalFeePaid,
          pendingFee,
          grade: computedGrade,
          teacherRemarks: teacherRemarks?.trim() || null,
          isPublished: Boolean(isPublished),
          generatedById: admin.id,
        },
      });

      if (isPublished) {
        await prisma.notification.create({
          data: {
            title: `Progress Report Ready: ${title.trim()}`,
            message: `Your student performance report (${computedGrade}) is now available in your Results panel.`,
            type: 'INFO',
            userId: student.id,
            link: '/dashboard/student/results',
          },
        });
      }

      createdCount++;
    }

    return NextResponse.json({ success: true, count: createdCount }, { status: 201 });
  } catch (error: any) {
    console.error('Admin reports POST error:', error);
    return NextResponse.json(
      { message: error?.message || 'Failed to generate reports' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  const admin = await checkAdmin();
  if (!admin) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });

  try {
    const { id, title, period, grade, teacherRemarks, isPublished } = await req.json();
    if (!id) return NextResponse.json({ message: 'Missing report id' }, { status: 400 });

    await prisma.studentReport.update({
      where: { id },
      data: {
        ...(title !== undefined ? { title: title.trim() } : {}),
        ...(period !== undefined ? { period: period?.trim() || null } : {}),
        ...(grade !== undefined ? { grade: grade?.trim() || null } : {}),
        ...(teacherRemarks !== undefined ? { teacherRemarks: teacherRemarks?.trim() || null } : {}),
        ...(isPublished !== undefined ? { isPublished: Boolean(isPublished) } : {}),
      },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Admin reports PATCH error:', error);
    return NextResponse.json({ message: error?.message || 'Update failed' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const admin = await checkAdmin();
  if (!admin) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ message: 'Missing id' }, { status: 400 });

    await prisma.studentReport.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Admin reports DELETE error:', error);
    return NextResponse.json({ message: error?.message || 'Delete failed' }, { status: 500 });
  }
}
