import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const user = session?.user as any;
    if (!user) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const { testId, answers, timeTaken } = await req.json();

    if (!testId || !answers) {
      return NextResponse.json({ message: 'Missing test ID or answers' }, { status: 400 });
    }

    const test = await prisma.mockTest.findUnique({
      where: { id: testId },
      include: { questions: true },
    });

    if (!test) {
      return NextResponse.json({ message: 'Test not found' }, { status: 404 });
    }

    let calculatedScore = 0;
    const testAnswersData: any[] = [];

    // Calculate score
    for (const q of test.questions) {
      const selected = answers[q.id];
      const isCorrect = selected === q.correctAnswer;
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
        isCorrect,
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
        totalMarks: totalMarks,
        percentage: percentage,
        timeTaken: timeTaken || 0,
        submittedAt: new Date(),
        answers: {
          create: testAnswersData,
        },
      },
    });

    return NextResponse.json({
      success: true,
      attemptId: attempt.id,
      score: finalScore,
      totalMarks,
      percentage: Math.round(percentage),
    });
  } catch (error) {
    console.error('Submit test error:', error);
    return NextResponse.json({ message: 'Failed to submit test' }, { status: 500 });
  }
}
