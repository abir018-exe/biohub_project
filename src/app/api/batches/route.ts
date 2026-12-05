import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const batches = await prisma.batch.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        code: true,
        category: true,
        mode: true,
        fee: true,
        installments: true,
      },
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    });

    return NextResponse.json(
      batches.map((b) => ({
        ...b,
        fee: b.fee ? Number(b.fee) : null,
      }))
    );
  } catch (error) {
    console.error('Fetch batches error:', error);
    return NextResponse.json({ message: 'Failed to load batches' }, { status: 500 });
  }
}
