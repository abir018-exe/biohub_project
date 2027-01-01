import Link from 'next/link';
import { ArrowRight, BookOpen } from 'lucide-react';
import {
  PublicBatchesCatalog,
  type PublicBatchItem,
} from '@/components/public/PublicBatchesCatalog';

export function CoursesSection({ batches = [] }: { batches?: PublicBatchItem[] }) {
  return (
    <section className="py-16 lg:py-24 relative">
      <div className="section-container">
        <div className="flex flex-col lg:flex-row gap-6 items-start lg:items-end justify-between mb-12 animate-in">
          <div>
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary-light text-primary text-xs font-bold uppercase tracking-wider mb-4">
              <BookOpen className="w-3.5 h-3.5" />
              Our Programs
            </div>
            <h2 className="heading-lg text-navy mb-2">Courses Designed for Every Goal</h2>
            <p className="text-muted-foreground">Choose your learning track based on your academic targets</p>
          </div>
          <Link href="/courses" className="flex items-center gap-2 text-sm font-semibold text-primary hover:underline group">
            View all programs
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>

        <PublicBatchesCatalog batches={batches} />
      </div>
    </section>
  );
}
