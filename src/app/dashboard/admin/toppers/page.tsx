import { prisma } from '@/lib/db';
import { ToppersClient } from './toppers-client';

export const dynamic = 'force-dynamic';

export default async function AdminToppersPage() {
  const [toppersRaw, studentsRaw] = await Promise.all([
    prisma.annualTopper.findMany({
      orderBy: [{ classLevel: 'asc' }, { rank: 'asc' }, { updatedAt: 'desc' }],
    }),
    prisma.user.findMany({
      where: { role: 'STUDENT' },
      select: {
        id: true,
        name: true,
        academicCategory: true,
        image: true,
      },
      orderBy: { name: 'asc' },
    }),
  ]);

  const toppers = toppersRaw.map((t) => ({
    ...t,
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt.toISOString(),
  }));

  return <ToppersClient initialToppers={toppers} students={studentsRaw} />;
}
