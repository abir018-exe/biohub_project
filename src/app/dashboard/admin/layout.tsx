import { redirect } from 'next/navigation';
import { getPortalSession } from '@/lib/auth';
import { AdminSidebar } from '@/components/ui/sidebar';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getPortalSession('admin');
  const user = session?.user;

  if (!user || (user.role !== 'ADMIN' && user.role !== 'TEACHER')) {
    redirect('/auth/login?portal=admin');
  }

  return (
    <div className="flex h-[100dvh] bg-background overflow-hidden">
      <AdminSidebar />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <main className="flex-1 overflow-y-auto overflow-x-hidden bg-background pt-[4rem] sm:pt-20 pb-6 sm:pb-8 px-3 sm:px-6 lg:pt-8 lg:px-8">
          <div className="max-w-7xl mx-auto min-w-0">{children}</div>
        </main>
      </div>
    </div>
  );
}
