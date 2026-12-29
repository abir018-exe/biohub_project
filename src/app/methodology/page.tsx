import Link from 'next/link';
import { PublicNavbar, ContactInfoBar } from '@/components/public/navbar';
import { Footer } from '@/components/public/footer';
import { Play, School, Building, Layers, CheckCircle2, Monitor, Sparkles } from 'lucide-react';
import { CellularLatticePattern } from '@/components/ui/bio-decorations';

const METHODOLOGY_STEPS = [
  {
    title: 'Concept-Based Learning',
    description: 'Every Biology concept is taught from fundamentals with NCERT alignment, diagrams, and real-world examples.',
    icon: Play,
  },
  {
    title: 'Chapter-wise Progression',
    description: 'Structured chapter-by-chapter coverage ensures no topic is missed before moving forward.',
    icon: Layers,
  },
  {
    title: 'Dual Learning Modes',
    description: 'Choose between online live classes or offline classroom coaching — both with the same curriculum and faculty.',
    icon: Building,
  },
  {
    title: 'Regular Assessment',
    description: 'Chapter tests, mock tests, and performance analysis keep students on track for school and NEET exams.',
    icon: CheckCircle2,
  },
];

export default function MethodologyPage() {
  return (
    <div className="bg-background text-foreground min-h-screen">
      <ContactInfoBar />
      <PublicNavbar />

      <main>
        <section className="pt-4 pb-10 sm:pt-8 sm:pb-16 lg:pt-12 lg:pb-24">
          <div className="section-container">
            <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-navy text-white p-5 sm:p-12 mb-7 sm:mb-12 shadow-elevated">
              <CellularLatticePattern className="absolute inset-0 text-white opacity-[0.06]" />
              <div className="relative max-w-3xl">
                <nav className="flex items-center gap-2 text-[11px] sm:text-sm text-white/70 mb-3 sm:mb-5">
                  <Link href="/" className="hover:text-lime transition-colors">Home</Link>
                  <span>/</span>
                  <span className="text-lime font-semibold">Teaching Methodology</span>
                </nav>
                <div className="inline-flex items-center gap-2 px-2.5 py-1 sm:px-3 rounded-full bg-white/10 text-skycyan text-[11px] sm:text-xs font-bold uppercase tracking-wider mb-3 sm:mb-4">
                  <Sparkles className="w-3.5 h-3.5" />
                  Academic Framework
                </div>
                <h1 className="heading-xl text-white mb-2 sm:mb-4">Our Teaching Methodology</h1>
                <p className="text-white/80 text-xs sm:text-lg leading-relaxed">
                  A structured, concept-first approach to Biology that combines classroom teaching with modern learning tools — designed for school excellence and NEET success.
                </p>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-6">
              {METHODOLOGY_STEPS.map((step, i) => (
                <MethodStep key={step.title} step={step} number={i + 1} />
              ))}
            </div>

            <div className="mt-8 sm:mt-14 bg-white rounded-2xl sm:rounded-3xl border border-border/80 p-4 sm:p-10 shadow-card">
              <div className="grid lg:grid-cols-2 gap-6 sm:gap-10 items-center">
                <div>
                  <span className="inline-flex items-center gap-2 px-2.5 py-1 sm:px-3 rounded-full bg-primary-light text-primary text-[11px] sm:text-xs font-bold uppercase tracking-wider mb-3 sm:mb-4">
                    Hybrid Flexibility
                  </span>
                  <h2 className="heading-md text-navy mb-4 sm:mb-6">Online &amp; Offline Classes</h2>
                  <div className="space-y-3 sm:space-y-5">
                    <ModeItem
                      title="Live Online Classes"
                      description="Attend live interactive classes from home with meeting links, class reminders, and recorded lectures for revision."
                      icon={<Monitor className="w-4 h-4 sm:w-5 sm:h-5" />}
                    />
                    <ModeItem
                      title="Offline Classroom Coaching"
                      description="Physical classroom batches with dedicated classrooms, batch schedules, and face-to-face faculty interaction."
                      icon={<School className="w-4 h-4 sm:w-5 sm:h-5" />}
                    />
                  </div>
                </div>
                <div className="relative rounded-2xl overflow-hidden border border-border shadow-elevated">
                  <img
                    src="https://images.unsplash.com/photo-1544717298-fa752994628f?auto=format&fit=crop&w=800&q=80"
                    alt="Classroom"
                    className="w-full aspect-[16/10] sm:aspect-[16/9] lg:h-[360px] max-h-[55dvh] object-cover"
                  />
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

function MethodStep({ step, number }: { step: any; number: number }) {
  const Icon = step.icon;
  return (
    <div className="bg-white rounded-2xl border border-border/80 p-4 sm:p-7 shadow-card hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-300">
      <div className="flex items-center justify-between mb-3.5 sm:mb-5">
        <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-primary-light flex items-center justify-center text-primary">
          <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
        </div>
        <span className="font-heading font-extrabold text-xl sm:text-2xl text-primary/25 tabular-nums">0{number}</span>
      </div>
      <h3 className="font-heading text-base sm:text-lg font-bold text-navy mb-1.5 sm:mb-2">{step.title}</h3>
      <p className="text-muted-foreground text-xs sm:text-sm leading-relaxed">{step.description}</p>
    </div>
  );
}

function ModeItem({ title, description, icon }: { title: string; description: string; icon: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 sm:gap-4 p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-[#EAF2FF]/60 border border-primary/10">
      <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-primary text-white flex items-center justify-center shrink-0">
        {icon}
      </div>
      <div>
        <h4 className="font-heading font-bold text-sm sm:text-base text-navy mb-0.5 sm:mb-1">{title}</h4>
        <p className="text-muted-foreground text-xs sm:text-sm leading-relaxed">{description}</p>
      </div>
    </div>
  );
}
