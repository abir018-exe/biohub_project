import { prisma } from '@/lib/db';
import { getPortalSession } from '@/lib/auth';
import { getStudentAccessContext, getStudentContentWhere } from '@/lib/media';
import { Card } from '@/components/ui/card';
import { ClipboardList, Clock, AlertCircle, FileQuestion } from 'lucide-react';
import Link from 'next/link';
import { BatchAccessRequiredCard } from '@/components/student/batch-access-banner';

export const dynamic = 'force-dynamic';

export default async function MockTestsPage() {
  const session = await getPortalSession('student');
  const user = (session?.user as any) || {};
  const access = user.id ? await getStudentAccessContext(user.id) : null;
  const hasAccess = Boolean(access?.isEnrolledStudent);
  const studentWhere =
    user.id && hasAccess ? await getStudentContentWhere(user.id) : { id: '__NO_BATCH_ACCESS__' };

  const tests = hasAccess
    ? await prisma.mockTest.findMany({
        where: {
          ...studentWhere,
          testMode: 'ONLINE',
        },
        include: {
          _count: { select: { attempts: { where: { userId: user.id } }, questions: true } },
        },
        orderBy: { createdAt: 'desc' },
      })
    : [];

  return (
    <div className="space-y-6 sm:space-y-8 animate-in">
      <div>
        <h1 className="font-heading text-xl sm:text-3xl font-extrabold text-navy">Mock Tests</h1>
        <p className="text-muted-foreground text-xs sm:text-base mt-1">
          Practice NEET-style tests assigned to your enrolled batch
        </p>
      </div>

      {!hasAccess ? (
        <BatchAccessRequiredCard sectionName="mock tests" />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {tests.map((test) => (
            <TestCard key={test.id} test={test} />
          ))}
          {tests.length === 0 && (
            <div className="sm:col-span-2 lg:col-span-3 card p-12 text-center">
              <div className="w-14 h-14 rounded-2xl bg-primary-light text-primary flex items-center justify-center mx-auto mb-4">
                <ClipboardList className="h-7 w-7" />
              </div>
              <h3 className="font-heading font-bold text-navy text-lg mb-2">No mock tests available</h3>
              <p className="text-muted-foreground text-sm">
                Mock tests for your batch will be published by your instructor.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function TestCard({ test }: any) {
  const attempted = test._count.attempts > 0;
  return (
    <Card className="p-6 flex flex-col justify-between hover:-translate-y-0.5 group">
      <div>
        <div className="flex items-start justify-between mb-4">
          <div className="w-11 h-11 rounded-xl bg-primary-light flex items-center justify-center text-primary">
            <ClipboardList className="h-5 w-5" />
          </div>
          <BadgeTest status={attempted ? 'Attempted' : 'Not Attempted'} />
        </div>

        <h3 className="font-heading font-bold text-navy text-base leading-snug mb-3 group-hover:text-primary transition-colors">
          {test.title}
        </h3>

        <div className="space-y-2.5 mb-6 p-3.5 rounded-xl bg-background border border-border/60">
          <div className="flex items-center gap-2 text-xs sm:text-sm text-muted-foreground">
            <Clock className="h-4 w-4 text-primary shrink-0" />
            <span>{test.duration} minutes</span>
          </div>
          <div className="flex items-center gap-2 text-xs sm:text-sm text-muted-foreground">
            <FileQuestion className="h-4 w-4 text-primary shrink-0" />
            <span>{test.totalQuestions} questions</span>
          </div>
          {test.negativeMarking && (
            <div className="flex items-center gap-2 text-xs sm:text-sm text-destructive font-medium">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>Negative marking</span>
            </div>
          )}
        </div>
      </div>

      <Link
        href={`/dashboard/student/mock-tests/${test.id}/attempt`}
        className={`w-full py-2.5 px-4 rounded-xl text-sm font-bold transition-all text-center block ${
          attempted
            ? 'bg-lime text-navy hover:bg-accent-hover shadow-sm'
            : 'bg-primary text-white hover:bg-primary-hover shadow-sm'
        }`}
      >
        {attempted ? 'Retry Test' : 'Start Test'}
      </Link>
    </Card>
  );
}

function BadgeTest({ status }: { status: string }) {
  const isAttempted = status === 'Attempted';
  return (
    <span
      className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border ${
        isAttempted
          ? 'bg-success-light text-success border-success/20'
          : 'bg-primary-light text-primary border-primary/20'
      }`}
    >
      {status}
    </span>
  );
}
