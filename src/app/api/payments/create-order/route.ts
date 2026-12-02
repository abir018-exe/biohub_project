import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const user = session?.user as any;
    if (!user) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const { feePaymentId, amount } = await req.json();

    if (!feePaymentId || !amount) {
      return NextResponse.json({ message: 'Fee payment ID and amount are required' }, { status: 400 });
    }

    const feeRecord = await prisma.feePayment.findUnique({
      where: { id: feePaymentId },
    });

    if (!feeRecord) {
      return NextResponse.json({ message: 'Fee record not found' }, { status: 404 });
    }

    const razorpayKey = process.env.RAZORPAY_KEY_ID;
    const razorpaySecret = process.env.RAZORPAY_KEY_SECRET;

    // Convert amount to paise (1 INR = 100 paise)
    const amountInPaise = Math.round(Number(amount) * 100);

    if (razorpayKey && razorpaySecret) {
      try {
        const authHeader = Buffer.from(`${razorpayKey}:${razorpaySecret}`).toString('base64');
        const res = await fetch('https://api.razorpay.com/v1/orders', {
          method: 'POST',
          headers: {
            Authorization: `Basic ${authHeader}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            amount: amountInPaise,
            currency: 'INR',
            receipt: `rcpt_${feePaymentId.slice(-8)}`,
            notes: {
              feePaymentId,
              userId: user.id,
            },
          }),
        });

        if (res.ok) {
          const order = await res.json();
          return NextResponse.json({
            orderId: order.id,
            amount: order.amount,
            currency: order.currency,
            keyId: razorpayKey,
            isSimulation: false,
          });
        }
      } catch (err) {
        console.warn('Razorpay order creation fallback to simulated order:', err);
      }
    }

    // Fallback: Simulated sandbox order for development & testing
    const simulatedOrderId = `order_bio_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    return NextResponse.json({
      orderId: simulatedOrderId,
      amount: amountInPaise,
      currency: 'INR',
      keyId: razorpayKey || 'rzp_test_simulated',
      isSimulation: true,
    });
  } catch (error) {
    console.error('Create order error:', error);
    return NextResponse.json({ message: 'Failed to create payment order' }, { status: 500 });
  }
}
