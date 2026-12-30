import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getPortalSession } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { canStudentAccessBatch } from '@/lib/media';

export async function POST(req: Request) {
  try {
    const session = await getPortalSession('student');
    const user = session?.user as any;
    if (!user?.id) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const {
      testId,
      answers = {},
      textAnswers = {},
      timedOutQuestionIds = [],
      timeTaken = 0,
    } = await req.json();

    if (!testId) {
      return NextResponse.json({ message: 'Missing test ID' }, { status: 400 });
    }

    const test = await prisma.mockTest.findUnique({
      where: { id: testId },
      include: { questions: true },
    });

    if (!test || !test.isPublished || test.testMode !== 'ONLINE') {
      return NextResponse.json({ message: 'Test not found' }, { status: 404 });
    }

    const hasAccess = await canStudentAccessBatch(user.id, test.batchId, test.isDemo);
    if (!hasAccess) {
      return NextResponse.json(
        { message: 'Only students enrolled in this batch can attempt this mock test.' },
        { status: 403 }
      );
    }

    const timedOutSet = new Set<string>(Array.isArray(timedOutQuestionIds) ? timedOutQuestionIds : []);
    let calculatedScore = 0;
    const testAnswersData: any[] = [];
    let hasBroadQuestions = false;

    for (const q of test.questions) {
      const isTimedOut = timedOutSet.has(q.id);

      if (q.questionType === 'BROAD') {
        hasBroadQuestions = true;
        const text = typeof textAnswers[q.id] === 'string' ? textAnswers[q.id].trim() : '';
        testAnswersData.push({
          questionId: q.id,
          selectedAnswer: null,
          textAnswer: text || null,
          isCorrect: false,
          isTimedOut: isTimedOut && !text,
          marksObtained: 0,
        });
        continue;
      }

      const selected = answers[q.id];
      const isCorrect = Boolean(selected) && selected === q.correctAnswer;
      let marks = 0;

      if (isCorrect) {
        marks = q.marks || 1;
        calculatedScore += marks;
      } else if (selected && test.negativeMarking) {
        marks = -1;
        calculatedScore -= 1;
      }

      testAnswersData.push({
        questionId: q.id,
        selectedAnswer: selected || null,
        textAnswer: null,
        isCorrect,
        isTimedOut: isTimedOut && !selected,
        marksObtained: marks,
      });
    }

    const finalScore = Math.max(0, calculatedScore);
    const totalMarks = test.totalMarks || test.questions.reduce((sum, q) => sum + (q.marks || 1), 0);
    const percentage = totalMarks > 0 ? (finalScore / totalMarks) * 100 : 0;

    const attempt = await prisma.testAttempt.create({
      data: {
        userId: user.id,
        testId: test.id,
        score: finalScore,
        totalMarks,
        percentage,
        timeTaken: Number(timeTaken) || 0,
        submittedAt: new Date(),
        answers: {
          create: testAnswersData,
        },
      },
    });

    revalidatePath('/');

    return NextResponse.json({
      success: true,
      attemptId: attempt.id,
      score: finalScore,
      totalMarks,
      percentage: Math.round(percentage),
      hasBroadQuestions,
    });
  } catch (error) {
    console.error('Submit test error:', error);
    return NextResponse.json({ message: 'Failed to submit test' }, { status: 500 });
  }
}
