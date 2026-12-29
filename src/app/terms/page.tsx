import type { Metadata } from 'next';
import Link from 'next/link';
import { FileText, UserCheck, BookOpen, ShieldAlert, Mail, Phone, ArrowRight } from 'lucide-react';
import { PublicNavbar, ContactInfoBar } from '@/components/public/navbar';
import { Footer } from '@/components/public/footer';
import { CellularLatticePattern } from '@/components/ui/bio-decorations';

export const metadata: Metadata = {
  title: 'Terms of Service | BioHub Biology LMS',
  description:
    'Terms and conditions governing student enrollment, study materials, and portal usage on BioHub Biology LMS.',
};

const SECTIONS = [
  {
    icon: UserCheck,
    title: '1. Accounts, Eligibility & Admission Approval',
    items: [
      'By accessing or creating an account on BioHub Biology LMS, you agree to comply with these Terms of Service and institute guidelines.',
      'Student accounts (whether registered via admission form or Google Sign-In) are subject to verification and approval by BioHub administration before full batch access is enabled.',
      'Each student account is strictly for individual personal use. Sharing login access or allowing multiple students to use one account is prohibited.',
    ],
  },
  {
    icon: BookOpen,
    title: '2. Study Materials & Intellectual Property',
    items: [
      'All Biology notes, chapter-wise PPTs, recorded video lectures, live class sessions, and mock test questions hosted on BioHub are the proprietary educational content of BioHub Biology LMS and Sourav Gunin.',
      'Enrolled students are granted a limited, non-transferable license to view and study materials solely for personal exam preparation (Classes 9–12, NEET, JENPUS, CUET, and B.Sc Zoology).',
      'Downloading, recording, redistributing, reselling, or publicly sharing BioHub course materials without written permission is strictly prohibited.',
    ],
  },
  {
    icon: FileText,
    title: '3. Classes, Mock Tests & Portal Conduct',
    items: [
      'Students must maintain respectful conduct during live online classes, offline coaching sessions, and doubt-clearing interactions.',
      'Attempting to bypass portal access controls, interfere with platform security, submit automated responses, or misuse test interfaces may result in immediate account suspension.',
      'Batch timings, live class links, and assessment schedules may be updated by faculty with notice inside the student dashboard.',
    ],
  },
  {
    icon: ShieldAlert,
    title: '4. Fees, Suspension & Updates to Terms',
    items: [
      'Batch enrollment and continued access to paid modules depend on timely completion of applicable coaching fees, verified either online or offline by administration.',
      'BioHub reserves the right to deactivate accounts that violate these terms or engage in unauthorized content distribution.',
      'We may update these Terms of Service periodically to reflect academic or platform improvements. Continued use of the LMS constitutes acceptance of the revised terms.',
    ],
  },
];

export default function TermsOfServicePage() {
  return (
    <div className="bg-background text-foreground min-h-screen">
      <ContactInfoBar />
      <PublicNavbar />

      <main>
        <section className="pt-4 pb-10 sm:pt-8 sm:pb-16 lg:pt-12 lg:pb-24">
          <div className="section-container max-w-5xl">
            <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-navy text-white p-5 sm:p-12 mb-6 sm:mb-10 shadow-elevated">
              <CellularLatticePattern className="absolute inset-0 text-white opacity-[0.06]" />
              <div className="relative">
                <nav className="flex items-center gap-2 text-[11px] sm:text-sm text-white/70 mb-3 sm:mb-5">
                  <Link href="/" className="hover:text-lime transition-colors">
                    Home
                  </Link>
                  <span>/</span>
                  <span className="text-lime font-semibold">Terms of Service</span>
                </nav>
                <div className="inline-flex items-center gap-2 px-2.5 py-1 sm:px-3 rounded-full bg-white/10 text-skycyan text-[11px] sm:text-xs font-bold uppercase tracking-wider mb-3 sm:mb-4">
                  <FileText className="w-3.5 h-3.5" />
                  Platform Guidelines
                </div>
                <h1 className="heading-xl text-white">Terms of Service</h1>
                <p className="text-white/75 text-xs sm:text-base mt-2 sm:mt-3 max-w-2xl leading-relaxed">
                  Rules, academic content rights, and acceptable use policies for students and visitors using BioHub Biology LMS.
                </p>
                <p className="text-[11px] sm:text-xs text-white/60 mt-3 sm:mt-4">Last updated: December 28, 2026</p>
              </div>
            </div>

            <div className="space-y-4 sm:space-y-6">
              {SECTIONS.map((section) => (
                <article
                  key={section.title}
                  className="rounded-2xl sm:rounded-3xl bg-white border border-border/80 shadow-card p-4 sm:p-8"
                >
                  <div className="flex items-center gap-3 mb-3 sm:mb-4">
                    <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-primary-light text-primary flex items-center justify-center shrink-0">
                      <section.icon className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                    <h2 className="font-heading font-bold text-base sm:text-xl text-navy">
                      {section.title}
                    </h2>
                  </div>
                  <ul className="space-y-2.5 sm:space-y-3 text-xs sm:text-[15px] text-muted-foreground leading-relaxed pl-1">
                    {section.items.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-primary mt-2 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}

              <div className="rounded-2xl sm:rounded-3xl bg-primary-light/60 border border-primary/15 p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-2.5">
                  <h2 className="font-heading font-bold text-lg sm:text-xl text-navy">
                    Need Clarification on Any Terms?
                  </h2>
                  <p className="text-sm text-muted-foreground max-w-xl">
                    Reach out to Sourav Gunin &amp; the BioHub coaching team for help with admissions, batch access, or policy questions.
                  </p>
                  <div className="flex flex-wrap gap-x-6 gap-y-2 pt-1 text-xs sm:text-sm text-navy font-medium">
                    <span className="inline-flex items-center gap-1.5">
                      <Mail className="w-4 h-4 text-primary" />
                      souravgunin10@gmail.com
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Phone className="w-4 h-4 text-primary" />
                      877 756 7597
                    </span>
                  </div>
                </div>
                <Link
                  href="/privacy"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-white border border-border text-navy text-sm font-semibold hover:bg-primary-light transition-colors shrink-0"
                >
                  <span>View Privacy Policy</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
