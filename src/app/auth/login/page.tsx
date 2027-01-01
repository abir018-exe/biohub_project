'use client';

import { GoogleLoginSection } from '@/components/auth/google-login-button';

import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
  ShieldCheck,
  GraduationCap,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { CellularLatticePattern, DnaHelixIllustration } from '@/components/ui/bio-decorations';
import { ThemeSwitch } from '@/components/theme/theme-switch';
import { motion } from 'framer-motion';
import { AnimatedPanel, SLIDING_SPRING } from '@/components/ui/motion-primitives';

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type LoginFormData = z.infer<typeof loginSchema>;
type LoginPortal = 'student' | 'admin';

export default function LoginPage() {
  const router = useRouter();
  const [portal, setPortal] = useState<LoginPortal>('student');
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requested = params.get('portal');
    if (requested === 'admin' || requested === 'student') {
      setPortal(requested);
    }

    let active = true;
    fetch('/api/auth/session-status', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (requested === 'admin') {
          if (data.adminLoggedIn) router.replace('/dashboard/admin');
          return;
        }
        if (requested === 'student') {
          if (data.studentLoggedIn) router.replace('/dashboard/student');
          return;
        }
        if (data.studentLoggedIn) {
          router.replace('/dashboard/student');
        } else if (data.adminLoggedIn) {
          router.replace('/dashboard/admin');
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [router]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  const handlePortalSelect = (nextPortal: LoginPortal) => {
    setPortal(nextPortal);
    setError(null);
  };

  const onSubmit = async (data: LoginFormData) => {
    setError(null);
    setIsLoading(true);
    try {
      const res = await fetch('/api/auth/portal-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: data.email,
          password: data.password,
          portal,
        }),
      });

      const payload = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(payload.message || 'Invalid email or password');
        return;
      }

      router.push(payload.redirectTo || (portal === 'admin' ? '/dashboard/admin' : '/dashboard/student'));
      router.refresh();
    } catch {
      setError('An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const isAdminPortal = portal === 'admin';

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-3 sm:p-6 lg:p-8">
      <div className="w-full max-w-5xl grid lg:grid-cols-12 rounded-2xl sm:rounded-3xl overflow-hidden bg-white border border-border/80 shadow-elevated animate-in">
        {/* Left Scientific Brand Panel */}
        <div className="lg:col-span-5 relative bg-royal-gradient text-white p-5 sm:p-10 flex flex-col justify-between overflow-hidden">
          <CellularLatticePattern className="absolute inset-0 text-white opacity-[0.06]" />
          <DnaHelixIllustration className="hidden lg:block absolute -right-6 bottom-6 w-44 h-72 opacity-25" />

          <div className="relative">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-xs font-semibold text-white/80 hover:text-lime transition-colors mb-4 sm:mb-8"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to BioHub
            </Link>

            <div className="flex items-center gap-3 mb-4 sm:mb-6">
              <div className="biohub-logo-frame w-11 h-11 sm:w-16 sm:h-16 rounded-xl sm:rounded-2xl bg-white p-1 shadow-md overflow-hidden shrink-0">
                <img
                  src="/images/biohub-logo.jpg?v=2"
                  alt="BioHub Logo"
                  className="w-full h-full object-contain rounded-lg sm:rounded-xl"
                />
              </div>
              <div>
                <span className="font-heading font-extrabold text-lg sm:text-xl tracking-tight block leading-none">
                  BioHub
                </span>
                <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-widest text-skycyan">
                  Biology LMS
                </span>
              </div>
            </div>

            <h2 className="font-heading text-lg sm:text-3xl font-extrabold leading-tight mb-1.5 sm:mb-3">
              {isAdminPortal ? 'Institute Admin Workspace' : 'Your Biology Learning Workspace'}
            </h2>
            <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
              {isAdminPortal
                ? 'Manage student admissions, courses, batches, live classes, study materials, fees, and mock tests.'
                : 'Access live classes, chapter-wise PPTs, notes, video lectures, and NEET mock tests from one unified portal.'}
            </p>
          </div>

          <div className="relative mt-8 pt-6 border-t border-white/15 hidden lg:flex items-center gap-3 text-xs text-white/80">
            <div className="w-9 h-9 rounded-xl bg-lime/15 text-lime flex items-center justify-center shrink-0">
              {isAdminPortal ? <ShieldCheck className="w-4 h-4" /> : <GraduationCap className="w-4 h-4" />}
            </div>
            <span>
              {isAdminPortal
                ? 'Authorized Admin & Faculty Access Only'
                : 'Classes 9–12 & NEET Coaching · Online & Offline'}
            </span>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="lg:col-span-7 p-4 sm:p-10 lg:p-12 flex flex-col justify-center">
          <div className="max-w-md w-full mx-auto">
            {/* Portal Selector: Student Login vs Admin Login */}
            <div className="mb-4 sm:mb-6">
              <div className="flex items-center justify-between gap-2 mb-2">
                <p className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Select Login Portal
                </p>
                <ThemeSwitch compact showLabels />
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3" role="tablist" aria-label="Select Login Portal">
                <button
                  type="button"
                  role="tab"
                  aria-selected={!isAdminPortal}
                  onClick={() => handlePortalSelect('student')}
                  className={`relative flex items-center gap-2 sm:gap-3 p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl border text-left transition-colors duration-200 active:scale-[0.98] ${
                    !isAdminPortal
                      ? 'border-primary text-navy shadow-sm ring-2 ring-primary/15'
                      : 'border-border bg-white text-muted-foreground hover:border-primary/40 hover:text-navy'
                  }`}
                >
                  {!isAdminPortal && (
                    <motion.span
                      layoutId="login-portal-pill"
                      transition={SLIDING_SPRING}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 rounded-xl sm:rounded-2xl bg-primary-light/80"
                    />
                  )}
                  <div
                    className={`relative z-10 w-8 h-8 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                      !isAdminPortal ? 'bg-primary text-white' : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    <GraduationCap className="w-4 h-4" />
                  </div>
                  <div className="relative z-10 min-w-0">
                    <div className="font-heading font-bold text-xs sm:text-sm leading-tight">User Login</div>
                    <div className="text-[10px] sm:text-[11px] opacity-75 truncate">Learning Portal</div>
                  </div>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={isAdminPortal}
                  onClick={() => handlePortalSelect('admin')}
                  className={`relative flex items-center gap-2 sm:gap-3 p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl border text-left transition-colors duration-200 active:scale-[0.98] ${
                    isAdminPortal
                      ? 'border-navy text-white shadow-sm ring-2 ring-navy/20'
                      : 'border-border bg-white text-muted-foreground hover:border-navy/40 hover:text-navy'
                  }`}
                >
                  {isAdminPortal && (
                    <motion.span
                      layoutId="login-portal-pill"
                      transition={SLIDING_SPRING}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 rounded-xl sm:rounded-2xl bg-navy"
                    />
                  )}
                  <div
                    className={`relative z-10 w-8 h-8 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                      isAdminPortal ? 'bg-lime text-navy' : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div className="relative z-10 min-w-0">
                    <div className="font-heading font-bold text-xs sm:text-sm leading-tight">Admin Login</div>
                    <div className="text-[10px] sm:text-[11px] opacity-75 truncate">Admin &amp; Teacher</div>
                  </div>
                </button>
              </div>
            </div>

            <AnimatedPanel panelKey={portal}>
              <div className="mb-4 sm:mb-6">
                <h1 className="font-heading text-xl sm:text-3xl font-extrabold text-navy">
                  {isAdminPortal ? 'Admin Sign In' : 'Welcome back'}
                </h1>
                <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                  {isAdminPortal
                    ? 'Sign in to your admin or faculty account'
                    : 'Sign in with Google to access your student account'}
                </p>
              </div>

            {isAdminPortal ? (
              <>
                {error && (
                  <div className="mb-5 p-3.5 rounded-xl bg-destructive-light border border-destructive/25 text-destructive text-sm font-medium">
                    {error}
                  </div>
                )}

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                  <div className="space-y-2">
                    <Label htmlFor="email">Email Address</Label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-muted-foreground absolute left-3.5 top-3.5" />
                      <Input
                        id="email"
                        type="email"
                        placeholder="admin@biohub.in"
                        {...register('email')}
                        className={`pl-10 ${errors.email ? 'border-destructive focus-visible:ring-destructive/30' : ''}`}
                      />
                    </div>
                    {errors.email && (
                      <p className="text-destructive text-xs font-medium">{errors.email.message}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="password">Password</Label>
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                      >
                        {showPassword ? (
                          <>
                            <EyeOff className="w-3.5 h-3.5" /> Hide
                          </>
                        ) : (
                          <>
                            <Eye className="w-3.5 h-3.5" /> Show
                          </>
                        )}
                      </button>
                    </div>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-muted-foreground absolute left-3.5 top-3.5" />
                      <Input
                        id="password"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="••••••••"
                        {...register('password')}
                        className={`pl-10 ${errors.password ? 'border-destructive focus-visible:ring-destructive/30' : ''}`}
                      />
                    </div>
                    {errors.password && (
                      <p className="text-destructive text-xs font-medium">{errors.password.message}</p>
                    )}
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <label className="flex items-center gap-2 cursor-pointer text-muted-foreground">
                      <input type="checkbox" className="w-4 h-4 rounded border-input text-primary focus:ring-primary" />
                      <span>Remember me</span>
                    </label>
                    <Link href="/auth/forgot-password" prefetch={false} className="text-primary font-semibold hover:underline">
                      Forgot password?
                    </Link>
                  </div>

                  <Button
                    type="submit"
                    variant="secondary"
                    className="w-full h-11 text-sm font-bold"
                    disabled={isLoading}
                  >
                    {isLoading ? 'Signing in...' : 'Sign in to Admin Panel'}
                  </Button>
                </form>
              </>
            ) : (
              <GoogleLoginSection disabled={isLoading} />
            )}

            {!isAdminPortal ? (
              <p className="text-sm text-muted-foreground text-center mt-8 pt-6 border-t border-border/70">
                Don&apos;t have an account?{' '}
                <Link href="/auth/register" prefetch={false} className="text-primary font-bold hover:underline">
                  Register Now
                </Link>
              </p>
            ) : (
              <p className="text-xs text-muted-foreground text-center mt-8 pt-6 border-t border-border/70">
                Need student access instead?{' '}
                <button
                  type="button"
                  onClick={() => handlePortalSelect('student')}
                  className="text-primary font-bold hover:underline"
                >
                  Switch to User Login
                </button>
              </p>
            )}
            </AnimatedPanel>
          </div>
        </div>
      </div>
    </div>
  );
}
