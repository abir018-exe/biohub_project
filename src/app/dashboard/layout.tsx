import { redirect } from 'next/navigation';
import Link from 'next/link';
import { headers } from 'next/headers';
import { getPortalSession, PortalType } from '@/lib/auth';
import { Clock, Home, Microscope } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const portalHeader = headers().get('x-biohub-portal');
  const portal: PortalType | undefined =
    portalHeader === 'admin' || portalHeader === 'student' ? portalHeader : undefined;

  const session = await getPortalSession(portal);

  if (!session?.user) {
    redirect(portal === 'admin' ? '/auth/login?portal=admin' : '/auth/login?portal=student');
  }

  const user = session.user;

  if (!user.isApproved && user.role === 'STUDENT') {
    return (
      <div className="bg-background min-h-screen flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-3xl bg-white border border-border/80 shadow-elevated p-8 text-center">
          <div className="w-16 h-16 rounded-2xl bg-primary-light text-primary flex items-center justify-center mx-auto mb-5">
            <Clock className="w-8 h-8" />
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent-light text-navy text-xs font-bold mb-4">
            <Microscope className="w-3.5 h-3.5 text-primary" />
            BioHub Admission Review
          </div>
          <h1 className="text-2xl font-heading font-extrabold text-navy mb-2">Account Pending Approval</h1>
          <p className="text-muted-foreground text-sm leading-relaxed mb-6">
            Your registration has been submitted and is pending admin approval. You will gain access to the student portal once your account is approved.
          </p>
          <p className="text-xs text-muted-foreground mb-6">
            If you believe this is an error, please contact the administration.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-primary-hover transition-colors"
            >
              <Home className="w-4 h-4" />
              Back to Home
            </Link>
            <a
              href="/api/auth/portal-logout?portal=student"
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl border border-border text-sm font-semibold text-navy hover:bg-primary-light transition-colors"
            >
              Sign Out
            </a>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
