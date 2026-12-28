import { NextResponse } from 'next/server';
import { getPortalSession } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { isStudentProfileComplete } from '@/lib/student-profile';

function normalizeIds(feePaymentId?: unknown, feePaymentIds?: unknown): string[] {
  const ids = Array.isArray(feePaymentIds)
    ? feePaymentIds.filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
    : typeof feePaymentId === 'string' && feePaymentId.trim().length > 0
      ? [feePaymentId.trim()]
      : [];
  return Array.from(new Set(ids));
}

export async function POST(req: Request) {
  try {
    const session = await getPortalSession('student');
    const user = session?.user as any;
    if (!user?.id) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: {
        name: true,
        phone: true,
        dateOfBirth: true,
        guardianName: true,
        guardianPhone: true,
        academicCategory: true,
        preferredMode: true,
        address: true,
      },
    });
    if (!isStudentProfileComplete(dbUser)) {
      return NextResponse.json(
        {
          code: 'PROFILE_INCOMPLETE',
          message: 'Please complete your student profile before buying or paying batch fees.',
        },
        { status: 403 }
      );
    }

    const body = await req.json();
    const targetIds = normalizeIds(body.feePaymentId, body.feePaymentIds);

    if (targetIds.length === 0) {
      return NextResponse.json({ message: 'At least one fee payment ID is required' }, { status: 400 });
    }

    const feeRecords = await prisma.feePayment.findMany({
      where: {
        id: { in: targetIds },
        userId: user.id,
      },
      include: {
        batch: { include: { course: true } },
      },
    });

    if (feeRecords.length !== targetIds.length) {
      return NextResponse.json({ message: 'One or more fee records were not found' }, { status: 404 });
    }

    if (feeRecords.some((r) => r.status === 'PAID')) {
      return NextResponse.json({ message: 'Selected fee installment is already paid' }, { status: 400 });
    }

    // Always compute the payable amount server-side from the database records
    const totalAmount = feeRecords.reduce((sum, r) => sum + Number(r.amount || 0), 0);
    if (totalAmount <= 0) {
      return NextResponse.json({ message: 'Fee amount must be greater than zero' }, { status: 400 });
    }

    const amountInPaise = Math.round(totalAmount * 100);
    const razorpayKey = process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    const razorpaySecret = process.env.RAZORPAY_KEY_SECRET;

    if (razorpayKey && razorpaySecret) {
      const authHeader = Buffer.from(`${razorpayKey}:${razorpaySecret}`).toString('base64');
      const shortId = targetIds[0].slice(-10);
      const receipt = `rcpt_${shortId}_${Date.now().toString().slice(-8)}`;
      const batchName = feeRecords[0]?.batch?.name || 'BioHub Course Fee';

      const res = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${authHeader}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: amountInPaise,
          currency: 'INR',
          receipt,
          notes: {
            feePaymentIds: targetIds.join(','),
            userId: user.id,
            batchName,
          },
        }),
      });

      if (!res.ok) {
        const errPayload = await res.json().catch(() => ({}));
        const errMsg = errPayload?.error?.description || 'Razorpay order creation failed';
        console.error('Razorpay order API error:', errPayload);
        return NextResponse.json({ message: errMsg }, { status: 502 });
      }

      const order = await res.json();
      return NextResponse.json({
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        keyId: razorpayKey,
        isSimulation: false,
        feePaymentIds: targetIds,
      });
    }

    // Development fallback when Razorpay API keys are not yet configured in .env
    const simulatedOrderId = `order_sim_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    return NextResponse.json({
      orderId: simulatedOrderId,
      amount: amountInPaise,
      currency: 'INR',
      keyId: 'rzp_test_simulated',
      isSimulation: true,
      feePaymentIds: targetIds,
    });
  } catch (error) {
    console.error('Create order error:', error);
    return NextResponse.json({ message: 'Failed to create payment order' }, { status: 500 });
  }
}
