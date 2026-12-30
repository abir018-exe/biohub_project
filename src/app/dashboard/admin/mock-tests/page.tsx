import { prisma } from '@/lib/db';
import { MockTestsClient } from './mock-tests-client';

export const dynamic = 'force-dynamic';

export default async function AdminMockTestsPage({
  searchParams,
}: {
  searchParams?: { demo?: string };
}) {
  const [tests, batches] = await Promise.all([
    prisma.mockTest.findMany({
      include: {
        batch: true,
        chapter: true,
        questions: { orderBy: { order: 'asc' } },
        _count: { select: { attempts: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.batch.findMany({
      where: { isActive: true },
      select: { id: true, name: true, code: true, category: true },
      orderBy: { name: 'asc' },
    }),
  ]);

  const serializedTests = tests.map((t) => ({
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
    createdAt: t.createdAt.toISOString(),
    batch: t.batch ? { id: t.batch.id, name: t.batch.name } : null,
    chapter: t.chapter ? { id: t.chapter.id, name: t.chapter.name } : null,
    questions: t.questions.map((q) => ({
      id: q.id,
      questionType: q.questionType,
      question: q.question,
      optionA: q.optionA,
      optionB: q.optionB,
      optionC: q.optionC,
      optionD: q.optionD,
      correctAnswer: q.correctAnswer,
      marks: q.marks,
      timeLimitSeconds: q.timeLimitSeconds,
      explanation: q.explanation,
      order: q.order,
    })),
    _count: t._count,
  }));

  return (
    <MockTestsClient
      initialTests={serializedTests}
      batches={batches}
      defaultDemo={searchParams?.demo === '1'}
    />
  );
}
