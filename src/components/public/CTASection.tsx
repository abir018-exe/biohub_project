import Link from 'next/link';
import { ArrowRight, ShieldCheck, BookOpen, Medal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CellularLatticePattern } from '@/components/ui/bio-decorations';

const TRUST_BADGES = [
  { icon: ShieldCheck, text: 'Money-back guarantee' },
  { icon: BookOpen, text: 'Lifetime access' },
  { icon: Medal, text: 'Completion certificate' },
];

export function CTASection() {
  return (
    <section className="pb-16 lg:pb-24 pt-4">
      <div className="section-container">
        <div className="relative overflow-hidden rounded-3xl bg-navy-gradient text-white p-8 sm:p-14 lg:p-16 shadow-elevated">
          <CellularLatticePattern className="absolute inset-0 text-white opacity-[0.06]" />
          <div className="relative max-w-3xl mx-auto text-center animate-in">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 border border-white/15 text-lime text-xs sm:text-sm font-bold mb-6">
              <ArrowRight className="w-4 h-4" />
              Limited Seats Available for 2024-25
            </div>
            <h2 className="heading-xl text-white mb-5">Ready to Excel in Biology?</h2>
            <p className="text-white/80 text-base sm:text-lg mb-9 max-w-2xl mx-auto leading-relaxed">
              Join our online or offline batches and start your journey to academic excellence. Early bird discounts available for the first 50 registrations.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center mb-10">
              <Link href="/auth/register">
                <Button variant="accent" size="lg" className="w-full sm:w-auto h-13 px-8 rounded-xl font-bold text-navy group">
                  Register for Admission
                  <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
                </Button>
              </Link>
              <Button variant="outline" size="lg" asChild className="w-full sm:w-auto h-13 px-8 rounded-xl border-white/25 bg-white/10 text-white hover:bg-white hover:text-navy">
                <Link href="/courses">Explore Programs</Link>
              </Button>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-6 text-white/75 text-xs sm:text-sm">
              {TRUST_BADGES.map((badge) => (
                <div key={badge.text} className="flex items-center gap-2">
                  <badge.icon className="w-4 h-4 text-lime" />
                  <span>{badge.text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
