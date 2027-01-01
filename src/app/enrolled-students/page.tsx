import type { Metadata } from 'next';
import Link from 'next/link';
import { Users } from 'lucide-react';
import { prisma } from '@/lib/db';
import { PublicNavbar, ContactInfoBar } from '@/components/public/navbar';
import { Footer } from '@/components/public/footer';
import { CellularLatticePattern } from '@/components/ui/bio-decorations';
import {
  EnrolledStudentsClient,
  type PublicEnrolledStudent,
} from '@/components/public/EnrolledStudentsClient';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'Enrolled Students | BioHub Biology LMS',
  description:
    'Public directory of enrolled students with their class and active BioHub batch.',
};

const CATEGORY_LABELS: Record<string, string> = {
  CLASS_9: 'Class 9',
  CLASS_10: 'Class 10',
  CLASS_11: 'Class 11',
  CLASS_12: 'Class 12',
  NEET_FOUNDATION: 'NEET Foundation',
  NEET_DROPPER: 'NEET Dropper',
  NEET_TARGET: 'NEET Target',
  JENPAS_UG: 'JENPAS UG',
  BSC_ZOOLOGY: 'B. Sc. Zoology',
};

function formatClassLabel(category?: string | null): string {
  if (!category) return 'Not specified';
  return CATEGORY_LABELS[category] || category.replace(/_/g, ' ');
}

export default async function EnrolledStudentsPage() {
  let students: PublicEnrolledStudent[] = [];

  try {
    const rows = await prisma.user.findMany({
      where: {
        role: 'STUDENT',
        isActive: true,
        isApproved: true,
        OR: [
          { enrollments: { some: { isActive: true } } },
          { preferredBatchId: { not: null } },
        ],
      },
      select: {
        id: true,
        name: true,
        academicCategory: true,
        preferredBatch: {
          select: {
            name: true,
            category: true,
            mode: true,
          },
        },
        enrollments: {
          where: { isActive: true },
          select: {
            batch: {
              select: {
                name: true,
                category: true,
                mode: true,
              },
            },
          },
          orderBy: { enrolledAt: 'desc' },
        },
      },
      orderBy: { name: 'asc' },
    });

    students = rows.map((row) => {
      const batchList = row.enrollments.map((e) => e.batch).filter(Boolean);
      const activeBatch = batchList[0] ?? row.preferredBatch ?? null;
      const batchNames = Array.from(
        new Set([
          ...batchList.map((b) => b.name),
          ...(row.preferredBatch?.name ? [row.preferredBatch.name] : []),
        ])
      );
      return {
        id: row.id,
        name: row.name?.trim() || 'BioHub Student',
        classLabel: formatClassLabel(row.academicCategory || activeBatch?.category),
        batchName: batchNames.join(', ') || 'Assigned Batch',
        batchMode: activeBatch?.mode || null,
      };
    });
  } catch (err) {
    console.error('Failed to load enrolled students directory:', err);
  }

  return (
    <div className="bg-background text-foreground min-h-screen">
      <ContactInfoBar />
      <PublicNavbar />

      <main>
        <section className="pt-4 pb-10 sm:pt-8 sm:pb-16 lg:pt-12 lg:pb-24">
          <div className="section-container">
            <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-navy text-white p-5 sm:p-12 mb-6 sm:mb-10 shadow-elevated">
              <CellularLatticePattern className="absolute inset-0 text-white opacity-[0.06]" />
              <div className="relative">
                <nav className="flex items-center gap-2 text-[11px] sm:text-sm text-white/70 mb-3 sm:mb-5">
                  <Link href="/" className="hover:text-lime transition-colors">
                    Home
                  </Link>
                  <span>/</span>
                  <span className="text-lime font-semibold">Enrolled Students</span>
                </nav>
                <div className="inline-flex items-center gap-2 px-2.5 py-1 sm:px-3 rounded-full bg-white/10 text-skycyan text-[11px] sm:text-xs font-bold uppercase tracking-wider mb-3 sm:mb-4">
                  <Users className="w-3.5 h-3.5" />
                  Student Directory
                </div>
                <h1 className="heading-xl text-white">Enrolled Students</h1>
                <p className="text-white/75 text-xs sm:text-base mt-2 sm:mt-3 max-w-2xl leading-relaxed">
                  Students currently enrolled across BioHub Biology batches for Classes 9–12 and competitive tracks.
                </p>
              </div>
            </div>

            <EnrolledStudentsClient students={students} />
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
