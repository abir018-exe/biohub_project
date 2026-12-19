import { redirect } from 'next/navigation';
import { getPortalSession } from '@/lib/auth';
import { StudentSidebar } from '@/components/ui/sidebar';
import { StudentLiveNotifications } from '@/components/student/live-notifications';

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

  return (
    <div className="flex h-[100dvh] bg-background overflow-hidden">
      <StudentSidebar />
      <StudentLiveNotifications userId={user.id} />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <main className="flex-1 overflow-y-auto overflow-x-hidden bg-background pt-[4.5rem] sm:pt-20 pb-8 px-3 sm:px-6 lg:pt-8 lg:px-8">
          <div className="max-w-7xl mx-auto min-w-0">{children}</div>
        </main>
      </div>
    </div>
  );
}
