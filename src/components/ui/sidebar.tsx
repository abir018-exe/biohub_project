'use client';

import * as React from 'react';
import {
  User,
  Users,
  GraduationCap,
  Play,
  FileText,
  BarChart3,
  CreditCard,
  Bell,
  Calendar,
  Settings,
  LogOut,
  ChevronRight,
  LayoutDashboard,
  Upload,
  ClipboardList,
  Activity,
  Menu,
  X,
  Trophy,
  Sparkles,
  Home,
  ArrowUpRight,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { ThemeSwitch } from '@/components/theme/theme-switch';
import { PANEL_EASE, SLIDING_SPRING } from '@/components/ui/motion-primitives';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface SidebarItem {
  label: string;
  href: string;
  icon: React.ElementType;
  items?: SidebarItem[];
}

const SIDEBAR_ITEMS: SidebarItem[] = [
  { label: 'Dashboard', href: '/dashboard/admin', icon: LayoutDashboard },
  { label: 'Users', href: '/dashboard/admin/users', icon: User },
  { label: 'Students', href: '/dashboard/admin/students', icon: Users },
  { label: 'Courses', href: '/dashboard/admin/courses', icon: GraduationCap },
  { label: 'Batches', href: '/dashboard/admin/batches', icon: LayoutDashboard },
  { label: 'Live Classes', href: '/dashboard/admin/live-classes', icon: Play },
  { label: 'PPTs', href: '/dashboard/admin/ppts', icon: Upload },
  { label: 'Notes', href: '/dashboard/admin/notes', icon: FileText },
  { label: 'Videos', href: '/dashboard/admin/videos', icon: Play },
  { label: 'Mock Tests', href: '/dashboard/admin/mock-tests', icon: ClipboardList },
  { label: 'Demo Content', href: '/dashboard/admin/demo', icon: Sparkles },
  { label: 'Results', href: '/dashboard/admin/results', icon: BarChart3 },
  { label: 'Toppers', href: '/dashboard/admin/toppers', icon: Trophy },
  { label: 'Fees', href: '/dashboard/admin/fees', icon: CreditCard },
  { label: 'Attendance', href: '/dashboard/admin/attendance', icon: Activity },
  { label: 'Notifications', href: '/dashboard/admin/notifications', icon: Bell },
  { label: 'Calendar', href: '/dashboard/admin/calendar', icon: Calendar },
  { label: 'Reports', href: '/dashboard/admin/reports', icon: BarChart3 },
  { label: 'Settings', href: '/dashboard/admin/settings', icon: Settings },
];

const STUDENT_SIDEBAR_ITEMS: SidebarItem[] = [
  { label: 'Dashboard', href: '/dashboard/student', icon: LayoutDashboard },
  { label: 'My Courses', href: '/dashboard/student/courses', icon: GraduationCap },
  { label: 'Demo Library', href: '/dashboard/student/demo', icon: Sparkles },
  { label: 'Live Classes', href: '/dashboard/student/live-classes', icon: Play },
  { label: 'Study Materials', href: '/dashboard/student/study-materials', icon: FileText },
  { label: 'PPT Library', href: '/dashboard/student/ppts', icon: Upload },
  { label: 'Notes Library', href: '/dashboard/student/notes', icon: FileText },
  { label: 'Video Lectures', href: '/dashboard/student/videos', icon: Play },
  { label: 'Mock Tests', href: '/dashboard/student/mock-tests', icon: ClipboardList },
  { label: 'Results', href: '/dashboard/student/results', icon: BarChart3 },
  { label: 'Attendance', href: '/dashboard/student/attendance', icon: Activity },
  { label: 'Notifications', href: '/dashboard/student/notifications', icon: Bell },
  { label: 'Calendar', href: '/dashboard/student/calendar', icon: Calendar },
  { label: 'Profile', href: '/dashboard/student/profile', icon: User },
];

const SIDEBAR_WIDTH = 'w-68';

interface SidebarShellProps {
  items: SidebarItem[];
  portalTitle: string;
  portalSubtitle: string;
  badgeText: string;
  dashboardHref: string;
  logoutHref: string;
}

function SidebarContent({
  items,
  portalTitle,
  portalSubtitle,
  badgeText,
  dashboardHref,
  onRequestLogout,
  onNavigate,
  layoutPrefix,
}: SidebarShellProps & {
  onRequestLogout: () => void;
  onNavigate?: () => void;
  layoutPrefix: string;
}) {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col bg-navy text-white">
      <div className="px-5 py-5 border-b border-white/10">
        <Link href={dashboardHref} prefetch={false} className="flex items-center gap-3 group" onClick={onNavigate}>
          <div className="biohub-logo-frame h-12 w-12 rounded-2xl bg-white p-0.5 shadow-sm overflow-hidden shrink-0">
            <img
              src="/images/biohub-logo.jpg?v=2"
              alt="BioHub Logo"
              className="h-full w-full object-contain rounded-xl"
            />
          </div>
          <div>
            <span className="font-heading font-extrabold text-lg tracking-tight text-white block leading-none">
              BioHub
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-widest text-skycyan">
              {portalTitle}
            </span>
          </div>
        </Link>
      </div>

      <div className="px-3 pt-3">
        <Link
          href="/"
          prefetch={false}
          onClick={onNavigate}
          className="flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl bg-white/[0.08] hover:bg-lime hover:text-[#101C36] text-white border border-white/10 transition-all duration-200 group active:scale-[0.98]"
        >
          <span className="flex items-center gap-2.5 text-xs font-bold tracking-wide">
            <Home className="h-4 w-4 text-lime group-hover:text-[#101C36] transition-colors shrink-0" />
            <span>Back to Home</span>
          </span>
          <ArrowUpRight className="h-3.5 w-3.5 opacity-70 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0" />
        </Link>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1 scrollbar-hide" aria-label={portalTitle}>
        {items.map((item) => (
          <SidebarLink
            key={item.label}
            item={item}
            pathname={pathname}
            onNavigate={onNavigate}
            layoutPrefix={layoutPrefix}
          />
        ))}
      </nav>

      <div className="p-4 border-t border-white/10 mt-auto space-y-3">
        <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/[0.05] border border-white/10">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-white/75">
            Theme
          </span>
          <ThemeSwitch surface="dark" compact showLabels />
        </div>
        <div className="flex items-center gap-3 px-3 py-3 rounded-2xl bg-white/[0.06] border border-white/10">
          <div className="h-9 w-9 rounded-xl bg-lime flex items-center justify-center text-navy text-xs font-extrabold shrink-0">
            {badgeText}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-bold text-white truncate">{portalTitle}</div>
            <div className="text-[11px] text-white/60 truncate">{portalSubtitle}</div>
          </div>
          <button
            type="button"
            onClick={onRequestLogout}
            title="Sign out"
            aria-label="Sign out"
            className="p-2 rounded-lg text-white/70 hover:text-lime hover:bg-white/10 transition-colors"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

function ResponsiveSidebarShell(props: SidebarShellProps) {
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [logoutDialogOpen, setLogoutDialogOpen] = React.useState(false);
  const [loggingOut, setLoggingOut] = React.useState(false);

  const handleRequestLogout = () => {
    setMobileOpen(false);
    setLogoutDialogOpen(true);
  };

  const handleConfirmLogout = () => {
    setLoggingOut(true);
    window.location.assign(props.logoutHref);
  };

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="lg:w-[244px] xl:w-[264px] flex-shrink-0 h-[100dvh] hidden lg:block border-r border-navy/10 shadow-elevated z-20">
        <SidebarContent {...props} onRequestLogout={handleRequestLogout} layoutPrefix="desktop" />
      </aside>

      {/* Mobile Top Bar + Slide-over Drawer */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-40 h-[52px] sm:h-16 bg-white/95 backdrop-blur-md border-b border-border px-3 sm:px-4 flex items-center justify-between shadow-card">
        <Link href={props.dashboardHref} prefetch={false} className="flex items-center gap-2 min-w-0">
          <div className="biohub-logo-frame h-8 w-8 sm:h-11 sm:w-11 rounded-lg sm:rounded-xl bg-white border border-border/70 p-0.5 overflow-hidden shrink-0">
            <img
              src="/images/biohub-logo.jpg?v=2"
              alt="BioHub Logo"
              className="h-full w-full object-contain rounded-md sm:rounded-lg"
            />
          </div>
          <div className="min-w-0">
            <span className="font-heading font-extrabold text-sm sm:text-base text-navy block leading-none">
              BioHub
            </span>
            <span className="text-[9px] sm:text-[10px] font-semibold uppercase tracking-wider text-primary truncate block">
              {props.portalTitle}
            </span>
          </div>
        </Link>
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <Link
            href="/"
            prefetch={false}
            aria-label="Go to Home Page"
            title="Go to Home Page"
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl border border-border bg-card text-navy hover:bg-primary-light hover:text-primary text-xs font-semibold transition-colors active:scale-[0.97] shrink-0"
          >
            <Home className="h-4 w-4 text-primary" />
            <span className="hidden sm:inline">Home</span>
          </Link>
          <ThemeSwitch compact />
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="p-1.5 sm:p-2.5 rounded-xl border border-border bg-card text-navy hover:bg-primary-light transition-colors shrink-0"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="fixed inset-0 bg-navy/60 backdrop-blur-sm"
              onClick={() => setMobileOpen(false)}
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.28, ease: PANEL_EASE }}
              className="relative w-64 sm:w-72 max-w-[85vw] h-[100dvh] shadow-elevated z-10"
            >
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="absolute top-4 right-3 z-20 p-2 rounded-xl bg-white/10 text-white hover:bg-white/20 transition-colors"
                aria-label="Close navigation menu"
              >
                <X className="h-4 w-4" />
              </button>
              <SidebarContent
                {...props}
                onRequestLogout={handleRequestLogout}
                onNavigate={() => setMobileOpen(false)}
                layoutPrefix="mobile"
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Logout Confirmation Dialog */}
      <Dialog
        open={logoutDialogOpen}
        onOpenChange={(open) => {
          if (!loggingOut) setLogoutDialogOpen(open);
        }}
      >
        <DialogContent className="sm:max-w-md border-border">
          <DialogHeader>
            <div className="w-11 h-11 rounded-2xl bg-destructive-light text-destructive flex items-center justify-center mb-2">
              <LogOut className="h-5 w-5" />
            </div>
            <DialogTitle className="font-heading text-xl text-navy">
              Log out of {props.portalTitle}?
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground leading-relaxed pt-1">
              Are you sure you want to log out? You will need to sign in again to access your {props.portalTitle.toLowerCase()}.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setLogoutDialogOpen(false)}
              disabled={loggingOut}
              className="w-full sm:w-auto"
            >
              Stay Logged In
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirmLogout}
              disabled={loggingOut}
              className="w-full sm:w-auto"
            >
              <LogOut className="h-4 w-4" />
              {loggingOut ? 'Logging out...' : 'Yes, Log Out'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function AdminSidebar() {
  return (
    <ResponsiveSidebarShell
      items={SIDEBAR_ITEMS}
      portalTitle="Admin Panel"
      portalSubtitle="BioHub Institute"
      badgeText="AD"
      dashboardHref="/dashboard/admin"
      logoutHref="/api/auth/portal-logout?portal=admin"
    />
  );
}

export function StudentSidebar() {
  return (
    <ResponsiveSidebarShell
      items={STUDENT_SIDEBAR_ITEMS}
      portalTitle="Student Portal"
      portalSubtitle="BioHub Institute"
      badgeText="ST"
      dashboardHref="/dashboard/student"
      logoutHref="/api/auth/portal-logout?portal=student"
    />
  );
}

function SidebarLink({
  item,
  pathname,
  onNavigate,
  layoutPrefix,
}: {
  item: SidebarItem;
  pathname: string;
  onNavigate?: () => void;
  layoutPrefix: string;
}) {
  const hasChildren = item.items && item.items.length > 0;
  const isRootDashboard = item.href === '/dashboard/admin' || item.href === '/dashboard/student';
  const isActive = isRootDashboard
    ? pathname === item.href
    : pathname === item.href || pathname.startsWith(`${item.href}/`);

  return (
    <div>
      {hasChildren ? (
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between group">
            <Link
              href={item.href}
              prefetch={false}
              onClick={onNavigate}
              className={cn(
                'relative flex-1 flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors duration-200 active:scale-[0.98]',
                isActive
                  ? 'text-white font-semibold'
                  : 'text-white/70 hover:bg-white/[0.08] hover:text-white'
              )}
            >
              {isActive && (
                <motion.span
                  layoutId={`sidebar-pill-${layoutPrefix}`}
                  transition={SLIDING_SPRING}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-xl bg-primary shadow-sm"
                />
              )}
              <item.icon className={cn('relative z-10 h-4 w-4 shrink-0', isActive ? 'text-lime' : 'text-white/60')} />
              <span className="relative z-10">{item.label}</span>
            </Link>
            <ChevronRight className="h-4 w-4 shrink-0 text-white/50" />
          </div>
          <div className="ml-8 space-y-0.5">
            {item.items?.map((sub) => (
              <Link
                key={sub.label}
                href={sub.href}
                prefetch={false}
                onClick={onNavigate}
                className={cn(
                  'flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm transition-colors',
                  pathname === sub.href
                    ? 'bg-primary text-white font-semibold'
                    : 'text-white/65 hover:bg-white/[0.08] hover:text-white'
                )}
              >
                <ChevronRight className="h-3 w-3 shrink-0 text-lime" />
                {sub.label}
              </Link>
            ))}
          </div>
        </div>
      ) : (
        <Link
          href={item.href}
          prefetch={false}
          onClick={onNavigate}
          className={cn(
            'relative flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm transition-colors duration-200 group active:scale-[0.98]',
            isActive
              ? 'text-white font-semibold'
              : 'text-white/75 font-medium hover:bg-white/[0.08] hover:text-white'
          )}
        >
          {isActive && (
            <motion.span
              layoutId={`sidebar-pill-${layoutPrefix}`}
              transition={SLIDING_SPRING}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-xl bg-primary shadow-sm"
            />
          )}
          <span className="relative z-10 flex items-center gap-3 min-w-0">
            <item.icon
              className={cn(
                'h-4 w-4 shrink-0 transition-colors',
                isActive ? 'text-lime' : 'text-white/60 group-hover:text-skycyan'
              )}
            />
            <span className="truncate">{item.label}</span>
          </span>
          {isActive && <span className="relative z-10 w-1.5 h-1.5 rounded-full bg-lime shrink-0" />}
        </Link>
      )}
    </div>
  );
}

export { SIDEBAR_WIDTH };
