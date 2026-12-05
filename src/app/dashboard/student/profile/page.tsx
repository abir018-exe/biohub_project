import { prisma } from '@/lib/db';
import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { authOptions } from '@/lib/auth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { User, Mail, Phone, MapPin, Clock, GraduationCap, Users } from 'lucide-react';
import { formatDate } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export default async function StudentProfilePage() {
  const session = await getServerSession(authOptions);
  const sessionUser = (session?.user as any) || {};

  if (!sessionUser?.id) {
    redirect('/auth/login');
  }

  const [dbUser, enrollment] = await Promise.all([
    prisma.user.findUnique({
      where: { id: sessionUser.id },
      include: { preferredBatch: true },
    }),
    prisma.enrollment.findFirst({
      where: { userId: sessionUser.id, isActive: true },
      include: { batch: true, course: true },
      orderBy: { enrolledAt: 'desc' },
    }),
  ]);

  const user = dbUser || sessionUser;
  const currentBatchName = enrollment?.batch?.name || dbUser?.preferredBatch?.name || 'Not assigned';

  return (
    <div className="space-y-8 animate-in">
      <div>
        <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-navy">Student Profile</h1>
        <p className="text-muted-foreground text-sm sm:text-base mt-1">
          Manage your personal and academic details
        </p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6 lg:gap-8 items-start">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader className="border-b border-border/60 pb-4">
              <CardTitle className="text-lg text-navy">Personal Information</CardTitle>
            </CardHeader>
            <CardContent className="grid sm:grid-cols-2 gap-3.5 pt-5">
              <ProfileRow icon={<User className="h-4 w-4" />} label="Full Name" value={user.name || '—'} />
              <ProfileRow icon={<Mail className="h-4 w-4" />} label="Email Address" value={user.email || '—'} />
              <ProfileRow icon={<Phone className="h-4 w-4" />} label="Mobile Number" value={user.phone || '—'} />
              <ProfileRow
                icon={<Users className="h-4 w-4" />}
                label="Guardian's Name"
                value={user.guardianName || '—'}
              />
              <ProfileRow icon={<Phone className="h-4 w-4" />} label="Guardian Contact" value={user.guardianPhone || '—'} />
              <ProfileRow icon={<MapPin className="h-4 w-4" />} label="Address" value={user.address || '—'} />
              <ProfileRow
                icon={<Clock className="h-4 w-4" />}
                label="Date of Birth"
                value={user.dateOfBirth ? formatDate(user.dateOfBirth) : '—'}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b border-border/60 pb-4">
              <CardTitle className="text-lg text-navy">Academic Information</CardTitle>
            </CardHeader>
            <CardContent className="grid sm:grid-cols-2 gap-3.5 pt-5">
              <ProfileRow
                icon={<GraduationCap className="h-4 w-4" />}
                label="Academic Category"
                value={user.academicCategory ? user.academicCategory.replace(/_/g, ' ') : '—'}
              />
              <ProfileRow
                icon={<GraduationCap className="h-4 w-4" />}
                label="Preferred Learning Mode"
                value={user.preferredMode || '—'}
              />
              <ProfileRow
                icon={<GraduationCap className="h-4 w-4" />}
                label="Enrolled Batch"
                value={currentBatchName}
              />
              <ProfileRow
                icon={<GraduationCap className="h-4 w-4" />}
                label="Course"
                value={enrollment?.course?.name || 'Not assigned'}
              />
              <ProfileRow
                icon={<Clock className="h-4 w-4" />}
                label="Account Status"
                value={user.isApproved ? 'Approved' : 'Pending Approval'}
              />
              <ProfileRow
                icon={<Clock className="h-4 w-4" />}
                label="Member Since"
                value={user.createdAt ? formatDate(user.createdAt) : '—'}
              />
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card variant="navy" className="p-7 text-center">
            <div className="flex flex-col items-center gap-3">
              <div className="w-20 h-20 rounded-2xl bg-lime flex items-center justify-center text-navy text-3xl font-heading font-extrabold mb-1 shadow-glow-accent">
                {user.name ? user.name.split(' ').map((n: string) => n[0]).join('').toUpperCase() : '?'}
              </div>
              <h3 className="font-heading font-bold text-white text-lg">{user.name || 'Student'}</h3>
              <p className="text-white/70 text-xs">{user.email || '—'}</p>
              <button className="w-full mt-3 py-2.5 rounded-xl bg-white/10 border border-white/15 text-sm font-semibold text-white hover:bg-lime hover:text-navy transition-colors">
                Edit Profile
              </button>
            </div>
          </Card>

          <Card variant="soft" className="p-6">
            <CardTitle className="text-lg text-navy mb-4">Quick Stats</CardTitle>
            <div className="space-y-1">
              <StatRow label="Enrolled Courses" value={enrollment ? '1' : '0'} />
              <StatRow label="Account Status" value={user.isApproved ? 'Active' : 'Pending'} />
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function ProfileRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 p-3.5 rounded-xl border border-border/70 bg-background/60">
      <div className="w-9 h-9 rounded-xl bg-primary-light flex items-center justify-center text-primary shrink-0">
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">{label}</div>
        <div className="text-sm font-semibold text-navy truncate mt-0.5">{value}</div>
      </div>
    </div>
  );
}

function StatRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between py-2.5 border-b border-primary/10 last:border-0">
      <span className="text-sm text-navy/75">{label}</span>
      <span className="text-sm font-bold text-navy">{value}</span>
    </div>
  );
}
