'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, CheckCircle2, Sparkles, UserCheck } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ACADEMIC_CATEGORIES, type StudentProfileSnapshot } from '@/lib/student-profile';

export interface ActiveBatchOption {
  id: string;
  name: string;
  code: string;
  mode: string;
  fee: number | null;
}

interface StudentProfileContextValue {
  profile: StudentProfileSnapshot;
  isProfileComplete: boolean;
  openProfileModal: (reason?: string) => void;
}

const StudentProfileContext = createContext<StudentProfileContextValue | null>(null);

const SKIP_STORAGE_KEY = 'biohub_profile_prompt_skipped';

export function useStudentProfile() {
  const ctx = useContext(StudentProfileContext);
  if (!ctx) {
    throw new Error('useStudentProfile must be used inside StudentProfileProvider');
  }
  return ctx;
}

export function StudentProfileProvider({
  initialProfile,
  initialIsComplete,
  batches,
  children,
}: {
  initialProfile: StudentProfileSnapshot;
  initialIsComplete: boolean;
  batches: ActiveBatchOption[];
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [profile, setProfile] = useState<StudentProfileSnapshot>(initialProfile);
  const [isProfileComplete, setIsProfileComplete] = useState<boolean>(initialIsComplete);
  const [isOpen, setIsOpen] = useState(false);
  const [modalReason, setModalReason] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Form fields
  const [name, setName] = useState(initialProfile.name || '');
  const [phone, setPhone] = useState(initialProfile.phone || '');
  const [dateOfBirth, setDateOfBirth] = useState(initialProfile.dateOfBirth || '');
  const [guardianName, setGuardianName] = useState(initialProfile.guardianName || '');
  const [guardianPhone, setGuardianPhone] = useState(initialProfile.guardianPhone || '');
  const [academicCategory, setAcademicCategory] = useState(initialProfile.academicCategory || '');
  const [preferredMode, setPreferredMode] = useState<'ONLINE' | 'OFFLINE'>(
    initialProfile.preferredMode === 'OFFLINE' ? 'OFFLINE' : 'ONLINE'
  );
  const [preferredBatchId, setPreferredBatchId] = useState(initialProfile.preferredBatchId || '');
  const [address, setAddress] = useState(initialProfile.address || '');

  useEffect(() => {
    setProfile(initialProfile);
    setIsProfileComplete(initialIsComplete);
  }, [initialProfile, initialIsComplete]);

  useEffect(() => {
    if (!isProfileComplete) {
      const skipped =
        typeof window !== 'undefined' && window.sessionStorage.getItem(SKIP_STORAGE_KEY) === '1';
      if (!skipped) {
        setIsOpen(true);
      }
    }
  }, [isProfileComplete]);

  const openProfileModal = useCallback(
    (reason?: string) => {
      setFormError(null);
      setModalReason(reason || null);
      setName(profile.name || '');
      setPhone(profile.phone || '');
      setDateOfBirth(profile.dateOfBirth || '');
      setGuardianName(profile.guardianName || '');
      setGuardianPhone(profile.guardianPhone || '');
      setAcademicCategory(profile.academicCategory || '');
      setPreferredMode(profile.preferredMode === 'OFFLINE' ? 'OFFLINE' : 'ONLINE');
      setPreferredBatchId(profile.preferredBatchId || '');
      setAddress(profile.address || '');
      setIsOpen(true);
    },
    [profile]
  );

  const handleSkipOrClose = () => {
    if (isSaving) return;
    if (!isProfileComplete && typeof window !== 'undefined') {
      window.sessionStorage.setItem(SKIP_STORAGE_KEY, '1');
    }
    setModalReason(null);
    setIsOpen(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!name.trim() || name.trim().length < 2) {
      setFormError('Full name is required.');
      return;
    }
    if (!phone.trim() || phone.trim().length < 10) {
      setFormError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!dateOfBirth) {
      setFormError('Date of birth is required.');
      return;
    }
    if (!guardianName.trim() || guardianName.trim().length < 2) {
      setFormError("Guardian's name is required.");
      return;
    }
    if (!guardianPhone.trim() || guardianPhone.trim().length < 10) {
      setFormError('Guardian contact number is required.');
      return;
    }
    if (!academicCategory) {
      setFormError('Please select your academic category.');
      return;
    }
    if (!address.trim() || address.trim().length < 5) {
      setFormError('Please enter your complete address.');
      return;
    }

    setIsSaving(true);
    try {
      const res = await fetch('/api/student/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          dateOfBirth,
          guardianName: guardianName.trim(),
          guardianPhone: guardianPhone.trim(),
          academicCategory,
          preferredMode,
          preferredBatchId: preferredBatchId || null,
          address: address.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFormError(data.message || 'Unable to save profile.');
        return;
      }

      if (typeof window !== 'undefined') {
        window.sessionStorage.removeItem(SKIP_STORAGE_KEY);
      }

      setProfile(data.profile);
      setIsProfileComplete(Boolean(data.isProfileComplete));
      setModalReason(null);
      setIsOpen(false);
      router.refresh();
    } catch {
      setFormError('Network error while saving profile. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <StudentProfileContext.Provider value={{ profile, isProfileComplete, openProfileModal }}>
      {!isProfileComplete && (
        <div className="mb-6 rounded-2xl bg-amber-50 border border-amber-200/90 px-4 py-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <UserCheck className="w-4 h-4" />
            </div>
            <div>
              <p className="text-sm font-bold text-navy">Complete your student profile</p>
              <p className="text-xs text-muted-foreground">
                You can browse freely, but you must complete your profile details before buying or joining any batch.
              </p>
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={() => openProfileModal()}
            className="shrink-0 rounded-full px-5"
          >
            Complete Profile
          </Button>
        </div>
      )}

      {children}

      <Dialog
        open={isOpen}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            handleSkipOrClose();
          } else {
            setIsOpen(true);
          }
        }}
      >
        <DialogContent className="max-w-2xl p-0 overflow-hidden gap-0">
          <div className="bg-royal-gradient text-white px-6 py-5 sm:px-7">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 text-lime text-[11px] font-bold uppercase tracking-wider mb-2">
              <Sparkles className="w-3 h-3" />
              {isProfileComplete ? 'Update Profile' : 'One-Time Student Details'}
            </div>
            <DialogHeader className="pr-8">
              <DialogTitle className="text-xl sm:text-2xl font-extrabold text-white">
                {isProfileComplete ? 'Edit Student Profile' : 'Complete Your Profile'}
              </DialogTitle>
              <DialogDescription className="text-white/80 text-xs sm:text-sm">
                {isProfileComplete
                  ? 'Keep your personal and academic information up to date.'
                  : 'Fill in these admission details now or skip for later. Required before buying or joining any batch.'}
              </DialogDescription>
            </DialogHeader>
          </div>

          <form onSubmit={handleSave} className="p-5 sm:p-7 space-y-4 max-h-[75dvh] overflow-y-auto">
            {modalReason && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-primary-light border border-primary/20 text-navy text-xs sm:text-sm font-medium">
                <AlertCircle className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                <span>{modalReason}</span>
              </div>
            )}

            {formError && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-destructive-light border border-destructive/25 text-destructive text-xs sm:text-sm font-medium">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="profile-name">Full Name</Label>
                <Input
                  id="profile-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your full name"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="profile-email">Google Email Address</Label>
                <div className="relative">
                  <Input
                    id="profile-email"
                    value={profile.email || ''}
                    disabled
                    className="bg-muted/50 pr-9"
                  />
                  <CheckCircle2 className="w-4 h-4 text-success absolute right-3 top-3" />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="profile-phone">Mobile Number</Label>
                <Input
                  id="profile-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 XXXXX XXXXX"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="profile-dob">Date of Birth</Label>
                <Input
                  id="profile-dob"
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="profile-guardian-name">Guardian&apos;s Name</Label>
                <Input
                  id="profile-guardian-name"
                  value={guardianName}
                  onChange={(e) => setGuardianName(e.target.value)}
                  placeholder="Enter guardian's full name"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="profile-guardian-phone">Guardian Contact</Label>
                <Input
                  id="profile-guardian-phone"
                  type="tel"
                  value={guardianPhone}
                  onChange={(e) => setGuardianPhone(e.target.value)}
                  placeholder="Guardian phone number"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Academic Category</Label>
                <Select value={academicCategory} onValueChange={setAcademicCategory}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {ACADEMIC_CATEGORIES.map((cat) => (
                      <SelectItem key={cat.value} value={cat.value}>
                        {cat.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Preferred Learning Mode</Label>
                <div className="grid grid-cols-2 gap-2.5">
                  {(['ONLINE', 'OFFLINE'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setPreferredMode(mode)}
                      className={`h-11 border rounded-xl px-4 text-sm font-semibold transition-all ${
                        preferredMode === mode
                          ? 'border-primary bg-primary text-white shadow-sm'
                          : 'border-input bg-white text-foreground hover:border-primary/50 hover:text-primary'
                      }`}
                    >
                      {mode === 'ONLINE' ? 'Online' : 'Offline'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {batches.length > 0 && (
              <div className="space-y-1.5">
                <Label>Preferred Batch (Optional)</Label>
                <Select value={preferredBatchId || 'NONE'} onValueChange={(v) => setPreferredBatchId(v === 'NONE' ? '' : v)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Admin will assign a batch" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NONE">Choose later / Admin will assign</SelectItem>
                    {batches.map((batch) => (
                      <SelectItem key={batch.id} value={batch.id}>
                        {batch.name} ({batch.mode})
                        {batch.fee ? ` — ₹${batch.fee.toLocaleString('en-IN')}` : ''}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="profile-address">Address</Label>
              <Input
                id="profile-address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Enter your full address"
                required
              />
            </div>

            <div className="pt-3 border-t border-border/70 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
              <Button
                type="button"
                variant="outline"
                onClick={handleSkipOrClose}
                disabled={isSaving}
                className="rounded-full px-6"
              >
                {isProfileComplete ? 'Cancel' : 'Skip for now'}
              </Button>
              <Button type="submit" disabled={isSaving} className="rounded-full px-7 font-bold">
                {isSaving ? 'Saving Details...' : 'Save & Continue'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </StudentProfileContext.Provider>
  );
}
