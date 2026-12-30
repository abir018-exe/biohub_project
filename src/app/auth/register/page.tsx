'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, CheckCircle2, Sparkles } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { CellularLatticePattern } from '@/components/ui/bio-decorations';
import { GoogleLoginSection } from '@/components/auth/google-login-button';
import { ThemeSwitch } from '@/components/theme/theme-switch';

const ONBOARDING_STEPS = [
  'Sign up in one click using your Google account',
  'Complete your personal & academic profile inside the portal (or skip for later)',
  'Complete your profile whenever you are ready to buy or join any batch',
];

export default function RegisterPage() {
  const router = useRouter();

  useEffect(() => {
    let active = true;
    fetch('/api/auth/session-status', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.studentLoggedIn) {
          router.replace('/dashboard/student');
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [router]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center py-5 px-3 sm:py-8 sm:px-6 lg:py-12">
      <div className="w-full max-w-xl">
        <div className="flex items-center justify-between mb-4 sm:mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm font-semibold text-muted-foreground hover:text-primary transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            Back to BioHub
          </Link>
          <div className="flex items-center gap-2.5">
            <ThemeSwitch compact />
            <div className="flex items-center gap-2">
              <div className="biohub-logo-frame w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-white border border-border/70 p-0.5 overflow-hidden shrink-0 shadow-sm">
                <img
                  src="/images/biohub-logo.jpg?v=2"
                  alt="BioHub Logo"
                  className="w-full h-full object-contain rounded-lg"
                />
              </div>
              <span className="font-heading font-extrabold text-sm sm:text-base text-navy">BioHub</span>
            </div>
          </div>
        </div>

        <Card className="overflow-hidden shadow-elevated border-border/80">
          <div className="relative bg-royal-gradient text-white px-5 py-5 sm:px-8 sm:py-7">
            <CellularLatticePattern className="absolute inset-0 text-white opacity-[0.06]" />
            <div className="relative">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 sm:py-1 rounded-full bg-white/10 text-lime text-[10px] sm:text-[11px] font-bold uppercase tracking-wider mb-1.5 sm:mb-2">
                <Sparkles className="w-3 h-3" />
                Registration Portal
              </div>
              <h1 className="font-heading text-xl sm:text-3xl font-extrabold text-white">
                User Registration
              </h1>
              <p className="text-xs sm:text-sm text-white/80 mt-1">
                Create your student account quickly using Google
              </p>
            </div>
          </div>

          <CardContent className="p-4 sm:p-8 space-y-4 sm:space-y-6">
            <div className="space-y-2.5 sm:space-y-3">
              {ONBOARDING_STEPS.map((step) => (
                <div key={step} className="flex items-start gap-2 sm:gap-2.5 text-xs sm:text-sm text-muted-foreground">
                  <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <span>{step}</span>
                </div>
              ))}
            </div>

            <GoogleLoginSection mode="register" />

            <div className="text-center pt-4 border-t border-border/70">
              <p className="text-sm text-muted-foreground">
                Already have an account?{' '}
                <Link href="/auth/login" prefetch={false} className="text-primary font-bold hover:underline">
                  Sign in
                </Link>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
