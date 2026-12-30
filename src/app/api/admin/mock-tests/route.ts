import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getPortalSession } from '@/lib/auth';
import { prisma } from '@/lib/db';

async function checkAdmin() {
  const session = await getPortalSession('admin');
  const user = session?.user as any;
  if (!user || (user.role !== 'ADMIN' && user.role !== 'TEACHER')) {
    return null;
  }
  return user;
}

function serializeMockTest(t: any) {
  return {
    id: t.id,
    title: t.title,
    description: t.description,
    instructions: t.instructions,
    category: t.category,
    batchId: t.batchId,
    totalQuestions: t.totalQuestions,
    totalMarks: t.totalMarks,
    duration: t.duration,
    negativeMarking: t.negativeMarking,
    passMarks: t.passMarks,
    testMode: t.testMode,
    isPublished: t.isPublished,
    isDemo: Boolean(t.isDemo),
    createdAt: t.createdAt instanceof Date ? t.createdAt.toISOString() : t.createdAt,
    batch: t.batch ? { id: t.batch.id, name: t.batch.name } : null,
    chapter: t.chapter ? { id: t.chapter.id, name: t.chapter.name } : null,
    questions: Array.isArray(t.questions)
      ? t.questions.map((q: any) => ({
          id: q.id,
          questionType: q.questionType || 'MCQ',
          question: q.question,
          optionA: q.optionA,
          optionB: q.optionB,
          optionC: q.optionC,
          optionD: q.optionD,
          correctAnswer: q.correctAnswer,
          marks: q.marks,
          timeLimitSeconds: q.timeLimitSeconds ?? null,
          explanation: q.explanation,
          order: q.order,
        }))
      : [],
    _count: t._count || { attempts: 0 },
  };
}

export async function GET() {
  const admin = await checkAdmin();
  if (!admin) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const tests = await prisma.mockTest.findMany({
    include: {
      batch: true,
      chapter: true,
      questions: { orderBy: { order: 'asc' } },
      _count: { select: { attempts: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json(tests.map(serializeMockTest));
}

function sanitizeMockTestQuestions(questions: any[]) {
  return questions.map((q: any, idx: number) => {
    const qType = q.questionType === 'BROAD' ? 'BROAD' : 'MCQ';
    if (!q.question || !String(q.question).trim()) {
      throw new Error(`Question #${idx + 1} text is required`);
    }
    if (qType === 'MCQ' && (!q.optionA || !q.optionB || !q.optionC || !q.optionD)) {
      throw new Error(`Question #${idx + 1} (MCQ) requires all four options A, B, C, and D`);
    }
    const timeSec =
      q.timeLimitSeconds !== undefined && q.timeLimitSeconds !== '' && q.timeLimitSeconds !== null
        ? Math.max(5, Number(q.timeLimitSeconds) || 0)
        : null;

    return {
      id: typeof q.id === 'string' && q.id.trim() ? q.id.trim() : undefined,
      questionType: qType,
      question: String(q.question).trim(),
      optionA: qType === 'MCQ' ? String(q.optionA).trim() : '',
      optionB: qType === 'MCQ' ? String(q.optionB).trim() : '',
      optionC: qType === 'MCQ' ? String(q.optionC).trim() : '',
      optionD: qType === 'MCQ' ? String(q.optionD).trim() : '',
      correctAnswer: qType === 'MCQ' ? String(q.correctAnswer || 'A').toUpperCase() : '',
      marks: Math.max(1, Number(q.marks) || 1),
      timeLimitSeconds: timeSec,
      explanation: q.explanation ? String(q.explanation).trim() : null,
      order: idx + 1,
    };
  });
}

export async function POST(req: Request) {
  const admin = await checkAdmin();
  if (!admin) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const {
      title,
      description,
      instructions,
      category,
      batchId,
      duration = 60,
      negativeMarking = false,
      passMarks,
      isPublished = true,
      isDemo = false,
      questions = [],
    } = body;
    const demoFlag = Boolean(isDemo);

    if (!title || !category || (!demoFlag && !batchId)) {
      return NextResponse.json(
        { message: 'Test title, category, and target batch (unless marked as Demo) are required' },
        { status: 400 }
      );
    }

    if (!Array.isArray(questions) || questions.length === 0) {
      return NextResponse.json(
        { message: 'Please add at least one MCQ or Broad question' },
        { status: 400 }
      );
    }

    const sanitizedQuestions = sanitizeMockTestQuestions(questions).map(({ id: _id, ...rest }) => rest);
    const totalMarks = sanitizedQuestions.reduce((sum: number, q: any) => sum + q.marks, 0);

    const created = await prisma.mockTest.create({
      data: {
        title: String(title).trim(),
        description: description ? String(description).trim() : null,
        instructions: instructions ? String(instructions).trim() : null,
        category,
        batchId: batchId || null,
        duration: Math.max(1, Number(duration) || 60),
        negativeMarking: Boolean(negativeMarking),
        passMarks: passMarks !== undefined && passMarks !== '' && passMarks !== null ? Number(passMarks) : null,
        testMode: 'ONLINE',
        totalQuestions: sanitizedQuestions.length,
        totalMarks,
        isPublished: Boolean(isPublished),
        isDemo: demoFlag,
        createdById: admin.id,
        questions: {
          create: sanitizedQuestions,
        },
      },
      include: {
        batch: true,
        chapter: true,
        questions: { orderBy: { order: 'asc' } },
        _count: { select: { attempts: true } },
      },
    });

    if (isPublished) {
      await prisma.notification.create({
        data: {
          batchId: batchId || null,
          title: `New Mock Test Published: ${created.title}`,
          message: `${created.totalQuestions} questions • ${created.totalMarks} marks • ${created.duration} min`,
          type: 'INFO',
          link: `/dashboard/student/mock-tests/${created.id}/attempt`,
        },
      });
    }

    revalidatePath('/dashboard/student/demo');
    revalidatePath('/dashboard/admin/demo');
    return NextResponse.json({ success: true, test: serializeMockTest(created) }, { status: 201 });
  } catch (error: any) {
    console.error('Create mock test error:', error);
    return NextResponse.json(
      { message: error?.message || 'Failed to create mock test' },
      { status: 400 }
    );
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
      isPublished,
      duration,
      title,
      description,
      instructions,
      category,
      batchId,
      negativeMarking,
      passMarks,
      isDemo,
      questions,
    } = body;

    if (!id) {
      return NextResponse.json({ message: 'Test ID is required' }, { status: 400 });
    }

    // Full edit payload when questions array or full test metadata is provided
    if (Array.isArray(questions)) {
      const demoFlag = typeof isDemo === 'boolean' ? isDemo : false;
      if (!title || !category || (!demoFlag && !batchId)) {
        return NextResponse.json(
          { message: 'Test title, category, and target batch (unless marked as Demo) are required' },
          { status: 400 }
        );
      }

      const existingTest = await prisma.mockTest.findUnique({
        where: { id },
        select: { testMode: true },
      });
      if (!existingTest) {
        return NextResponse.json({ message: 'Mock test not found' }, { status: 404 });
      }

      const isOfflineExam = existingTest.testMode === 'OFFLINE';
      if (!isOfflineExam && questions.length === 0) {
        return NextResponse.json(
          { message: 'Please add at least one MCQ or Broad question' },
          { status: 400 }
        );
      }

      const sanitized = sanitizeMockTestQuestions(questions);
      const totalMarks = isOfflineExam
        ? Number(body.totalMarks) || 100
        : sanitized.reduce((sum, q) => sum + q.marks, 0);

      const updated = await prisma.$transaction(async (tx) => {
        if (!isOfflineExam) {
          const keptIds = sanitized
            .map((q) => q.id)
            .filter((qId): qId is string => Boolean(qId));

          await tx.question.deleteMany({
            where: {
              testId: id,
              ...(keptIds.length > 0 ? { id: { notIn: keptIds } } : {}),
            },
          });

          for (const q of sanitized) {
            const { id: qId, ...qData } = q;
            if (qId) {
              await tx.question.update({
                where: { id: qId },
                data: qData,
              });
            } else {
              await tx.question.create({
                data: { ...qData, testId: id },
              });
            }
          }
        }

        return tx.mockTest.update({
          where: { id },
          data: {
            title: String(title).trim(),
            description: description ? String(description).trim() : null,
            instructions: instructions ? String(instructions).trim() : null,
            category,
            batchId: batchId ? String(batchId) : null,
            duration: Math.max(1, Number(duration) || 60),
            negativeMarking: Boolean(negativeMarking),
            passMarks:
              passMarks !== undefined && passMarks !== '' && passMarks !== null
                ? Number(passMarks)
                : null,
            ...(typeof isPublished === 'boolean' ? { isPublished } : {}),
            ...(typeof isDemo === 'boolean' ? { isDemo } : {}),
            ...(isOfflineExam ? {} : { totalQuestions: sanitized.length, totalMarks }),
          },
          include: {
            batch: true,
            chapter: true,
            questions: { orderBy: { order: 'asc' } },
            _count: { select: { attempts: true } },
          },
        });
      });

      revalidatePath('/dashboard/student/demo');
      revalidatePath('/dashboard/admin/demo');
      return NextResponse.json({ success: true, test: serializeMockTest(updated) });
    }

    // Partial update (e.g., publish or demo status toggle)
    const updated = await prisma.mockTest.update({
      where: { id },
      data: {
        isPublished: typeof isPublished === 'boolean' ? isPublished : undefined,
        isDemo: typeof isDemo === 'boolean' ? isDemo : undefined,
        duration: duration !== undefined ? Math.max(1, Number(duration) || 60) : undefined,
        title: title !== undefined ? String(title).trim() : undefined,
      },
      include: {
        batch: true,
        chapter: true,
        questions: { orderBy: { order: 'asc' } },
        _count: { select: { attempts: true } },
      },
    });

    revalidatePath('/dashboard/student/demo');
    revalidatePath('/dashboard/admin/demo');
    return NextResponse.json({ success: true, test: serializeMockTest(updated) });
  } catch (error: any) {
    console.error('Update mock test error:', error);
    return NextResponse.json(
      { message: error?.message || 'Failed to update mock test' },
      { status: 400 }
    );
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
      return NextResponse.json({ message: 'Test ID is required' }, { status: 400 });
    }
    await prisma.mockTest.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete mock test error:', error);
    return NextResponse.json({ message: 'Failed to delete mock test' }, { status: 500 });
  }
}
