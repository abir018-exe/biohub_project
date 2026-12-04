import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';
import crypto from 'crypto';

function normalizeIds(feePaymentId?: unknown, feePaymentIds?: unknown): string[] {
  const ids = Array.isArray(feePaymentIds)
    ? feePaymentIds.filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
    : typeof feePaymentId === 'string' && feePaymentId.trim().length > 0
      ? [feePaymentId.trim()]
      : [];
  return Array.from(new Set(ids));
}

function verifyRazorpaySignature(orderId: string, paymentId: string, signature: string, secret: string): boolean {
  const expectedHex = crypto
    .createHmac('sha256', secret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expectedHex, 'hex');
  const receivedBuf = Buffer.from(signature, 'hex');

  if (expectedBuf.length !== receivedBuf.length || expectedBuf.length === 0) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const user = session?.user as any;
    if (!user?.id) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const targetIds = normalizeIds(body.feePaymentId, body.feePaymentIds);
    const orderId: string | undefined = body.razorpay_order_id || body.orderId;
    const paymentId: string | undefined = body.razorpay_payment_id || body.paymentId;
    const signature: string | undefined = body.razorpay_signature || body.signature;
    const isSimulation = Boolean(body.isSimulation);

    if (targetIds.length === 0 || !paymentId || !orderId) {
      return NextResponse.json({ message: 'Missing transaction details' }, { status: 400 });
    }

    const feeRecords = await prisma.feePayment.findMany({
      where: {
        id: { in: targetIds },
        userId: user.id,
      },
      include: { batch: true },
    });

    if (feeRecords.length !== targetIds.length) {
      return NextResponse.json({ message: 'Fee record not found' }, { status: 404 });
    }

    if (feeRecords.some((r) => r.status === 'PAID')) {
      return NextResponse.json({ message: 'Selected fee installment is already paid' }, { status: 400 });
    }

    const razorpaySecret = process.env.RAZORPAY_KEY_SECRET;

    if (razorpaySecret) {
      if (!signature || !verifyRazorpaySignature(orderId, paymentId, signature, razorpaySecret)) {
        return NextResponse.json({ message: 'Invalid Razorpay payment signature' }, { status: 400 });
      }
    } else if (!isSimulation) {
      return NextResponse.json({ message: 'Razorpay is not configured on the server' }, { status: 500 });
    }

    const paymentDate = new Date();
    const methodLabel = razorpaySecret ? 'Razorpay (Online)' : 'Online (Sandbox)';

    const updatedFees = await prisma.$transaction(
      feeRecords.map((record) =>
        prisma.feePayment.update({
          where: { id: record.id },
          data: {
            status: 'PAID',
            paymentId,
            paymentDate,
            method: methodLabel,
            note: `Order ID: ${orderId}`,
          },
          include: { batch: true },
        })
      )
    );

    const totalPaid = updatedFees.reduce((sum, f) => sum + Number(f.amount || 0), 0);
    const batchName = updatedFees[0]?.batch?.name || 'Course Fee';

    await prisma.notification.create({
      data: {
        userId: user.id,
        title: 'Fee Payment Confirmed',
        message: `Your online payment of ₹${totalPaid.toLocaleString('en-IN')} for ${batchName} has been verified. Transaction ID: ${paymentId}.`,
        type: 'SUCCESS',
        link: '/dashboard/student/fees',
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Payment verified and recorded successfully',
      feePayments: updatedFees,
      feePayment: updatedFees[0],
    });
  } catch (error) {
    console.error('Verify payment error:', error);
    return NextResponse.json({ message: 'Payment verification failed' }, { status: 500 });
  }
}
