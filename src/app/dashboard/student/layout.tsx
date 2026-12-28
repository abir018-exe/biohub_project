import { redirect } from 'next/navigation';
import { getPortalSession } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { isStudentProfileComplete } from '@/lib/student-profile';
import { StudentSidebar } from '@/components/ui/sidebar';
import { StudentLiveNotifications } from '@/components/student/live-notifications';
import { StudentProfileProvider } from '@/components/student/profile-completion-provider';
import { StudentContentShield } from '@/components/student/content-protection-shield';

export const dynamic = 'force-dynamic';

export default async function StudentDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getPortalSession('student');
  const user = session?.user;

  if (!user || user.role !== 'STUDENT') {
    redirect('/auth/login?portal=student');
  }

  const [dbUser, activeBatches] = await Promise.all([
    prisma.user.findUnique({
      where: { id: user.id },
      select: {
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
    }),
    prisma.batch.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        code: true,
        mode: true,
        fee: true,
      },
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    }),
  ]);

  const profileSnapshot = {
    name: dbUser?.name ?? user.name ?? null,
    email: dbUser?.email ?? user.email ?? null,
    phone: dbUser?.phone ?? null,
    dateOfBirth: dbUser?.dateOfBirth ? dbUser.dateOfBirth.toISOString().split('T')[0] : null,
    guardianName: dbUser?.guardianName ?? null,
    guardianPhone: dbUser?.guardianPhone ?? null,
    academicCategory: dbUser?.academicCategory ?? null,
    preferredMode: dbUser?.preferredMode ?? null,
    preferredBatchId: dbUser?.preferredBatchId ?? null,
    address: dbUser?.address ?? null,
  };

  const isComplete = isStudentProfileComplete(dbUser);
  const batchOptions = activeBatches.map((b) => ({
    id: b.id,
    name: b.name,
    code: b.code,
    mode: b.mode,
    fee: b.fee ? Number(b.fee) : null,
  }));

  return (
    <div className="flex h-[100dvh] bg-background overflow-hidden">
      <StudentSidebar />
      <StudentLiveNotifications userId={user.id} />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <main className="flex-1 overflow-y-auto overflow-x-hidden bg-background pt-[4.5rem] sm:pt-20 pb-8 px-3 sm:px-6 lg:pt-8 lg:px-8">
          <div className="max-w-7xl mx-auto min-w-0">
            <StudentProfileProvider
              initialProfile={profileSnapshot}
              initialIsComplete={isComplete}
              batches={batchOptions}
            >
              <StudentContentShield
                studentName={profileSnapshot.name}
                studentEmail={profileSnapshot.email}
              >
                {children}
              </StudentContentShield>
            </StudentProfileProvider>
          </div>
        </main>
      </div>
    </div>
  );
}
