import { ShieldCheck, BookOpen, Medal, Users } from 'lucide-react';

const TRUST_BADGES = [
  { icon: ShieldCheck, text: 'Money-back guarantee', desc: 'Risk-free enrollment' },
  { icon: BookOpen, text: 'Lifetime access', desc: 'All materials forever' },
  { icon: Medal, text: 'Completion certificate', desc: 'Verified credential' },
  { icon: Users, text: 'Alumni network', desc: 'Connect with achievers' },
];

export function TrustBadgesSection() {
  return (
    <section className="py-12 lg:py-16 relative">
      <div className="relative section-container">
        <div className="grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {TRUST_BADGES.map((badge, index) => (
            <div key={badge.text} className="bg-white rounded-2xl border border-border/80 p-6 text-center shadow-card hover:shadow-card-hover transition-all duration-300 animate-in" style={{ animationDelay: `${index * 70}ms` }}>
              <div className="w-12 h-12 rounded-2xl bg-primary-light flex items-center justify-center mx-auto mb-4 text-primary">
                <badge.icon className="w-6 h-6" />
              </div>
              <h3 className="font-heading font-bold text-sm sm:text-base text-navy mb-1">{badge.text}</h3>
              <p className="text-xs sm:text-sm text-muted-foreground">{badge.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
