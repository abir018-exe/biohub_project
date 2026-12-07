import { prisma } from '@/lib/db';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { notFound } from 'next/navigation';
import { AttemptClient } from './attempt-client';

export const dynamic = 'force-dynamic';

export default async function MockTestAttemptPage({ params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    notFound();
  }

  const test = await prisma.mockTest.findUnique({
    where: { id: params.id },
    include: {
      questions: {
        orderBy: { order: 'asc' },
      },
    },
  });

  if (!test || !test.isPublished || test.testMode !== 'ONLINE') {
    notFound();
  }

  const sanitizedTest = {
    id: test.id,
    title: test.title,
    description: test.description,
    instructions: test.instructions,
    duration: test.duration,
    totalMarks: test.totalMarks,
    negativeMarking: test.negativeMarking,
    questions: test.questions.map((q) => ({
      id: q.id,
      questionType: q.questionType,
      question: q.question,
      optionA: q.optionA,
      optionB: q.optionB,
      optionC: q.optionC,
      optionD: q.optionD,
      marks: q.marks,
      timeLimitSeconds: q.timeLimitSeconds,
      order: q.order,
    })),
  };

  return <AttemptClient test={sanitizedTest} />;
}
