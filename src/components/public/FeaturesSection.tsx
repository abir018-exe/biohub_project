import { Video, BookOpen, Zap, ShieldCheck, Award, Globe, Sparkles } from 'lucide-react';

const FEATURES = [
  { Icon: Video, title: 'Live & Recorded Classes', description: 'Interactive online sessions with recorded playback for revision anytime, anywhere.', accent: 'primary' },
  { Icon: BookOpen, title: 'Chapter-wise Materials', description: 'Comprehensive PPTs, detailed notes, and video lectures organized by chapter.', accent: 'secondary' },
  { Icon: Zap, title: 'Mock Tests & Analytics', description: 'NEET-style practice tests with detailed performance analytics and rank tracking.', accent: 'accent' },
  { Icon: ShieldCheck, title: 'Personalized Mentorship', description: 'One-on-one doubt clearing, progress monitoring, and customized study plans.', accent: 'cyan' },
  { Icon: Award, title: 'Offline Classroom Batches', description: 'Traditional classroom learning with small batch sizes for individual attention.', accent: 'primary' },
  { Icon: Globe, title: 'Online + Offline Flexibility', description: 'Choose your preferred mode or switch between online and offline seamlessly.', accent: 'secondary' },
];

export function FeaturesSection() {
  return (
    <section className="py-16 lg:py-24 bg-soft-blue-surface border-y border-primary/10 relative">
      <div className="relative section-container">
        <div className="max-w-2xl mx-auto text-center mb-14 animate-in">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-primary/15 text-primary text-xs font-bold uppercase tracking-wider mb-4 shadow-sm">
            <Sparkles className="w-3.5 h-3.5" />
            Why Choose BioHub
          </div>
          <h2 className="heading-lg text-navy mb-3">Everything You Need to Excel in Biology</h2>
          <p className="text-muted-foreground text-base sm:text-lg">Comprehensive learning ecosystem designed for your success</p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURES.map((feature, index) => (
            <div key={feature.title} className="bg-white rounded-2xl border border-border/80 p-7 shadow-card hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-300 animate-in" style={{ animationDelay: `${index * 70}ms` }}>
              <div className={`icon-${feature.accent} mb-5`}>
                <feature.Icon className="w-5 h-5" />
              </div>
              <h3 className="heading-sm text-navy mb-2.5">{feature.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
