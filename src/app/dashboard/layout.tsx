import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { authOptions } from '@/lib/auth';
import { Clock, Microscope } from 'lucide-react';
import Link from 'next/link';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect('/auth/login');
  }

  const user = session.user as any;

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
          <Link
            href="/api/auth/signout"
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl border border-border text-sm font-semibold text-navy hover:bg-primary-light transition-colors"
          >
            Sign Out
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
