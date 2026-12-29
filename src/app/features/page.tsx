import Link from 'next/link';
import { PublicNavbar, ContactInfoBar } from '@/components/public/navbar';
import { Footer } from '@/components/public/footer';
import { BookOpen, Presentation, FileText, Play, ClipboardList, BarChart3, Zap } from 'lucide-react';
import { CellularLatticePattern } from '@/components/ui/bio-decorations';

const FEATURES = [
  {
    title: 'Chapter-wise Content',
    description: 'Organized Biology content by chapter and topic for Classes 9–12 and NEET.',
    icon: BookOpen,
  },
  {
    title: 'PPT Library',
    description: 'Access chapter-wise PowerPoint presentations for visual learning and revision.',
    icon: Presentation,
  },
  {
    title: 'Notes Library',
    description: 'Comprehensive PDF notes for every chapter, downloadable for offline study.',
    icon: FileText,
  },
  {
    title: 'Video Lectures',
    description: 'Recorded video lectures organized by chapter with progress tracking.',
    icon: Play,
  },
  {
    title: 'Mock Tests',
    description: 'NEET-style timed mock tests with negative marking, accuracy analysis, and rank reporting.',
    icon: ClipboardList,
  },
  {
    title: 'Performance Tracking',
    description: 'Detailed analytics on test scores, accuracy, weak areas, and improvement over time.',
    icon: BarChart3,
  },
];

export default function FeaturesPage() {
  return (
    <div className="bg-background text-foreground min-h-screen">
      <ContactInfoBar />
      <PublicNavbar />

      <main>
        <section className="pt-4 pb-10 sm:pt-8 sm:pb-16 lg:pt-12 lg:pb-24">
          <div className="section-container">
            <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-royal-gradient text-white p-5 sm:p-12 mb-7 sm:mb-12 shadow-elevated">
              <CellularLatticePattern className="absolute inset-0 text-white opacity-[0.06]" />
              <div className="relative max-w-2xl">
                <nav className="flex items-center gap-2 text-[11px] sm:text-sm text-white/70 mb-3 sm:mb-5">
                  <Link href="/" className="hover:text-lime transition-colors">Home</Link>
                  <span>/</span>
                  <span className="text-lime font-semibold">Features</span>
                </nav>
                <div className="inline-flex items-center gap-2 px-2.5 py-1 sm:px-3 rounded-full bg-white/10 text-lime text-[11px] sm:text-xs font-bold uppercase tracking-wider mb-3 sm:mb-4">
                  <Zap className="w-3.5 h-3.5" />
                  Platform Ecosystem
                </div>
                <h1 className="heading-xl text-white mb-2 sm:mb-4">Platform Features</h1>
                <p className="text-white/80 text-xs sm:text-lg leading-relaxed">
                  Everything a Biology student needs — from chapter content to mock tests, fees, and performance analytics.
                </p>
              </div>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-6">
              {FEATURES.map((feature, idx) => (
                <FeatureCard key={feature.title} feature={feature} idx={idx} />
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

function FeatureCard({ feature, idx }: { feature: any; idx: number }) {
  const Icon = feature.icon;
  const isHighlighted = idx % 3 === 1;
  return (
    <div
      className={`rounded-2xl p-4 sm:p-7 transition-all duration-300 hover:-translate-y-0.5 group ${
        isHighlighted
          ? 'bg-[#EAF2FF] border border-primary/15 shadow-card hover:shadow-card-hover'
          : 'bg-white border border-border/80 shadow-card hover:shadow-card-hover'
      }`}
    >
      <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-xl bg-primary text-white flex items-center justify-center mb-3 sm:mb-5 group-hover:scale-105 transition-transform shadow-sm">
        <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
      </div>
      <h3 className="font-heading text-base sm:text-lg font-bold text-navy mb-1.5 sm:mb-2.5">{feature.title}</h3>
      <p className="text-muted-foreground text-xs sm:text-sm leading-relaxed">{feature.description}</p>
    </div>
  );
}
