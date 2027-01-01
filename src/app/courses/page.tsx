import { prisma } from '@/lib/db';
import { PublicNavbar, ContactInfoBar } from '@/components/public/navbar';
import { Footer } from '@/components/public/footer';
import { BookOpen } from 'lucide-react';
import { CellularLatticePattern } from '@/components/ui/bio-decorations';
import {
  PublicBatchesCatalog,
  type PublicBatchItem,
} from '@/components/public/PublicBatchesCatalog';

export const dynamic = 'force-dynamic';

export default async function CoursesPage() {
  let batches: PublicBatchItem[] = [];

  try {
    const rows = await prisma.batch.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        code: true,
        category: true,
        mode: true,
        description: true,
        location: true,
      },
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    });

    batches = rows.map((b) => ({
      id: b.id,
      name: b.name,
      code: b.code,
      category: b.category,
      mode: b.mode,
      description: b.description,
      location: b.location,
    }));
  } catch (err) {
    console.error('Failed to load batches for courses page:', err);
  }

  return (
    <div className="bg-background text-foreground min-h-screen">
      <ContactInfoBar />
      <PublicNavbar />

      <main>
        <section className="pt-4 pb-10 sm:pt-8 sm:pb-16 lg:pt-12 lg:pb-24">
          <div className="section-container">
            <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-royal-gradient text-white p-5 sm:p-12 mb-6 sm:mb-10 shadow-elevated">
              <CellularLatticePattern className="absolute inset-0 text-white opacity-[0.06]" />
              <div className="relative max-w-2xl">
                <div className="inline-flex items-center gap-2 px-2.5 py-1 sm:px-3 rounded-full bg-white/10 text-lime text-[11px] sm:text-xs font-bold uppercase tracking-wider mb-3 sm:mb-4">
                  <BookOpen className="w-3.5 h-3.5" />
                  Academic Tracks
                </div>
                <h1 className="heading-xl text-white mb-2 sm:mb-3">Courses &amp; Programs</h1>
                <p className="text-white/80 text-xs sm:text-lg">
                  Choose the right BioHub batch for your academic goals
                </p>
              </div>
            </div>

            <PublicBatchesCatalog batches={batches} showFilters />
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
