import { prisma } from '@/lib/db';
import { serializeAttempt } from '@/lib/admin-helpers';
import { ResultsClient } from './results-client';

export const dynamic = 'force-dynamic';

export default async function AdminResultsPage() {
  const [attemptsRaw, testsRaw, studentsRaw, batchesRaw] = await Promise.all([
    prisma.testAttempt.findMany({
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
              select: {
                id: true,
                questionType: true,
                question: true,
                marks: true,
                correctAnswer: true,
              },
            },
          },
          orderBy: { question: { order: 'asc' } },
        },
      },
      orderBy: [{ submittedAt: 'desc' }, { startedAt: 'desc' }],
      take: 200,
    }),
    prisma.mockTest.findMany({
      select: {
        id: true,
        title: true,
        testMode: true,
        totalMarks: true,
        category: true,
        batchId: true,
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.user.findMany({
      where: { role: 'STUDENT' },
      select: {
        id: true,
        name: true,
        email: true,
        academicCategory: true,
        preferredBatchId: true,
      },
      orderBy: { name: 'asc' },
    }),
    prisma.batch.findMany({
      where: { isActive: true },
      select: { id: true, name: true, category: true },
      orderBy: { name: 'asc' },
    }),
  ]);

  const attempts = await Promise.all(attemptsRaw.map(serializeAttempt));

  return (
    <ResultsClient
      initialAttempts={attempts}
      tests={testsRaw}
      students={studentsRaw}
      batches={batchesRaw}
    />
  );
}
