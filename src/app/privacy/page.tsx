import type { Metadata } from 'next';
import Link from 'next/link';
import { Shield, Lock, Database, Bell, Mail, Phone, MapPin, ArrowRight } from 'lucide-react';
import { PublicNavbar, ContactInfoBar } from '@/components/public/navbar';
import { Footer } from '@/components/public/footer';
import { CellularLatticePattern } from '@/components/ui/bio-decorations';

export const metadata: Metadata = {
  title: 'Privacy Policy | BioHub Biology LMS',
  description:
    'Learn how BioHub Biology LMS collects, uses, and safeguards student account, Google Sign-In, and academic progress information.',
};

const SECTIONS = [
  {
    icon: Database,
    title: '1. Information We Collect',
    items: [
      'Account & Identity Details: Full name, email address, and profile image provided during student registration or when signing in with Google.',
      'Academic & Learning Records: Batch enrollments, live class attendance logs, mock test responses and scores, and study progress.',
      'Fee & Payment Records: Fee payment statuses and transaction reference IDs recorded for online (Razorpay) or offline batch fee verification. BioHub does not store credit/debit card numbers or UPI PINs on its servers.',
      'Technical Session Data: Essential HTTP-only authentication cookies required to keep your student or faculty session signed in securely.',
    ],
  },
  {
    icon: Lock,
    title: '2. Google Sign-In & Authentication Data',
    items: [
      'When you choose Continue with Google on the User Login portal, BioHub receives only your basic Google profile information (name, verified email address, and profile avatar) via Supabase Auth.',
      'We use your Google email solely to identify or create your BioHub student account, verify portal access permissions, and protect your learning dashboard.',
      'BioHub never accesses your Gmail inbox, Google Drive files, contacts, or any unrelated Google services, and never sells or shares your data with third-party advertisers.',
    ],
  },
  {
    icon: Bell,
    title: '3. How We Use Your Information',
    items: [
      'Managing student admission review, batch assignments, and approved access to chapter-wise notes, PPTs, recorded video lectures, and mock tests.',
      'Tracking attendance, evaluating test performance, and sending academic updates or batch notifications inside your student dashboard.',
      'Communicating important schedule updates, support responses, or fee status confirmations when you contact our coaching team.',
    ],
  },
  {
    icon: Shield,
    title: '4. Data Protection, Retention & Your Rights',
    items: [
      'Student and academic records are stored in a secured PostgreSQL database with role-based separation between Student and Admin portals.',
      'Access to student profiles, fee entries, and performance analytics is restricted to authorized BioHub faculty and administration.',
      'You may request correction of your profile information or deletion of your student account at any time by emailing or calling us using the contact details below.',
    ],
  },
];

export default function PrivacyPolicyPage() {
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
                  <span className="text-lime font-semibold">Privacy Policy</span>
                </nav>
                <div className="inline-flex items-center gap-2 px-2.5 py-1 sm:px-3 rounded-full bg-white/10 text-skycyan text-[11px] sm:text-xs font-bold uppercase tracking-wider mb-3 sm:mb-4">
                  <Shield className="w-3.5 h-3.5" />
                  Legal &amp; Data Protection
                </div>
                <h1 className="heading-xl text-white">Privacy Policy</h1>
                <p className="text-white/75 text-xs sm:text-base mt-2 sm:mt-3 max-w-2xl leading-relaxed">
                  How BioHub Biology LMS handles your personal details, Google Sign-In credentials, and academic learning data.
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
                    Questions or Data Requests?
                  </h2>
                  <p className="text-sm text-muted-foreground max-w-xl">
                    If you have questions about this Privacy Policy or wish to update or remove your account data, contact BioHub Administration directly.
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
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-primary" />
                      Tentulia-Hakimpur Road, Tentulia, North 24 Pgs, WB, 743286
                    </span>
                  </div>
                </div>
                <Link
                  href="/contact"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-primary text-white text-sm font-semibold hover:bg-primary/90 transition-colors shrink-0"
                >
                  <span>Contact Us</span>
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
