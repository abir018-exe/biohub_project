'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  CreditCard,
  Database,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Loader2,
  Save,
  Settings,
  ShieldCheck,
  User,
  Users,
} from 'lucide-react';

export interface AdminSettingsProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  createdAt: string;
}

export interface AdminWebsiteSettingsMap {
  instituteName: string;
  facultyName: string;
  contactPhone: string;
  contactEmail: string;
  academicYear: string;
  admissionsOpen: string;
  upiId: string;
  offlinePaymentNote: string;
  portalNotice: string;
}

export interface AdminSystemSummary {
  totalStudents: number;
  totalCourses: number;
  totalBatches: number;
  totalMockTests: number;
  razorpayConfigured: boolean;
  razorpayMode: string;
}

export function AdminSettingsClient({
  initialProfile,
  initialSettings,
  summary,
}: {
  initialProfile: AdminSettingsProfile;
  initialSettings: AdminWebsiteSettingsMap;
  summary: AdminSystemSummary;
}) {
  const router = useRouter();

  const [profile, setProfile] = useState({
    name: initialProfile.name,
    phone: initialProfile.phone,
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [showPasswords, setShowPasswords] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const [website, setWebsite] = useState<AdminWebsiteSettingsMap>(initialSettings);
  const [savingWebsite, setSavingWebsite] = useState(false);

  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSavingProfile(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'profile',
          name: profile.name,
          phone: profile.phone,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({ type: 'error', message: data.message || 'Failed to update profile' });
        return;
      }
      setFeedback({ type: 'success', message: data.message || 'Admin profile updated' });
      router.refresh();
    } catch {
      setFeedback({ type: 'error', message: 'Network error while saving profile' });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setFeedback({ type: 'error', message: 'New passwords do not match' });
      return;
    }

    setSavingPassword(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'password',
          currentPassword: passwordForm.currentPassword,
          newPassword: passwordForm.newPassword,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({ type: 'error', message: data.message || 'Failed to update password' });
        return;
      }
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setFeedback({ type: 'success', message: data.message || 'Password updated successfully' });
    } catch {
      setFeedback({ type: 'error', message: 'Network error while changing password' });
    } finally {
      setSavingPassword(false);
    }
  };

  const handleSaveWebsite = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSavingWebsite(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'website',
          settings: website,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({ type: 'error', message: data.message || 'Failed to save institute settings' });
        return;
      }
      setFeedback({ type: 'success', message: data.message || 'Institute settings saved' });
      router.refresh();
    } catch {
      setFeedback({ type: 'error', message: 'Network error while saving settings' });
    } finally {
      setSavingWebsite(false);
    }
  };

  return (
    <div className="space-y-6 sm:space-y-8 animate-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-light text-primary text-xs font-bold uppercase tracking-wider mb-2">
            <Settings className="w-3.5 h-3.5" />
            Admin Controls
          </div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-navy">
            Institute &amp; Account Settings
          </h1>
          <p className="text-muted-foreground text-sm sm:text-base mt-1">
            Manage your admin profile, login password, institute details, and portal configuration
          </p>
        </div>

        <Link href="/dashboard/admin" prefetch={false}>
          <Button variant="outline" size="sm" className="w-full sm:w-auto">
            <ArrowLeft className="h-4 w-4" />
            Back to Overview
          </Button>
        </Link>
      </div>

      {feedback && (
        <div
          className={`rounded-2xl border p-4 text-sm font-medium flex items-center gap-2.5 ${
            feedback.type === 'success'
              ? 'bg-success-light border-success/25 text-success'
              : 'bg-destructive-light border-destructive/25 text-destructive'
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedback.message}</span>
        </div>
      )}

      <Tabs defaultValue="account" className="space-y-6">
        <TabsList className="grid grid-cols-1 sm:grid-cols-3 h-auto w-full max-w-2xl">
          <TabsTrigger value="account" className="gap-2">
            <ShieldCheck className="h-4 w-4" />
            Account &amp; Security
          </TabsTrigger>
          <TabsTrigger value="institute" className="gap-2">
            <Building2 className="h-4 w-4" />
            Institute &amp; Fees
          </TabsTrigger>
          <TabsTrigger value="system" className="gap-2">
            <Database className="h-4 w-4" />
            System Overview
          </TabsTrigger>
        </TabsList>

        <TabsContent value="account" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <Card>
              <CardHeader className="border-b border-border/60 pb-4">
                <CardTitle className="text-lg text-navy flex items-center gap-2">
                  <User className="h-5 w-5 text-primary" />
                  Admin Profile
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-5">
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="admin-name">Full Name</Label>
                    <Input
                      id="admin-name"
                      value={profile.name}
                      onChange={(e) => setProfile((prev) => ({ ...prev, name: e.target.value }))}
                      placeholder="Sourav Gunin"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="admin-email">Login Email</Label>
                    <Input
                      id="admin-email"
                      value={initialProfile.email}
                      disabled
                      className="bg-muted/60 text-muted-foreground"
                    />
                    <p className="text-xs text-muted-foreground">
                      Role: <span className="font-semibold text-navy">{initialProfile.role}</span> · Active since{' '}
                      {new Date(initialProfile.createdAt).toLocaleDateString()}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="admin-phone">Phone Number</Label>
                    <Input
                      id="admin-phone"
                      value={profile.phone}
                      onChange={(e) => setProfile((prev) => ({ ...prev, phone: e.target.value }))}
                      placeholder="877 756 7597"
                    />
                  </div>

                  <Button type="submit" disabled={savingProfile} className="w-full sm:w-auto">
                    {savingProfile ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save className="h-4 w-4" />
                        Save Profile
                      </>
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="border-b border-border/60 pb-4 flex flex-row items-center justify-between gap-2">
                <CardTitle className="text-lg text-navy flex items-center gap-2">
                  <KeyRound className="h-5 w-5 text-primary" />
                  Change Password
                </CardTitle>
                <button
                  type="button"
                  onClick={() => setShowPasswords((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                >
                  {showPasswords ? (
                    <>
                      <EyeOff className="h-3.5 w-3.5" /> Hide
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5" /> Show
                    </>
                  )}
                </button>
              </CardHeader>
              <CardContent className="pt-5">
                <form onSubmit={handleChangePassword} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="current-password">Current Password</Label>
                    <Input
                      id="current-password"
                      type={showPasswords ? 'text' : 'password'}
                      value={passwordForm.currentPassword}
                      onChange={(e) =>
                        setPasswordForm((prev) => ({ ...prev, currentPassword: e.target.value }))
                      }
                      placeholder="Enter current password"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="new-password">New Password</Label>
                    <Input
                      id="new-password"
                      type={showPasswords ? 'text' : 'password'}
                      value={passwordForm.newPassword}
                      onChange={(e) =>
                        setPasswordForm((prev) => ({ ...prev, newPassword: e.target.value }))
                      }
                      placeholder="Minimum 6 characters"
                      minLength={6}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="confirm-password">Confirm New Password</Label>
                    <Input
                      id="confirm-password"
                      type={showPasswords ? 'text' : 'password'}
                      value={passwordForm.confirmPassword}
                      onChange={(e) =>
                        setPasswordForm((prev) => ({ ...prev, confirmPassword: e.target.value }))
                      }
                      placeholder="Re-enter new password"
                      minLength={6}
                      required
                    />
                  </div>

                  <Button
                    type="submit"
                    variant="secondary"
                    disabled={savingPassword}
                    className="w-full sm:w-auto"
                  >
                    {savingPassword ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Updating...
                      </>
                    ) : (
                      <>
                        <KeyRound className="h-4 w-4" />
                        Update Password
                      </>
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="institute">
          <Card>
            <CardHeader className="border-b border-border/60 pb-4">
              <CardTitle className="text-lg text-navy flex items-center gap-2">
                <Building2 className="h-5 w-5 text-primary" />
                Institute, Admissions &amp; Fee Configuration
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-5">
              <form onSubmit={handleSaveWebsite} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="institute-name">Institute Name</Label>
                    <Input
                      id="institute-name"
                      value={website.instituteName}
                      onChange={(e) =>
                        setWebsite((prev) => ({ ...prev, instituteName: e.target.value }))
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="faculty-name">Lead Faculty Name</Label>
                    <Input
                      id="faculty-name"
                      value={website.facultyName}
                      onChange={(e) =>
                        setWebsite((prev) => ({ ...prev, facultyName: e.target.value }))
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="contact-phone">Support Phone</Label>
                    <Input
                      id="contact-phone"
                      value={website.contactPhone}
                      onChange={(e) =>
                        setWebsite((prev) => ({ ...prev, contactPhone: e.target.value }))
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="contact-email">Support Email</Label>
                    <Input
                      id="contact-email"
                      type="email"
                      value={website.contactEmail}
                      onChange={(e) =>
                        setWebsite((prev) => ({ ...prev, contactEmail: e.target.value }))
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="academic-year">Academic Session</Label>
                    <Input
                      id="academic-year"
                      value={website.academicYear}
                      onChange={(e) =>
                        setWebsite((prev) => ({ ...prev, academicYear: e.target.value }))
                      }
                      placeholder="2026-27"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="admissions-status">Admissions Status</Label>
                    <select
                      id="admissions-status"
                      value={website.admissionsOpen}
                      onChange={(e) =>
                        setWebsite((prev) => ({ ...prev, admissionsOpen: e.target.value }))
                      }
                      className="h-10 w-full rounded-xl border border-input bg-white px-3 text-sm"
                    >
                      <option value="OPEN">Open for Enrollment</option>
                      <option value="CLOSED">Temporarily Closed</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="upi-id">Institute UPI ID (Optional)</Label>
                    <Input
                      id="upi-id"
                      value={website.upiId}
                      onChange={(e) =>
                        setWebsite((prev) => ({ ...prev, upiId: e.target.value }))
                      }
                      placeholder="name@upi"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="portal-notice">Portal Notice Banner (Optional)</Label>
                    <Input
                      id="portal-notice"
                      value={website.portalNotice}
                      onChange={(e) =>
                        setWebsite((prev) => ({ ...prev, portalNotice: e.target.value }))
                      }
                      placeholder="e.g. NEET Mock Test this Sunday at 10 AM"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="offline-fee-note">Offline / UPI Fee Instructions</Label>
                  <Input
                    id="offline-fee-note"
                    value={website.offlinePaymentNote}
                    onChange={(e) =>
                      setWebsite((prev) => ({ ...prev, offlinePaymentNote: e.target.value }))
                    }
                  />
                </div>

                <Button type="submit" disabled={savingWebsite} className="w-full sm:w-auto">
                  {savingWebsite ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Saving Settings...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      Save Institute Settings
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="system" className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="p-5">
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Registered Students
              </div>
              <div className="text-2xl font-heading font-extrabold text-navy mt-1 tabular-nums">
                {summary.totalStudents}
              </div>
            </Card>
            <Card className="p-5">
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Active Courses
              </div>
              <div className="text-2xl font-heading font-extrabold text-navy mt-1 tabular-nums">
                {summary.totalCourses}
              </div>
            </Card>
            <Card className="p-5">
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Batches
              </div>
              <div className="text-2xl font-heading font-extrabold text-navy mt-1 tabular-nums">
                {summary.totalBatches}
              </div>
            </Card>
            <Card className="p-5">
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Mock Tests
              </div>
              <div className="text-2xl font-heading font-extrabold text-navy mt-1 tabular-nums">
                {summary.totalMockTests}
              </div>
            </Card>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader className="border-b border-border/60 pb-4">
                <CardTitle className="text-lg text-navy flex items-center gap-2">
                  <Database className="h-5 w-5 text-primary" />
                  Connected Services
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-5 space-y-4">
                <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-background border border-border/70">
                  <div>
                    <div className="font-semibold text-sm text-navy">PostgreSQL Database</div>
                    <div className="text-xs text-muted-foreground">
                      Supabase Pooler &amp; Cloudflare Hyperdrive
                    </div>
                  </div>
                  <Badge className="bg-success-light text-success border-success/20">Connected</Badge>
                </div>

                <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-background border border-border/70">
                  <div className="flex items-center gap-2.5">
                    <CreditCard className="h-4 w-4 text-primary shrink-0" />
                    <div>
                      <div className="font-semibold text-sm text-navy">Razorpay Gateway</div>
                      <div className="text-xs text-muted-foreground">
                        Online student fee checkout
                      </div>
                    </div>
                  </div>
                  <Badge variant={summary.razorpayConfigured ? 'success' : 'outline'}>
                    {summary.razorpayMode}
                  </Badge>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="border-b border-border/60 pb-4">
                <CardTitle className="text-lg text-navy flex items-center gap-2">
                  <GraduationCap className="h-5 w-5 text-primary" />
                  Quick Management Shortcuts
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Link href="/dashboard/admin/students" prefetch={false}>
                  <Button variant="outline" className="w-full justify-start">
                    <Users className="h-4 w-4 text-primary" />
                    Manage Students
                  </Button>
                </Link>
                <Link href="/dashboard/admin/courses" prefetch={false}>
                  <Button variant="outline" className="w-full justify-start">
                    <GraduationCap className="h-4 w-4 text-primary" />
                    Manage Courses
                  </Button>
                </Link>
                <Link href="/dashboard/admin/fees" prefetch={false}>
                  <Button variant="outline" className="w-full justify-start">
                    <CreditCard className="h-4 w-4 text-primary" />
                    Fee Monitoring
                  </Button>
                </Link>
                <Link href="/dashboard/admin/notifications" prefetch={false}>
                  <Button variant="outline" className="w-full justify-start">
                    <Settings className="h-4 w-4 text-primary" />
                    Send Alerts
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
