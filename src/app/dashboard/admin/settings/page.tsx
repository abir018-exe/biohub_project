import { redirect } from 'next/navigation';
import { prisma } from '@/lib/db';
import { getPortalSession } from '@/lib/auth';
import {
  AdminSettingsClient,
  AdminWebsiteSettingsMap,
} from './settings-client';

export const dynamic = 'force-dynamic';

const DEFAULT_SETTINGS: AdminWebsiteSettingsMap = {
  instituteName: 'BioHub Biology LMS',
  facultyName: 'Sourav Gunin',
  contactPhone: '877 756 7597',
  contactEmail: 'souravgunin10@gmail.com',
  academicYear: '2026-27',
  admissionsOpen: 'OPEN',
  upiId: '',
  offlinePaymentNote:
    'Pay at BioHub center desk or via UPI and upload reference ID for admin verification.',
  portalNotice: '',
};

export default async function AdminSettingsPage() {
  const session = await getPortalSession('admin');
  const sessionUser = session?.user as any;

  if (!sessionUser || (sessionUser.role !== 'ADMIN' && sessionUser.role !== 'TEACHER')) {
    redirect('/auth/login?portal=admin');
  }

  const [dbUser, rows, totalStudents, totalCourses, totalBatches, totalMockTests] =
    await Promise.all([
      prisma.user.findUnique({
        where: { id: sessionUser.id },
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

  const initialSettings: AdminWebsiteSettingsMap = { ...DEFAULT_SETTINGS };
  for (const row of rows) {
    if (row.key in initialSettings && row.value !== null && row.value !== undefined) {
      initialSettings[row.key as keyof AdminWebsiteSettingsMap] = row.value;
    }
  }

  const rzpKey = process.env.RAZORPAY_KEY_ID || '';
  const rzpConfigured = Boolean(rzpKey && process.env.RAZORPAY_KEY_SECRET);

  return (
    <AdminSettingsClient
      initialProfile={{
        id: dbUser?.id || sessionUser.id,
        name: dbUser?.name || sessionUser.name || 'Institute Admin',
        email: dbUser?.email || sessionUser.email || '',
        phone: dbUser?.phone || '',
        role: dbUser?.role || sessionUser.role || 'ADMIN',
        createdAt: (dbUser?.createdAt || new Date()).toISOString(),
      }}
      initialSettings={initialSettings}
      summary={{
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
      }}
    />
  );
}
