import Link from 'next/link';
import { Lock, GraduationCap, ArrowRight, Sparkles } from 'lucide-react';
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
        Only students enrolled in a specific batch can access {sectionName}. Join a batch or try free demo content below.
      </p>
      <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 sm:gap-3">
        <Link href="/dashboard/student/courses" prefetch={false}>
          <Button className="gap-2 w-full sm:w-auto">
            <GraduationCap className="w-4 h-4" />
            <span>View &amp; Join Batches</span>
            <ArrowRight className="w-4 h-4" />
          </Button>
        </Link>
        <Link href="/dashboard/student/demo" prefetch={false}>
          <Button variant="outline" className="gap-2 w-full sm:w-auto">
            <Sparkles className="w-4 h-4 text-primary" />
            <span>Try Free Demo</span>
          </Button>
        </Link>
      </div>
    </div>
  );
}
