import { NextResponse } from 'next/server';
import { compare } from 'bcryptjs';
import { getPortalSession } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { hashPassword } from '@/lib/hash';

const ALLOWED_SETTING_KEYS = [
  'instituteName',
  'facultyName',
  'contactPhone',
  'contactEmail',
  'academicYear',
  'admissionsOpen',
  'upiId',
  'offlinePaymentNote',
  'portalNotice',
] as const;

type SettingKey = (typeof ALLOWED_SETTING_KEYS)[number];

const DEFAULT_WEBSITE_SETTINGS: Record<SettingKey, string> = {
  instituteName: 'BioHub Biology LMS',
  facultyName: 'Sourav Gunin',
  contactPhone: '877 756 7597',
  contactEmail: 'souravgunin10@gmail.com',
  academicYear: '2026-27',
  admissionsOpen: 'OPEN',
  upiId: '',
  offlinePaymentNote: 'Pay at BioHub center desk or via UPI and upload reference ID for admin verification.',
  portalNotice: '',
};

async function checkAdmin() {
  const session = await getPortalSession('admin');
  const user = session?.user as any;
  if (!user || (user.role !== 'ADMIN' && user.role !== 'TEACHER')) {
    return null;
  }
  return user;
}

export async function GET() {
  const admin = await checkAdmin();
  if (!admin) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const [dbUser, rows, totalStudents, totalCourses, totalBatches, totalMockTests] =
      await Promise.all([
        prisma.user.findUnique({
          where: { id: admin.id },
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            role: true,
            createdAt: true,
          },
        }),
        prisma.websiteSettings.findMany(),
        prisma.user.count({ where: { role: 'STUDENT' } }),
        prisma.course.count(),
        prisma.batch.count(),
        prisma.mockTest.count(),
      ]);

    const settings: Record<string, string> = { ...DEFAULT_WEBSITE_SETTINGS };
    for (const row of rows) {
      if (row.value !== null && row.value !== undefined) {
        settings[row.key] = row.value;
      }
    }

    const rzpKey = process.env.RAZORPAY_KEY_ID || '';
    const rzpConfigured = Boolean(rzpKey && process.env.RAZORPAY_KEY_SECRET);

    return NextResponse.json({
      profile: dbUser
        ? {
            ...dbUser,
            createdAt: dbUser.createdAt.toISOString(),
          }
        : {
            id: admin.id,
            name: admin.name || 'Institute Admin',
            email: admin.email || '',
            phone: '',
            role: admin.role,
            createdAt: new Date().toISOString(),
          },
      settings,
      summary: {
        totalStudents,
        totalCourses,
        totalBatches,
        totalMockTests,
        razorpayConfigured: rzpConfigured,
        razorpayMode: rzpConfigured
          ? rzpKey.startsWith('rzp_live_')
            ? 'Live Mode'
            : 'Test Mode'
          : 'Not Configured',
      },
    });
  } catch (error) {
    console.error('Admin settings GET error:', error);
    return NextResponse.json({ message: 'Failed to load settings' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const admin = await checkAdmin();
  if (!admin) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const action = body?.action;

    if (action === 'profile') {
      const name = typeof body.name === 'string' ? body.name.trim() : '';
      const phone = typeof body.phone === 'string' ? body.phone.trim() : '';

      if (!name || name.length < 2) {
        return NextResponse.json(
          { message: 'Name must be at least 2 characters long' },
          { status: 400 }
        );
      }

      const updated = await prisma.user.update({
        where: { id: admin.id },
        data: {
          name,
          phone: phone || null,
        },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          role: true,
        },
      });

      return NextResponse.json({
        success: true,
        message: 'Admin profile updated successfully',
        profile: updated,
      });
    }

    if (action === 'password') {
      const currentPassword =
        typeof body.currentPassword === 'string' ? body.currentPassword : '';
      const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';

      if (!currentPassword || !newPassword) {
        return NextResponse.json(
          { message: 'Current password and new password are required' },
          { status: 400 }
        );
      }

      if (newPassword.length < 6) {
        return NextResponse.json(
          { message: 'New password must be at least 6 characters long' },
          { status: 400 }
        );
      }

      const dbUser = await prisma.user.findUnique({
        where: { id: admin.id },
        select: { id: true, password: true },
      });

      if (!dbUser?.password) {
        return NextResponse.json(
          { message: 'Account password record not found' },
          { status: 404 }
        );
      }

      const isValid = await compare(currentPassword, dbUser.password);
      if (!isValid) {
        return NextResponse.json(
          { message: 'Current password is incorrect' },
          { status: 400 }
        );
      }

      const hashedPassword = await hashPassword(newPassword);
      await prisma.user.update({
        where: { id: admin.id },
        data: { password: hashedPassword },
      });

      return NextResponse.json({
        success: true,
        message: 'Password updated successfully',
      });
    }

    if (action === 'website') {
      const incoming = body?.settings;
      if (!incoming || typeof incoming !== 'object') {
        return NextResponse.json({ message: 'Invalid settings payload' }, { status: 400 });
      }

      const updates: Array<{ key: SettingKey; value: string }> = [];
      for (const key of ALLOWED_SETTING_KEYS) {
        if (key in incoming) {
          const rawVal = incoming[key];
          updates.push({
            key,
            value: typeof rawVal === 'string' ? rawVal.trim() : String(rawVal ?? ''),
          });
        }
      }

      await Promise.all(
        updates.map(({ key, value }) =>
          prisma.websiteSettings.upsert({
            where: { key },
            update: { value },
            create: { key, value },
          })
        )
      );

      return NextResponse.json({
        success: true,
        message: 'Institute settings saved successfully',
      });
    }

    return NextResponse.json({ message: 'Unsupported settings action' }, { status: 400 });
  } catch (error) {
    console.error('Admin settings PATCH error:', error);
    return NextResponse.json({ message: 'Failed to save settings' }, { status: 500 });
  }
}
