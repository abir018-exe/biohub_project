import { NextResponse } from 'next/server';
import { getPortalSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const [studentSession, adminSession] = await Promise.all([
    getPortalSession('student'),
    getPortalSession('admin'),
  ]);

  return NextResponse.json(
    {
      studentLoggedIn: Boolean(studentSession?.user?.id),
      adminLoggedIn: Boolean(adminSession?.user?.id),
      studentName: studentSession?.user?.name || null,
      adminName: adminSession?.user?.name || null,
    },
    {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate',
      },
    }
  );
}
