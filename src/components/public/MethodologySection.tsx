import { Brain, BookOpen, BarChart2, TrendingUp, Leaf } from 'lucide-react';

const STEPS = [
  { step: '01', icon: Brain, title: 'Concept Clarity', desc: 'Deep dive into fundamentals with visual learning & real-world applications', color: 'primary' },
  { step: '02', icon: BookOpen, title: 'Structured Practice', desc: 'Chapter-wise exercises, DPPs, and progressive difficulty levels', color: 'secondary' },
  { step: '03', icon: BarChart2, title: 'Smart Assessment', desc: 'AI-powered analytics, weak area identification & personalized feedback', color: 'accent' },
  { step: '04', icon: TrendingUp, title: 'Exam Readiness', desc: 'Full-length mocks, time management strategies & rank optimization', color: 'cyan' },
];

export function MethodologySection() {
  return (
    <section className="py-16 lg:py-24 relative">
      <div className="relative section-container">
        <div className="max-w-2xl mx-auto text-center mb-14 animate-in">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary-light text-primary text-xs font-bold uppercase tracking-wider mb-4">
            <Leaf className="w-3.5 h-3.5" />
            Our Learning Methodology
          </div>
          <h2 className="heading-lg text-navy mb-3">A Proven 4-Step Approach to Mastery</h2>
          <p className="text-muted-foreground text-base sm:text-lg">Designed by expert educators to build deep conceptual understanding and exam readiness</p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {STEPS.map((item, index) => (
            <div key={item.step} className="relative bg-white rounded-2xl border border-border/80 p-7 shadow-card hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-300 animate-in" style={{ animationDelay: `${index * 90}ms` }}>
              <div className="flex items-center justify-between mb-6">
                <div className={`icon-${item.color}`}>
                  <item.icon className="w-5 h-5" />
                </div>
                <span className="font-heading text-3xl font-extrabold text-primary/20 tabular-nums">{item.step}</span>
              </div>
              <div className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider mb-3 bg-primary-light text-primary">
                Step {item.step}
              </div>
              <h3 className="heading-sm text-navy mb-2.5">{item.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
