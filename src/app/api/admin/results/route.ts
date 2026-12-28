import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getPortalSession } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { recalculateRanksForTest, serializeAttempt } from '@/lib/admin-helpers';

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
  if (!admin) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });

  const attempts = await prisma.testAttempt.findMany({
    include: {
      user: { select: { id: true, name: true, email: true, academicCategory: true } },
      test: {
        select: {
          id: true,
          title: true,
          testMode: true,
          totalMarks: true,
          category: true,
          batch: { select: { id: true, name: true } },
        },
      },
      answers: {
        include: {
          question: {
            select: { id: true, questionType: true, question: true, marks: true, correctAnswer: true },
          },
        },
        orderBy: { question: { order: 'asc' } },
      },
    },
    orderBy: [{ submittedAt: 'desc' }, { startedAt: 'desc' }],
    take: 200,
  });

  const serialized = await Promise.all(attempts.map(serializeAttempt));
  return NextResponse.json(serialized);
}

export async function POST(req: Request) {
  const admin = await checkAdmin();
  if (!admin) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });

  try {
    const body = await req.json();

    if (body.action === 'RECALCULATE_RANKS' && body.testId) {
      await recalculateRanksForTest(body.testId);
      return NextResponse.json({ success: true });
    }

    // Create / record offline exam result(s)
    let targetTestId: string = body.testId || '';
    let testTotalMarks = Number(body.totalMarks) || 100;

    if (!targetTestId) {
      if (!body.newExamTitle?.trim()) {
        return NextResponse.json(
          { message: 'Please choose an exam or enter an offline exam title.' },
          { status: 400 }
        );
      }

      const offlineExam = await prisma.mockTest.create({
        data: {
          title: body.newExamTitle.trim(),
          description: body.description?.trim() || 'Offline Examination',
          category: body.category || 'NEET_UG',
          batchId: body.batchId || null,
          totalQuestions: Number(body.totalQuestions) || 0,
          totalMarks: testTotalMarks,
          duration: Number(body.duration) || 60,
          passMarks: body.passMarks ? Number(body.passMarks) : Math.round(testTotalMarks * 0.4),
          testMode: 'OFFLINE',
          isPublished: true,
          createdById: admin.id,
        },
      });
      targetTestId = offlineExam.id;
    } else {
      const existingTest = await prisma.mockTest.findUnique({ where: { id: targetTestId } });
      if (!existingTest) {
        return NextResponse.json({ message: 'Selected exam not found' }, { status: 404 });
      }
      testTotalMarks = existingTest.totalMarks || testTotalMarks;
    }

    const rawEntries: Array<{ userId: string; score: number; remarks?: string }> = Array.isArray(body.entries)
      ? body.entries
      : body.userId
      ? [{ userId: body.userId, score: Number(body.score), remarks: body.remarks }]
      : [];

    if (rawEntries.length === 0) {
      return NextResponse.json({ message: 'No student scores provided' }, { status: 400 });
    }

    const now = new Date();
    for (const entry of rawEntries) {
      if (!entry.userId || entry.score === undefined || Number.isNaN(Number(entry.score))) continue;
      const numericScore = Math.max(0, Number(entry.score));
      const pct = testTotalMarks > 0 ? (numericScore / testTotalMarks) * 100 : 0;

      await prisma.testAttempt.create({
        data: {
          userId: entry.userId,
          testId: targetTestId,
          score: numericScore,
          totalMarks: testTotalMarks,
          percentage: pct,
          remarks: entry.remarks?.trim() || null,
          submittedAt: now,
        },
      });
    }

    await recalculateRanksForTest(targetTestId);

    const createdExam = await prisma.mockTest.findUnique({
      where: { id: targetTestId },
      select: { id: true, title: true, testMode: true, totalMarks: true, category: true },
    });

    return NextResponse.json({ success: true, test: createdExam }, { status: 201 });
  } catch (error: any) {
    console.error('Admin results POST error:', error);
    return NextResponse.json({ message: error?.message || 'Failed to save results' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const admin = await checkAdmin();
  if (!admin) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });

  try {
    const body = await req.json();
    const { attemptId, answerGrades, score, rank, remarks } = body;

    if (!attemptId) {
      return NextResponse.json({ message: 'Missing attemptId' }, { status: 400 });
    }

    const attempt = await prisma.testAttempt.findUnique({
      where: { id: attemptId },
      include: { answers: true },
    });

    if (!attempt) {
      return NextResponse.json({ message: 'Attempt not found' }, { status: 404 });
    }

    let nextScore = attempt.score;

    if (answerGrades && typeof answerGrades === 'object') {
      for (const ans of attempt.answers) {
        if (answerGrades[ans.id] !== undefined) {
          const val = Number(answerGrades[ans.id]) || 0;
          await prisma.testAnswer.update({
            where: { id: ans.id },
            data: {
              marksObtained: val,
              isCorrect: val > 0,
            },
          });
        }
      }

      const refreshedAnswers = await prisma.testAnswer.findMany({ where: { attemptId } });
      nextScore = Math.max(
        0,
        refreshedAnswers.reduce((sum, a) => sum + (a.marksObtained || 0), 0)
      );
    } else if (score !== undefined && !Number.isNaN(Number(score))) {
      nextScore = Math.max(0, Number(score));
    }

    const nextPercentage = attempt.totalMarks > 0 ? (nextScore / attempt.totalMarks) * 100 : 0;

    await prisma.testAttempt.update({
      where: { id: attemptId },
      data: {
        score: nextScore,
        percentage: nextPercentage,
        remarks: remarks !== undefined ? remarks?.trim() || null : attempt.remarks,
        ...(rank !== undefined && rank !== '' && rank !== null ? { rank: Number(rank) } : {}),
      },
    });

    if (rank === undefined || rank === '' || rank === null) {
      await recalculateRanksForTest(attempt.testId);
    }

    revalidatePath('/');
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Admin results PATCH error:', error);
    return NextResponse.json({ message: error?.message || 'Failed to update result' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const admin = await checkAdmin();
  if (!admin) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ message: 'Missing attempt id' }, { status: 400 });
    }

    const existing = await prisma.testAttempt.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ message: 'Attempt not found' }, { status: 404 });
    }

    await prisma.testAttempt.delete({ where: { id } });
    await recalculateRanksForTest(existing.testId);

    revalidatePath('/');
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Admin results DELETE error:', error);
    return NextResponse.json({ message: error?.message || 'Failed to delete result' }, { status: 500 });
  }
}
