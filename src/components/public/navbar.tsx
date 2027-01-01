'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, Phone, Mail, MapPin, Leaf, ArrowRight, LayoutDashboard } from 'lucide-react';
import { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { ThemeSwitch } from '@/components/theme/theme-switch';
import { PANEL_EASE, SLIDING_SPRING } from '@/components/ui/motion-primitives';

const NAV_LINKS = [
  { name: 'Home', href: '/' },
  { name: 'About', href: '/about' },
  { name: 'Courses', href: '/courses' },
  { name: 'Methodology', href: '/methodology' },
  { name: 'Features', href: '/features' },
  { name: 'Contact', href: '/contact' },
];

const TEACHER_CONTACT = {
  phone: '877 756 7597',
  email: 'souravgunin10@gmail.com',
  address: 'Tentulia-Hakimpur Road, Tentulia, North 24 Pgs, WB, 743286',
};

export function PublicNavbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeSession, setActiveSession] = useState<{
    studentLoggedIn: boolean;
    adminLoggedIn: boolean;
  } | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 12);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/session-status', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data) {
          setActiveSession({
            studentLoggedIn: Boolean(data.studentLoggedIn),
            adminLoggedIn: Boolean(data.adminLoggedIn),
          });
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [pathname]);

  const isSignedIn = Boolean(activeSession?.studentLoggedIn || activeSession?.adminLoggedIn);
  const dashboardHref = activeSession?.studentLoggedIn
    ? '/dashboard/student'
    : '/dashboard/admin';

  return (
    <header
      className={`sticky top-0 z-50 w-full transition-all duration-300 ${
        scrolled
          ? 'bg-white/95 backdrop-blur-md border-b border-border/80 shadow-card'
          : 'bg-background/95 backdrop-blur-sm border-b border-border/50'
      }`}
    >
      <div className="section-container">
        <div className="flex items-center justify-between h-14 sm:h-16 lg:h-[76px]">
          <Link href="/" className="flex items-center gap-2.5 sm:gap-3 group min-w-0" aria-label="BioHub Home">
            <div className="biohub-logo-frame w-10 h-10 sm:w-12 sm:h-12 lg:w-14 lg:h-14 rounded-xl sm:rounded-2xl bg-white border border-border/70 p-0.5 shadow-sm overflow-hidden transition-transform duration-200 group-hover:scale-105 shrink-0">
              <img
                src="/images/biohub-logo.jpg?v=2"
                alt="BioHub Logo"
                className="w-full h-full object-contain rounded-xl"
              />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-heading font-extrabold text-lg sm:text-xl tracking-tight text-navy leading-none">
                BioHub
              </span>
              <span className="text-[9px] sm:text-[10px] font-semibold uppercase tracking-widest text-muted-foreground mt-0.5">
                Biology LMS
              </span>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-1" aria-label="Primary Navigation">
            {NAV_LINKS.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.name}
                  href={link.href}
                  className={`relative px-4 py-2 text-sm font-medium transition-colors duration-200 rounded-xl active:scale-[0.97] ${
                    isActive
                      ? 'text-primary font-semibold'
                      : 'text-muted-foreground hover:text-navy hover:bg-primary-light/50'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="public-nav-pill"
                      transition={SLIDING_SPRING}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 rounded-xl bg-primary-light"
                    />
                  )}
                  <span className="relative z-10">{link.name}</span>
                </Link>
              );
            })}
          </nav>

          <div className="hidden lg:flex items-center gap-3">
            <ThemeSwitch showLabels />
            {isSignedIn ? (
              <Link href={dashboardHref}>
                <Button size="sm" className="h-10 px-5 rounded-xl bg-primary text-white hover:bg-primary-hover shadow-sm hover:shadow-glow">
                  <LayoutDashboard className="w-4 h-4 text-lime" />
                  <span>Go to Dashboard</span>
                </Button>
              </Link>
            ) : (
              <>
                <Link
                  href="/auth/login"
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-navy hover:text-primary hover:bg-primary-light/60 transition-all duration-200"
                >
                  Login
                </Link>
                <Link href="/auth/register">
                  <Button size="sm" className="h-10 px-5 rounded-xl bg-primary text-white hover:bg-primary-hover shadow-sm hover:shadow-glow">
                    <Leaf className="w-4 h-4 text-lime" />
                    Register Now!
                  </Button>
                </Link>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 lg:hidden">
            <ThemeSwitch compact />
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2.5 rounded-xl border border-border bg-card text-navy hover:bg-primary-light/60 transition-colors"
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.24, ease: PANEL_EASE }}
            className="lg:hidden border-t border-border bg-white shadow-elevated overflow-hidden"
          >
            <div className="max-h-[calc(100dvh-3.5rem)] overflow-y-auto">
              <div className="section-container py-5 space-y-2">
            {NAV_LINKS.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.name}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between px-4 py-3 rounded-xl text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-primary-light text-primary'
                      : 'text-foreground hover:bg-primary-light/50'
                  }`}
                >
                  <span>{link.name}</span>
                  <ArrowRight className="w-4 h-4 opacity-50" />
                </Link>
              );
            })}

            <div className="pt-3 mt-2 border-t border-border flex items-center justify-between gap-3 px-1">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Appearance
              </span>
              <ThemeSwitch showLabels />
            </div>

            <div className="pt-4 mt-3 border-t border-border grid grid-cols-1 sm:grid-cols-2 gap-3">
              {isSignedIn ? (
                <Link
                  href={dashboardHref}
                  onClick={() => setMobileMenuOpen(false)}
                  className="sm:col-span-2 flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-primary-hover shadow-sm transition-colors"
                >
                  <LayoutDashboard className="w-4 h-4 text-lime" />
                  Go to Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    href="/auth/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-center px-5 py-3 rounded-xl border border-border text-sm font-semibold text-navy hover:bg-primary-light/50 transition-colors"
                  >
                    Login
                  </Link>
                  <Link
                    href="/auth/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-primary-hover shadow-sm transition-colors"
                  >
                    <Leaf className="w-4 h-4 text-lime" />
                    Register Now!
                  </Link>
                </>
              )}
            </div>

            <div className="pt-4 mt-3 border-t border-border space-y-3">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                <Leaf className="w-3.5 h-3.5 text-primary" />
                Contact Us
              </h3>
              <div className="grid sm:grid-cols-2 gap-2.5 text-sm">
                <div className="flex items-center gap-2.5 text-foreground">
                  <div className="w-8 h-8 rounded-lg bg-primary-light flex items-center justify-center shrink-0">
                    <Phone className="w-3.5 h-3.5 text-primary" />
                  </div>
                  <span className="font-medium">{TEACHER_CONTACT.phone}</span>
                </div>
                <div className="flex items-center gap-2.5 text-foreground">
                  <div className="w-8 h-8 rounded-lg bg-primary-light flex items-center justify-center shrink-0">
                    <Mail className="w-3.5 h-3.5 text-primary" />
                  </div>
                  <span className="font-medium truncate">{TEACHER_CONTACT.email}</span>
                </div>
              </div>
            </div>
            </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

export function ContactInfoBar() {
  return (
    <div className="bg-navy text-white border-b border-white/10">
      <div className="section-container">
        <div className="flex flex-wrap items-center justify-between gap-3 py-2 text-xs sm:text-sm">
          <div className="flex items-center gap-5">
            <div className="flex items-center gap-2 text-white/90">
              <Phone className="w-3.5 h-3.5 text-lime shrink-0" />
              <span className="font-medium">{TEACHER_CONTACT.phone}</span>
            </div>
            <div className="hidden sm:flex items-center gap-2 text-white/90">
              <Mail className="w-3.5 h-3.5 text-skycyan shrink-0" />
              <span className="font-medium">{TEACHER_CONTACT.email}</span>
            </div>
          </div>
          <div className="hidden md:flex items-center gap-2 text-white/75">
            <MapPin className="w-3.5 h-3.5 text-lime shrink-0" />
            <span>{TEACHER_CONTACT.address}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
