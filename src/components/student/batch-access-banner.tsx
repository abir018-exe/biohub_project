import Link from 'next/link';
import { Lock, GraduationCap, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function BatchAccessRequiredCard({ sectionName }: { sectionName: string }) {
  return (
    <div className="rounded-2xl sm:rounded-3xl border border-primary/20 bg-white p-6 sm:p-10 text-center shadow-card">
      <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-primary-light text-primary flex items-center justify-center mx-auto mb-4">
        <Lock className="w-6 h-6" />
      </div>
      <h2 className="font-heading text-lg sm:text-xl font-extrabold text-navy mb-2">
        Batch Enrollment Required
      </h2>
      <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto leading-relaxed mb-6">
        Only students enrolled in a specific batch can access {sectionName}. Join a batch or ask Admin to assign your account to a batch.
      </p>
      <Link href="/dashboard/student/courses" prefetch={false}>
        <Button className="gap-2">
          <GraduationCap className="w-4 h-4" />
          <span>View &amp; Join Batches</span>
          <ArrowRight className="w-4 h-4" />
        </Button>
      </Link>
    </div>
  );
}
