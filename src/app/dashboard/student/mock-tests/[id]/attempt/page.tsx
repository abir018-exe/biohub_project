import { prisma } from '@/lib/db';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { notFound } from 'next/navigation';
import { AttemptClient } from './attempt-client';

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

  if (!test || !test.isPublished) {
    notFound();
  }

  return <AttemptClient test={test as any} />;
}
