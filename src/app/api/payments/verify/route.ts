import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';
import crypto from 'crypto';

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const user = session?.user as any;
    if (!user) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const { feePaymentId, orderId, paymentId, signature, isSimulation } = await req.json();

    if (!feePaymentId || !paymentId) {
      return NextResponse.json({ message: 'Missing transaction details' }, { status: 400 });
    }

    const razorpaySecret = process.env.RAZORPAY_KEY_SECRET;

    // Verify HMAC SHA256 signature when real Razorpay keys are configured
    if (razorpaySecret && orderId && signature && !isSimulation) {
      const generatedSignature = crypto
        .createHmac('sha256', razorpaySecret)
        .update(`${orderId}|${paymentId}`)
        .digest('hex');

      if (generatedSignature !== signature) {
        return NextResponse.json({ message: 'Invalid payment signature' }, { status: 400 });
      }
    }

    // Update fee payment record to PAID
    const updatedFee = await prisma.feePayment.update({
      where: { id: feePaymentId },
      data: {
        status: 'PAID',
        paymentId: paymentId,
        paymentDate: new Date(),
        method: isSimulation ? 'Online (Sandbox)' : 'Razorpay (Online)',
      },
      include: { batch: true },
    });

    // Create a confirmation notification for the student
    await prisma.notification.create({
      data: {
        userId: user.id,
        title: 'Fee Payment Confirmed',
        message: `Your payment of ₹${Number(updatedFee.amount).toLocaleString('en-IN')} for ${
          updatedFee.batch?.name || 'Course Fee'
        } has been successfully recorded. Transaction ID: ${paymentId}.`,
        type: 'SUCCESS',
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Payment verified and recorded successfully',
      feePayment: updatedFee,
    });
  } catch (error) {
    console.error('Verify payment error:', error);
    return NextResponse.json({ message: 'Payment verification failed' }, { status: 500 });
  }
}
