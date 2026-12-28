import { NextResponse } from 'next/server';
import { getPortalSession } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { isOfflinePendingVerification, OFFLINE_PENDING_MARKER } from '@/lib/fees';
import { isStudentProfileComplete } from '@/lib/student-profile';

const OFFLINE_MODE_LABELS: Record<string, string> = {
  CASH: `Offline - Cash ${OFFLINE_PENDING_MARKER}`,
  BANK_TRANSFER: `Offline - Bank Transfer ${OFFLINE_PENDING_MARKER}`,
  CHEQUE: `Offline - Cheque ${OFFLINE_PENDING_MARKER}`,
  UPI_COUNTER: `Offline - Center UPI ${OFFLINE_PENDING_MARKER}`,
};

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
    const offlineMode = typeof body.offlineMode === 'string' ? body.offlineMode.toUpperCase() : '';
    const referenceNo = typeof body.referenceNo === 'string' ? body.referenceNo.trim() : '';
    const remarks = typeof body.note === 'string' ? body.note.trim() : '';

    if (targetIds.length === 0) {
      return NextResponse.json({ message: 'At least one fee payment ID is required' }, { status: 400 });
    }

    const methodLabel = OFFLINE_MODE_LABELS[offlineMode];
    if (!methodLabel) {
      return NextResponse.json({ message: 'Invalid offline payment mode selected' }, { status: 400 });
    }

    if ((offlineMode === 'BANK_TRANSFER' || offlineMode === 'CHEQUE') && !referenceNo) {
      return NextResponse.json(
        { message: 'Please provide the UTR / transaction or cheque reference number' },
        { status: 400 }
      );
    }

    const feeRecords = await prisma.feePayment.findMany({
      where: {
        id: { in: targetIds },
        userId: user.id,
      },
      include: { batch: true },
    });

    if (feeRecords.length !== targetIds.length) {
      return NextResponse.json({ message: 'One or more fee records were not found' }, { status: 404 });
    }

    if (feeRecords.some((r) => r.status === 'PAID')) {
      return NextResponse.json({ message: 'Selected fee installment is already paid' }, { status: 400 });
    }

    const refCode = referenceNo || `OFFLINE-${Date.now().toString().slice(-6)}`;
    const noteText = remarks
      ? `Offline request (${offlineMode}): ${remarks}`
      : `Offline request submitted via ${offlineMode.replace('_', ' ')}`;

    const updatedFees = await prisma.$transaction(
      feeRecords.map((record) =>
        prisma.feePayment.update({
          where: { id: record.id },
          data: {
            method: methodLabel,
            paymentId: refCode,
            note: noteText,
          },
          include: { batch: true },
        })
      )
    );

    const totalAmount = updatedFees.reduce((sum, f) => sum + Number(f.amount || 0), 0);
    const batchName = updatedFees[0]?.batch?.name || 'Course Fee';

    await prisma.notification.create({
      data: {
        userId: user.id,
        title: 'Offline Payment Request Submitted',
        message: `Your offline payment request of ₹${totalAmount.toLocaleString('en-IN')} for ${batchName} (Ref: ${refCode}) is awaiting admin verification.`,
        type: 'INFO',
        link: '/dashboard/student/fees',
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Offline payment request submitted for verification',
      feePayments: updatedFees,
    });
  } catch (error) {
    console.error('Offline payment request error:', error);
    return NextResponse.json({ message: 'Failed to submit offline payment request' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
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
      return NextResponse.json({ message: 'Fee payment ID is required' }, { status: 400 });
    }

    const feeRecords = await prisma.feePayment.findMany({
      where: {
        id: { in: targetIds },
        userId: user.id,
      },
    });

    if (feeRecords.length !== targetIds.length) {
      return NextResponse.json({ message: 'Fee record not found' }, { status: 404 });
    }

    if (feeRecords.some((r) => !isOfflinePendingVerification(r.method, r.status))) {
      return NextResponse.json(
        { message: 'Only pending offline payment requests can be cancelled' },
        { status: 400 }
      );
    }

    const updatedFees = await prisma.$transaction(
      feeRecords.map((record) =>
        prisma.feePayment.update({
          where: { id: record.id },
          data: {
            method: null,
            paymentId: null,
            note: 'Offline request cancelled by student',
          },
          include: { batch: true },
        })
      )
    );

    return NextResponse.json({
      success: true,
      message: 'Offline payment request cancelled',
      feePayments: updatedFees,
    });
  } catch (error) {
    console.error('Cancel offline request error:', error);
    return NextResponse.json({ message: 'Failed to cancel offline payment request' }, { status: 500 });
  }
}
