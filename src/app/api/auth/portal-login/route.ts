import { NextResponse } from 'next/server';
import { encode } from 'next-auth/jwt';
import { compare } from 'bcryptjs';
import { prisma } from '@/lib/db';
import {
  ADMIN_SESSION_COOKIE,
  STUDENT_SESSION_COOKIE,
  PORTAL_SESSION_MAX_AGE,
} from '@/lib/auth';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const portal = body.portal === 'admin' ? 'admin' : 'student';

    if (!email || !password) {
      return NextResponse.json({ message: 'Email and password are required' }, { status: 400 });
    }

    const user = await prisma.user.findFirst({
      where: { email: { equals: email, mode: 'insensitive' } },
    });
    if (!user || !user.password) {
      return NextResponse.json({ message: 'Invalid email or password' }, { status: 401 });
    }

    const isPasswordValid = await compare(password, user.password);
    if (!isPasswordValid) {
      return NextResponse.json({ message: 'Invalid email or password' }, { status: 401 });
    }

    if (!user.isActive) {
      return NextResponse.json(
        { message: 'Account is deactivated. Please contact administration.' },
        { status: 403 }
      );
    }

    const isAdminUser = user.role === 'ADMIN' || user.role === 'TEACHER';
    if (portal === 'admin' && !isAdminUser) {
      return NextResponse.json(
        { message: 'This account does not have Admin access. Please select Student Login.' },
        { status: 403 }
      );
    }

    if (portal === 'student' && isAdminUser) {
      return NextResponse.json(
        { message: 'Admin and Teacher accounts must sign in using Admin Login.' },
        { status: 403 }
      );
    }

    const secret = process.env.NEXTAUTH_SECRET;
    if (!secret) {
      return NextResponse.json({ message: 'Auth secret is not configured' }, { status: 500 });
    }

    const jwt = await encode({
      secret,
      maxAge: PORTAL_SESSION_MAX_AGE,
      token: {
        sub: user.id,
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        image: user.image,
        isApproved: user.isApproved,
      },
    });

    const isSecure =
      req.headers.get('x-forwarded-proto') === 'https' || req.url.startsWith('https://');
    const cookieName = portal === 'admin' ? ADMIN_SESSION_COOKIE : STUDENT_SESSION_COOKIE;

    const response = NextResponse.json({
      success: true,
      portal,
      redirectTo: isAdminUser ? '/dashboard/admin' : '/dashboard/student',
    });

    response.cookies.set(cookieName, jwt, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isSecure,
      path: '/',
      maxAge: PORTAL_SESSION_MAX_AGE,
      expires: new Date(Date.now() + PORTAL_SESSION_MAX_AGE * 1000),
    });

    return response;
  } catch (error) {
    console.error('Portal login error:', error);
    return NextResponse.json({ message: 'Authentication failed' }, { status: 500 });
  }
}
