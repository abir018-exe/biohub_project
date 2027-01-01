import { NextRequest, NextResponse } from 'next/server';
import { encode } from 'next-auth/jwt';
import { prisma } from '@/lib/db';
import { getPortalSession, PORTAL_SESSION_MAX_AGE, STUDENT_SESSION_COOKIE } from '@/lib/auth';
import { isStudentProfileComplete, studentProfileSchema } from '@/lib/student-profile';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await getPortalSession('student');
  const sessionUser = session?.user as any;

  if (!sessionUser?.id || sessionUser.role !== 'STUDENT') {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: sessionUser.id },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      dateOfBirth: true,
      guardianName: true,
      guardianPhone: true,
      academicCategory: true,
      preferredMode: true,
      preferredBatchId: true,
      address: true,
    },
  });

  if (!dbUser) {
    return NextResponse.json({ message: 'Student not found' }, { status: 404 });
  }

  return NextResponse.json({
    profile: {
      ...dbUser,
      dateOfBirth: dbUser.dateOfBirth ? dbUser.dateOfBirth.toISOString().split('T')[0] : null,
    },
    isProfileComplete: isStudentProfileComplete(dbUser),
  });
}

export async function PUT(req: NextRequest) {
  const session = await getPortalSession('student');
  const sessionUser = session?.user as any;

  if (!sessionUser?.id || sessionUser.role !== 'STUDENT') {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = studentProfileSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { message: parsed.error.issues[0]?.message || 'Please fill in all required profile details' },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const dob = new Date(data.dateOfBirth);
    if (Number.isNaN(dob.getTime())) {
      return NextResponse.json({ message: 'Please enter a valid date of birth' }, { status: 400 });
    }

    const updatedUser = await prisma.user.update({
      where: { id: sessionUser.id },
      data: {
        name: data.name,
        phone: data.phone,
        dateOfBirth: dob,
        guardianName: data.guardianName,
        guardianPhone: data.guardianPhone,
        academicCategory: data.academicCategory,
        preferredMode: data.preferredMode,
        address: data.address,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        image: true,
        isApproved: true,
        phone: true,
        dateOfBirth: true,
        guardianName: true,
        guardianPhone: true,
        academicCategory: true,
        preferredMode: true,
        preferredBatchId: true,
        address: true,
      },
    });

    const requestedBatchId =
      typeof data.preferredBatchId === 'string' && data.preferredBatchId.trim()
        ? data.preferredBatchId.trim()
        : null;

    if (
      requestedBatchId &&
      updatedUser.preferredBatchId !== requestedBatchId
    ) {
      const targetBatch = await prisma.batch.findUnique({
        where: { id: requestedBatchId },
        select: { id: true, isActive: true },
      });
      if (targetBatch?.isActive) {
        await prisma.batchJoinRequest.upsert({
          where: {
            userId_batchId: {
              userId: updatedUser.id,
              batchId: targetBatch.id,
            },
          },
          update: { status: 'PENDING', updatedAt: new Date() },
          create: {
            userId: updatedUser.id,
            batchId: targetBatch.id,
            status: 'PENDING',
          },
        });
      }
    }

    const response = NextResponse.json({
      success: true,
      isProfileComplete: isStudentProfileComplete(updatedUser),
      profile: {
        name: updatedUser.name,
        email: updatedUser.email,
        phone: updatedUser.phone,
        dateOfBirth: updatedUser.dateOfBirth ? updatedUser.dateOfBirth.toISOString().split('T')[0] : null,
        guardianName: updatedUser.guardianName,
        guardianPhone: updatedUser.guardianPhone,
        academicCategory: updatedUser.academicCategory,
        preferredMode: updatedUser.preferredMode,
        preferredBatchId: updatedUser.preferredBatchId,
        address: updatedUser.address,
      },
    });

    const secret = process.env.NEXTAUTH_SECRET;
    if (secret) {
      const jwt = await encode({
        secret,
        maxAge: PORTAL_SESSION_MAX_AGE,
        token: {
          sub: updatedUser.id,
          id: updatedUser.id,
          name: updatedUser.name,
          email: updatedUser.email,
          role: updatedUser.role,
          image: updatedUser.image,
          isApproved: updatedUser.isApproved,
        },
      });
      const isSecure =
        req.headers.get('x-forwarded-proto') === 'https' || req.url.startsWith('https://');
      response.cookies.set(STUDENT_SESSION_COOKIE, jwt, {
        httpOnly: true,
        sameSite: 'lax',
        secure: isSecure,
        path: '/',
        maxAge: PORTAL_SESSION_MAX_AGE,
        expires: new Date(Date.now() + PORTAL_SESSION_MAX_AGE * 1000),
      });
    }

    return response;
  } catch (error) {
    console.error('Update student profile error:', error);
    return NextResponse.json({ message: 'Failed to save profile' }, { status: 500 });
  }
}
