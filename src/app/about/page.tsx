import Link from 'next/link';
import { PublicNavbar, ContactInfoBar } from '@/components/public/navbar';
import { Footer } from '@/components/public/footer';
import { ArrowRight, BookOpen, Users, Star, Monitor, Microscope, GraduationCap } from 'lucide-react';
import { CellularLatticePattern } from '@/components/ui/bio-decorations';

const TEACHER = {
  name: 'Sourav Gunin',
  qualifications: 'B.Sc Zoology(1st Class), M.Sc Zoology(1st Class), B.Ed(1st Class), CTET qualified, M.Ed(Appearing)',
  experience: '10 Years',
  studentsTaught: '500+',
  rating: '4.7/5',
  bio: 'Premium Biology coaching for Classes 9-12 and Competitive Exams Preparation(JENPUS,NEET,CUET), Graduation with Zoology. Online & offline batches with chapter-wise learning, mock tests, and 1:1 personalized mentorship.',
};

export default function AboutPage() {
  return (
    <div className="bg-background text-foreground min-h-screen">
      <ContactInfoBar />
      <PublicNavbar />

      <main>
        <section className="pt-4 pb-10 sm:pt-8 sm:pb-16 lg:pt-12 lg:pb-24">
          <div className="section-container">
            <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-navy text-white p-5 sm:p-12 mb-7 sm:mb-12 shadow-elevated">
              <CellularLatticePattern className="absolute inset-0 text-white opacity-[0.06]" />
              <div className="relative">
                <nav className="flex items-center gap-2 text-[11px] sm:text-sm text-white/70 mb-3 sm:mb-5">
                  <Link href="/" className="hover:text-lime transition-colors">Home</Link>
                  <span>/</span>
                  <span className="text-lime font-semibold">About the Teacher</span>
                </nav>
                <div className="inline-flex items-center gap-2 px-2.5 py-1 sm:px-3 rounded-full bg-white/10 text-skycyan text-[11px] sm:text-xs font-bold uppercase tracking-wider mb-3 sm:mb-4">
                  <GraduationCap className="w-3.5 h-3.5" />
                  Faculty Profile
                </div>
                <h1 className="heading-xl text-white">About the Teacher</h1>
              </div>
            </div>

            <div className="grid lg:grid-cols-12 gap-6 sm:gap-10 lg:gap-12 items-start">
              <div className="lg:col-span-5 relative animate-in">
                <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden border border-border shadow-elevated bg-white">
                  <img
                    src="/images/sourav-gunin.webp"
                    alt={TEACHER.name}
                    className="w-full aspect-[4/3] sm:aspect-[4/5] lg:aspect-auto lg:h-[460px] max-h-[55dvh] sm:max-h-[65dvh] object-cover object-top"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-navy/85 via-transparent to-transparent" />
                  <div className="absolute bottom-3.5 left-3.5 right-3.5 sm:bottom-5 sm:left-5 sm:right-5 flex items-center gap-3 text-white">
                    <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-lime text-navy flex items-center justify-center shrink-0">
                      <Microscope className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-heading font-bold text-sm sm:text-base">{TEACHER.name}</p>
                      <p className="text-[11px] sm:text-xs text-white/80 line-clamp-2">{TEACHER.qualifications}</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7 space-y-4 sm:space-y-7 animate-in delay-100">
                <div className="bg-white rounded-2xl border border-border/80 p-4 sm:p-7 shadow-card">
                  <h2 className="heading-md text-navy mb-1.5 sm:mb-2">{TEACHER.name}</h2>
                  <p className="text-primary font-semibold text-xs sm:text-sm mb-3 sm:mb-4">{TEACHER.qualifications}</p>
                  <p className="text-muted-foreground text-sm sm:text-base leading-relaxed">{TEACHER.bio}</p>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:gap-4">
                  <StatItem label="Teaching Experience" value={TEACHER.experience} icon={<BookOpen className="w-4 h-4 sm:w-5 sm:h-5" />} />
                  <StatItem label="Students Taught" value={TEACHER.studentsTaught} icon={<Users className="w-4 h-4 sm:w-5 sm:h-5" />} />
                  <StatItem label="Ratings" value={TEACHER.rating} icon={<Star className="w-4 h-4 sm:w-5 sm:h-5" />} />
                  <StatItem label="Learning Modes" value="Online + Offline" icon={<Monitor className="w-4 h-4 sm:w-5 sm:h-5" />} />
                </div>

                <div className="relative overflow-hidden bg-royal-gradient rounded-2xl p-5 sm:p-8 text-white shadow-elevated">
                  <CellularLatticePattern className="absolute inset-0 text-white opacity-[0.06]" />
                  <div className="relative">
                    <h3 className="font-heading text-lg sm:text-2xl font-bold mb-1.5 sm:mb-2">Want to learn from the best?</h3>
                    <p className="text-white/80 mb-4 sm:mb-6 text-xs sm:text-base">
                      Join our Biology batches for Classes 9–12 and NEET preparation.
                    </p>
                    <Link
                      href="/auth/register"
                      className="inline-flex items-center gap-2 bg-lime text-navy px-4 py-2 sm:px-6 sm:py-3 rounded-xl font-bold text-xs sm:text-sm hover:bg-accent-hover transition-colors shadow-glow-accent"
                    >
                      Register Now <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

function StatItem({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <div className="bg-white rounded-2xl border border-border/80 p-3.5 sm:p-5 shadow-card flex items-center gap-2.5 sm:gap-4">
      <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-primary-light text-primary flex items-center justify-center shrink-0">
        {icon}
      </div>
      <div className="min-w-0">
        <span className="font-heading text-base sm:text-xl font-extrabold text-navy block leading-tight tabular-nums truncate">{value}</span>
        <span className="text-muted-foreground text-[11px] sm:text-xs font-medium block truncate">{label}</span>
      </div>
    </div>
  );
}
