import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { getStudentCurrentBatch, OFFLINE_PENDING_MARKER } from '@/lib/fees';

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
    const {
      userId,
      batchId,
      amount,
      dueDate,
      installmentNo = 1,
      status = 'PENDING',
      method,
      paymentId,
      note,
    } = body;

    if (!userId) {
      return NextResponse.json({ message: 'Student (userId) is required' }, { status: 400 });
    }

    const batchPlan = await getStudentCurrentBatch(userId);
    const resolvedBatchId = batchId || batchPlan?.batchId || null;

    let resolvedAmount = Number(amount);
    if ((!resolvedAmount || Number.isNaN(resolvedAmount)) && resolvedBatchId) {
      const batch = await prisma.batch.findUnique({
        where: { id: resolvedBatchId },
        include: { course: true },
      });
      resolvedAmount = Number(batch?.fee ?? batch?.course?.price ?? 0);
    }

    if (!resolvedAmount || resolvedAmount <= 0) {
      return NextResponse.json({ message: 'A valid fee amount is required' }, { status: 400 });
    }

    const fee = await prisma.feePayment.create({
      data: {
        userId,
        batchId: resolvedBatchId,
        amount: resolvedAmount,
        dueDate: dueDate ? new Date(dueDate) : new Date(),
        installmentNo: Number(installmentNo) || 1,
        status: status as any,
        method: method || (status === 'PAID' ? 'Offline - Cash (Verified)' : null),
        paymentId: paymentId || null,
        paymentDate: status === 'PAID' ? new Date() : null,
        note: note || null,
      },
      include: { user: true, batch: true },
    });

    if (status === 'PAID') {
      await prisma.notification.create({
        data: {
          userId,
          title: 'Fee Payment Recorded',
          message: `An offline payment of ₹${resolvedAmount.toLocaleString('en-IN')} for ${
            fee.batch?.name || 'Course Fee'
          } has been recorded by administration.`,
          type: 'SUCCESS',
          link: '/dashboard/student/fees',
        },
      });
    }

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
    const { feeId, action, status, method, paymentId, note } = await req.json();

    if (!feeId) {
      return NextResponse.json({ message: 'Fee ID is required' }, { status: 400 });
    }

    const existing = await prisma.feePayment.findUnique({
      where: { id: feeId },
      include: { batch: true, user: true },
    });

    if (!existing) {
      return NextResponse.json({ message: 'Fee record not found' }, { status: 404 });
    }

    if (action === 'verify_offline') {
      const verifiedMethod = existing.method
        ? existing.method.replace(OFFLINE_PENDING_MARKER, '(Verified)')
        : 'Offline (Verified)';

      const updated = await prisma.feePayment.update({
        where: { id: feeId },
        data: {
          status: 'PAID',
          method: verifiedMethod,
          paymentDate: new Date(),
          paymentId: existing.paymentId || `OFFLINE-VER-${Date.now().toString().slice(-6)}`,
        },
        include: { user: true, batch: true },
      });

      await prisma.notification.create({
        data: {
          userId: existing.userId,
          title: 'Offline Fee Payment Verified',
          message: `Your offline payment of ₹${Number(existing.amount).toLocaleString('en-IN')} for ${
            existing.batch?.name || 'Course Fee'
          } has been verified and marked as PAID.`,
          type: 'SUCCESS',
          link: '/dashboard/student/fees',
        },
      });

      return NextResponse.json({ success: true, fee: updated });
    }

    if (action === 'reject_offline') {
      const updated = await prisma.feePayment.update({
        where: { id: feeId },
        data: {
          status: 'PENDING',
          method: null,
          paymentId: null,
          note: note || 'Offline payment request could not be verified by admin',
        },
        include: { user: true, batch: true },
      });

      await prisma.notification.create({
        data: {
          userId: existing.userId,
          title: 'Offline Payment Needs Attention',
          message: `Your offline payment request of ₹${Number(existing.amount).toLocaleString('en-IN')} for ${
            existing.batch?.name || 'Course Fee'
          } could not be verified. Please contact the desk or pay online via Razorpay.`,
          type: 'WARNING',
          link: '/dashboard/student/fees',
        },
      });

      return NextResponse.json({ success: true, fee: updated });
    }

    const updated = await prisma.feePayment.update({
      where: { id: feeId },
      data: {
        status: status || undefined,
        method: method || undefined,
        paymentId: paymentId || undefined,
        note: note !== undefined ? note : undefined,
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
