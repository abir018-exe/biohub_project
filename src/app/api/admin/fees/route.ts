import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';

async function checkAdmin() {
  const session = await getServerSession(authOptions);
  const user = session?.user as any;
  if (!user || (user.role !== 'ADMIN' && user.role !== 'TEACHER')) {
    return null;
  }
  return user;
}

export async function POST(req: Request) {
  const admin = await checkAdmin();
  if (!admin) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { userId, batchId, amount, dueDate, installmentNo = 1, status = 'PENDING', note } = body;

    if (!userId || !amount) {
      return NextResponse.json({ message: 'User ID and Amount are required' }, { status: 400 });
    }

    const fee = await prisma.feePayment.create({
      data: {
        userId,
        batchId: batchId || null,
        amount: Number(amount),
        dueDate: dueDate ? new Date(dueDate) : null,
        installmentNo: Number(installmentNo),
        status: status as any,
        note,
      },
      include: { user: true, batch: true },
    });

    return NextResponse.json({ success: true, fee }, { status: 201 });
  } catch (error) {
    console.error('Create fee payment error:', error);
    return NextResponse.json({ message: 'Failed to create fee record' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const admin = await checkAdmin();
  if (!admin) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { feeId, status, method, paymentId } = await req.json();

    if (!feeId) {
      return NextResponse.json({ message: 'Fee ID is required' }, { status: 400 });
    }

    const updated = await prisma.feePayment.update({
      where: { id: feeId },
      data: {
        status: status || undefined,
        method: method || undefined,
        paymentId: paymentId || undefined,
        paymentDate: status === 'PAID' ? new Date() : undefined,
      },
      include: { user: true, batch: true },
    });

    return NextResponse.json({ success: true, fee: updated });
  } catch (error) {
    console.error('Update fee error:', error);
    return NextResponse.json({ message: 'Failed to update fee record' }, { status: 500 });
  }
}
