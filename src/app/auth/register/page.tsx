'use client';

import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { CellularLatticePattern } from '@/components/ui/bio-decorations';

const registerSchema = z
  .object({
    fullName: z.string().min(2, 'Full name is required'),
    email: z.string().email('Invalid email address'),
    phone: z.string().min(10, 'Please enter a valid mobile number'),
    guardianName: z.string().min(2, "Guardian's name is required"),
    guardianPhone: z.string().min(10, 'Guardian contact is required'),
    dateOfBirth: z.string().min(1, 'Date of birth is required'),
    academicCategory: z.string().min(1, 'Please select an academic category'),
    learningMode: z.enum(['ONLINE', 'OFFLINE']),
    preferredBatch: z.string().optional(),
    address: z.string().min(5, 'Please enter your address'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type RegisterFormData = z.infer<typeof registerSchema>;

const ACADEMIC_CATEGORIES = [
  { value: 'CLASS_9', label: 'Class 9' },
  { value: 'CLASS_10', label: 'Class 10' },
  { value: 'CLASS_11', label: 'Class 11' },
  { value: 'CLASS_12', label: 'Class 12' },
  { value: 'NEET_FOUNDATION', label: 'NEET Foundation' },
  { value: 'NEET_DROPPER', label: 'NEET Dropper' },
  { value: 'NEET_TARGET', label: 'NEET Target' },
];

interface BatchOption {
  id: string;
  name: string;
  code: string;
  mode: string;
  fee: number | null;
}

export default function RegisterPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [batches, setBatches] = useState<BatchOption[]>([]);

  useEffect(() => {
    fetch('/api/batches')
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (Array.isArray(data)) setBatches(data);
      })
      .catch(() => {});
  }, []);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue,
    watch,
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      learningMode: 'ONLINE',
    },
  });

  const learningMode = watch('learningMode');

  const onSubmit = async (data: RegisterFormData) => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: data.fullName,
          email: data.email,
          phone: data.phone,
          guardianName: data.guardianName,
          guardianPhone: data.guardianPhone,
          dateOfBirth: data.dateOfBirth,
          academicCategory: data.academicCategory,
          preferredMode: data.learningMode,
          preferredBatchId: data.preferredBatch,
          address: data.address,
          password: data.password,
        }),
      });

      if (response.ok) {
        reset();
        setSuccess(true);
      } else {
        const errorData = await response.json();
        alert(errorData.message || 'Registration failed. Please try again.');
      }
    } catch {
      alert('An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  if (success) {
    return (
      <div className="bg-background min-h-screen flex items-center justify-center p-4">
        <Card className="w-full max-w-md text-center shadow-elevated p-2">
          <CardHeader className="pb-4">
            <div className="w-16 h-16 rounded-2xl bg-success-light text-success flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <CardTitle className="text-2xl text-navy">Registration Submitted</CardTitle>
            <CardDescription className="pt-2 leading-relaxed">
              Your admission application has been submitted successfully. It is pending admin approval. You will be notified once approved.
            </CardDescription>
          </CardHeader>
          <CardFooter className="pt-2">
            <Button asChild className="w-full h-11">
              <Link href="/auth/login">Go to Login</Link>
            </Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-8 px-4 sm:px-6 lg:py-12">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-primary transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to BioHub
          </Link>
          <div className="flex items-center gap-2.5">
            <div className="w-11 h-11 rounded-xl bg-white border border-border/70 p-0.5 overflow-hidden shrink-0 shadow-sm">
              <img
                src="/images/biohub-logo.jpg?v=2"
                alt="BioHub Logo"
                className="w-full h-full object-contain rounded-lg"
              />
            </div>
            <span className="font-heading font-extrabold text-navy">BioHub</span>
          </div>
        </div>

        <Card className="overflow-hidden shadow-elevated border-border/80">
          <div className="relative bg-royal-gradient text-white px-6 py-7 sm:px-8">
            <CellularLatticePattern className="absolute inset-0 text-white opacity-[0.06]" />
            <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 text-lime text-[11px] font-bold uppercase tracking-wider mb-2">
                  <Sparkles className="w-3 h-3" />
                  Admission Portal
                </div>
                <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-white">
                  Student Registration
                </h1>
              </div>
              <p className="text-sm text-white/80">Create your student account</p>
            </div>
          </div>

          <CardContent className="p-6 sm:p-8">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="fullName">Full Name</Label>
                  <Input
                    id="fullName"
                    type="text"
                    placeholder="Enter your full name"
                    {...register('fullName')}
                    className={errors.fullName ? 'border-destructive' : ''}
                  />
                  {errors.fullName && <p className="text-destructive text-xs font-medium">{errors.fullName.message}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email Address</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="name@example.com"
                    {...register('email')}
                    className={errors.email ? 'border-destructive' : ''}
                  />
                  {errors.email && <p className="text-destructive text-xs font-medium">{errors.email.message}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="phone">Mobile Number</Label>
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="+91 XXXXX XXXXX"
                    {...register('phone')}
                    className={errors.phone ? 'border-destructive' : ''}
                  />
                  {errors.phone && <p className="text-destructive text-xs font-medium">{errors.phone.message}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="dateOfBirth">Date of Birth</Label>
                  <Input
                    id="dateOfBirth"
                    type="date"
                    {...register('dateOfBirth')}
                    className={errors.dateOfBirth ? 'border-destructive' : ''}
                  />
                  {errors.dateOfBirth && (
                    <p className="text-destructive text-xs font-medium">{errors.dateOfBirth.message}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="guardianName">Guardian&apos;s Name</Label>
                  <Input
                    id="guardianName"
                    type="text"
                    placeholder="Enter guardian's full name"
                    {...register('guardianName')}
                    className={errors.guardianName ? 'border-destructive' : ''}
                  />
                  {errors.guardianName && (
                    <p className="text-destructive text-xs font-medium">{errors.guardianName.message}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="guardianPhone">Guardian Contact</Label>
                  <Input
                    id="guardianPhone"
                    type="tel"
                    placeholder="Guardian phone number"
                    {...register('guardianPhone')}
                    className={errors.guardianPhone ? 'border-destructive' : ''}
                  />
                  {errors.guardianPhone && (
                    <p className="text-destructive text-xs font-medium">{errors.guardianPhone.message}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Academic Category</Label>
                  <Select onValueChange={(val) => setValue('academicCategory', val as any)}>
                    <SelectTrigger className={errors.academicCategory ? 'border-destructive' : ''}>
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
                  {errors.academicCategory && (
                    <p className="text-destructive text-xs font-medium">{errors.academicCategory.message}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label>Preferred Learning Mode</Label>
                  <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-2.5">
                    {['ONLINE', 'OFFLINE'].map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setValue('learningMode', mode as any)}
                        className={`h-11 border rounded-xl px-4 text-sm font-semibold transition-all ${
                          learningMode === mode
                            ? 'border-primary bg-primary text-white shadow-sm'
                            : 'border-input bg-white text-foreground hover:border-primary/50 hover:text-primary'
                        }`}
                      >
                        {mode === 'ONLINE' ? 'Online' : 'Offline'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Preferred Batch</Label>
                  <Select onValueChange={(val) => setValue('preferredBatch', val)}>
                    <SelectTrigger className={errors.preferredBatch ? 'border-destructive' : ''}>
                      <SelectValue
                        placeholder={batches.length > 0 ? 'Select batch' : 'Admin will assign a batch'}
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {batches.map((batch) => (
                        <SelectItem key={batch.id} value={batch.id}>
                          {batch.name} ({batch.mode})
                          {batch.fee ? ` — ₹${batch.fee.toLocaleString('en-IN')}` : ''}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.preferredBatch && (
                    <p className="text-destructive text-xs font-medium">{errors.preferredBatch.message}</p>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="address">Address</Label>
                <Input
                  id="address"
                  type="text"
                  placeholder="Enter your full address"
                  {...register('address')}
                  className={errors.address ? 'border-destructive' : ''}
                />
                {errors.address && <p className="text-destructive text-xs font-medium">{errors.address.message}</p>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    {...register('password')}
                    className={errors.password ? 'border-destructive' : ''}
                  />
                  {errors.password && <p className="text-destructive text-xs font-medium">{errors.password.message}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">Confirm Password</Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    placeholder="••••••••"
                    {...register('confirmPassword')}
                    className={errors.confirmPassword ? 'border-destructive' : ''}
                  />
                  {errors.confirmPassword && (
                    <p className="text-destructive text-xs font-medium">{errors.confirmPassword.message}</p>
                  )}
                </div>
              </div>

              <Button type="submit" className="w-full h-12 text-base font-bold" disabled={isLoading}>
                {isLoading ? 'Registering...' : 'Register for Admission'}
              </Button>
            </form>
          </CardContent>

          <CardFooter className="px-6 pb-8 sm:px-8 pt-4 border-t border-border/70 justify-center bg-background/40">
            <p className="text-sm text-muted-foreground text-center">
              Already have an account?{' '}
              <Link href="/auth/login" className="text-primary font-bold hover:underline">
                Sign in
              </Link>
            </p>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
