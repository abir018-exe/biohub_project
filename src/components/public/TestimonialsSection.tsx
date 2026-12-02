import { Star, Medal, TrendingUp } from 'lucide-react';

const TESTIMONIALS = [
  { name: 'Priya Sharma', role: 'NEET 2023 - AIR 247', content: 'BioHub transformed my Biology preparation. The chapter-wise approach and mock tests were exactly what I needed. Dr. Expert\'s teaching style makes complex topics simple.', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=100&q=80', stats: { score: '680/720', rank: 'AIR 247' } },
  { name: 'Rahul Verma', role: 'Class 12 - 98% in Biology', content: 'The offline batches provided the perfect learning environment. Small class sizes meant personal attention. The PPTs and notes are comprehensive and exam-oriented.', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=100&q=80', stats: { score: '98%', rank: 'Board Topper' } },
  { name: 'Anjali Patel', role: 'NEET 2024 Aspirant', content: 'Online classes are so well structured! Recorded sessions help me revise at my own pace. The test analytics show exactly where I need to improve.', avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=100&q=80', stats: { score: '650/720', rank: 'Mock Top 10' } },
];

export function TestimonialsSection() {
  return (
    <section className="py-16 lg:py-24 bg-[#EAF2FF]/45 border-y border-primary/10 relative">
      <div className="relative section-container">
        <div className="max-w-2xl mx-auto text-center mb-14 animate-in">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-border text-navy text-xs font-bold uppercase tracking-wider mb-4 shadow-sm">
            <Star className="w-3.5 h-3.5 text-primary fill-primary" />
            Student Success Stories
          </div>
          <h2 className="heading-lg text-navy mb-3">Trusted by Thousands of Achievers</h2>
          <p className="text-muted-foreground text-base sm:text-lg">Real students, real results, real dreams fulfilled</p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {TESTIMONIALS.map((testimonial, index) => (
            <div key={testimonial.name} className="flex flex-col justify-between bg-white rounded-2xl border border-border/80 p-7 shadow-card hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-300 animate-in" style={{ animationDelay: `${index * 90}ms` }}>
              <div>
                <div className="flex items-center gap-1 mb-5">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 text-primary fill-primary" />
                  ))}
                </div>
                <p className="text-sm sm:text-base text-foreground/90 leading-relaxed mb-7">"{testimonial.content}"</p>
              </div>
              <div>
                <div className="flex items-center gap-3.5 mb-5">
                  <img src={testimonial.avatar} alt={testimonial.name} className="w-12 h-12 rounded-full object-cover ring-2 ring-primary/20" />
                  <div>
                    <p className="font-heading font-bold text-navy text-sm">{testimonial.name}</p>
                    <p className="text-xs text-muted-foreground">{testimonial.role}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2.5 pt-4 border-t border-border/60">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary-light text-primary text-xs font-bold">
                    <Medal className="w-3.5 h-3.5" />
                    {testimonial.stats.score}
                  </div>
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-lime text-navy text-xs font-bold">
                    <TrendingUp className="w-3.5 h-3.5" />
                    {testimonial.stats.rank}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
