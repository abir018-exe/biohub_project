import { NextResponse } from 'next/server';
import { hashPassword } from '@/lib/hash';
import { prisma } from '@/lib/db';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      name,
      email,
      phone,
      guardianName,
      guardianPhone,
      dateOfBirth,
      academicCategory,
      preferredMode,
      preferredBatchId,
      address,
      password,
    } = body;

    if (!email || !password || !name) {
      return NextResponse.json({ message: 'Missing required fields' }, { status: 400 });
    }

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return NextResponse.json({ message: 'Email already registered' }, { status: 409 });
    }

    let validBatchId: string | undefined;
    if (typeof preferredBatchId === 'string' && preferredBatchId.trim().length > 0) {
      const batchExists = await prisma.batch.findUnique({
        where: { id: preferredBatchId.trim() },
        select: { id: true },
      });
      validBatchId = batchExists?.id;
    }

    const hashedPassword = await hashPassword(password);

    const user = await prisma.user.create({
      data: {
        name,
        email,
        phone,
        guardianName,
        guardianPhone,
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined,
        academicCategory: academicCategory || undefined,
        preferredMode: preferredMode || undefined,
        preferredBatchId: validBatchId,
        address,
        password: hashedPassword,
        role: 'STUDENT',
        isApproved: false,
        isActive: true,
      },
    });

    return NextResponse.json(
      { message: 'Registration submitted successfully. Pending admin approval.', userId: user.id },
      { status: 201 }
    );
  } catch (error) {
    console.error('Registration error:', error);
    return NextResponse.json({ message: 'Registration failed' }, { status: 500 });
  }
}
