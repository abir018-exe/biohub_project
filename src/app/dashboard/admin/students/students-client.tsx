'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { AnimatedPanel, SLIDING_SPRING } from '@/components/ui/motion-primitives';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Search,
  UserPlus,
  CheckCircle2,
  ShieldAlert,
  Eye,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Users,
  GraduationCap,
  CreditCard,
  ClipboardList,
  Activity,
  Loader2,
} from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/utils';

interface Batch {
  id: string;
  name: string;
  code: string;
  mode?: string;
  fee?: number | null;
}

interface StudentEnrollment {
  id?: string;
  enrolledAt?: string;
  isActive?: boolean;
  batch: Batch | null;
  course?: { id: string; name: string } | null;
}

interface StudentFee {
  id: string;
  amount: number;
  status: string;
  method: string | null;
  paymentId: string | null;
  installmentNo: number;
  dueDate: string | null;
  paymentDate: string | null;
  batchName: string | null;
}

interface StudentTestAttempt {
  id: string;
  testTitle: string;
  score: number;
  totalMarks: number;
  percentage: number | null;
  submittedAt: string | null;
}

interface StudentProfileData {
  schoolName: string | null;
  schoolBoard: string | null;
  rollNumber: string | null;
  targetExam: string | null;
  targetYear: number | null;
  bio: string | null;
  emergencyContact: string | null;
  emergencyRelation: string | null;
}

interface Student {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  guardianName: string | null;
  guardianPhone: string | null;
  address: string | null;
  dateOfBirth: string | null;
  academicCategory: string | null;
  preferredMode: string | null;
  preferredBatchId: string | null;
  preferredBatch: (Batch & { courseName?: string | null }) | null;
  isApproved: boolean;
  isActive: boolean;
  createdAt: string;
  enrollments: StudentEnrollment[];
  feePayments: StudentFee[];
  testAttempts: StudentTestAttempt[];
  studentProfile: StudentProfileData | null;
  _count: {
    attendances: number;
    feePayments: number;
    testAttempts: number;
  };
}

function getStudentBatches(s: Student): Batch[] {
  const map = new Map<string, Batch>();
  for (const e of s.enrollments) {
    if (e.isActive !== false && e.batch) {
      map.set(e.batch.id, e.batch);
    }
  }
  if (s.preferredBatch) {
    map.set(s.preferredBatch.id, s.preferredBatch);
  }
  return Array.from(map.values());
}

export function StudentsClient({
  initialStudents,
  batches,
  initialStudentId = null,
}: {
  initialStudents: Student[];
  batches: Batch[];
  initialStudentId?: string | null;
}) {
  const router = useRouter();
  const [students, setStudents] = useState<Student[]>(initialStudents);
  const [search, setSearch] = useState('');
  const [selectedBatchId, setSelectedBatchId] = useState<string>('ALL');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [detailStudent, setDetailStudent] = useState<Student | null>(() =>
    initialStudentId ? initialStudents.find((s) => s.id === initialStudentId) || null : null
  );
  const [assignedBatchId, setAssignedBatchId] = useState<string>('');
  const [savingBatch, setSavingBatch] = useState(false);

  useEffect(() => {
    setStudents(initialStudents);
    if (detailStudent) {
      const updated = initialStudents.find((s) => s.id === detailStudent.id);
      if (updated) setDetailStudent(updated);
    }
  }, [initialStudents]);

  const openDetails = (student: Student) => {
    setDetailStudent(student);
    setAssignedBatchId(
      student.enrollments[0]?.batch?.id || student.preferredBatchId || ''
    );
  };

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    guardianName: '',
    guardianPhone: '',
    academicCategory: 'CLASS_11',
    preferredMode: 'ONLINE',
    batchId: batches[0]?.id || '',
    password: '',
  });
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const filteredStudents = students.filter((s) => {
    const q = search.toLowerCase();
    return (
      (s.name && s.name.toLowerCase().includes(q)) ||
      (s.email && s.email.toLowerCase().includes(q)) ||
      (s.phone && s.phone.toLowerCase().includes(q)) ||
      (s.guardianName && s.guardianName.toLowerCase().includes(q))
    );
  });

  // Group filtered students by batch so every batch has its own separated student list
  const batchGroups = (() => {
    const allBatchesList: Batch[] = [...batches];
    const knownIds = new Set(allBatchesList.map((b) => b.id));
    for (const s of filteredStudents) {
      for (const b of getStudentBatches(s)) {
        if (!knownIds.has(b.id)) {
          knownIds.add(b.id);
          allBatchesList.push(b);
        }
      }
    }

    const groups = allBatchesList.map((batch) => ({
      batch,
      students: filteredStudents.filter((s) =>
        getStudentBatches(s).some((sb) => sb.id === batch.id)
      ),
    }));

    return groups;
  })();

  const visibleBatchGroups =
    selectedBatchId === 'ALL'
      ? batchGroups.filter((g) => g.students.length > 0)
      : batchGroups.filter((g) => g.batch.id === selectedBatchId);

  const toggleApproval = async (studentId: string, currentApproved: boolean) => {
    setLoadingId(studentId);
    try {
      const res = await fetch('/api/admin/students', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentId, isApproved: !currentApproved }),
      });
      if (res.ok) {
        setStudents((prev) =>
          prev.map((s) => (s.id === studentId ? { ...s, isApproved: !currentApproved } : s))
        );
        if (detailStudent?.id === studentId) {
          setDetailStudent((prev) => (prev ? { ...prev, isApproved: !currentApproved } : null));
        }
        router.refresh();
      } else {
        alert('Failed to update student approval status.');
      }
    } catch {
      alert('Error updating status.');
    } finally {
      setLoadingId(null);
    }
  };

  const handleAssignBatch = async () => {
    if (!detailStudent || !assignedBatchId) return;
    setSavingBatch(true);
    try {
      const res = await fetch('/api/admin/students', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId: detailStudent.id,
          batchId: assignedBatchId,
          isApproved: detailStudent.isApproved,
        }),
      });
      if (!res.ok) {
        alert('Failed to update assigned batch.');
        return;
      }

      const matchedBatch = batches.find((b) => b.id === assignedBatchId) || null;
      const updatedEnrollments: StudentEnrollment[] = matchedBatch
        ? [{ batch: matchedBatch, isActive: true, enrolledAt: new Date().toISOString() }]
        : detailStudent.enrollments;

      setStudents((prev) =>
        prev.map((s) =>
          s.id === detailStudent.id
            ? { ...s, preferredBatchId: assignedBatchId, enrollments: updatedEnrollments }
            : s
        )
      );
      setDetailStudent((prev) =>
        prev ? { ...prev, preferredBatchId: assignedBatchId, enrollments: updatedEnrollments } : null
      );
      router.refresh();
    } catch {
      alert('Error assigning batch.');
    } finally {
      setSavingBatch(false);
    }
  };

  const handleRemoveFromBatch = async () => {
    if (!detailStudent) return;
    setSavingBatch(true);
    try {
      const res = await fetch('/api/admin/students', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId: detailStudent.id,
          batchId: null,
          unenroll: true,
        }),
      });
      if (!res.ok) {
        alert('Failed to remove student from batch.');
        return;
      }
      setStudents((prev) => prev.filter((s) => s.id !== detailStudent.id));
      setDetailStudent(null);
      router.refresh();
    } catch {
      alert('Error removing batch enrollment.');
    } finally {
      setSavingBatch(false);
    }
  };

  const handleCreateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSubmitting(true);
    try {
      const res = await fetch('/api/admin/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.message || 'Failed to create student');
      } else {
        setIsAddOpen(false);
        const matchedBatch = batches.find((b) => b.id === formData.batchId) || null;
        const newStudent: Student = {
          ...data.user,
          guardianName: formData.guardianName || null,
          guardianPhone: formData.guardianPhone || null,
          address: null,
          dateOfBirth: null,
          preferredBatch: matchedBatch,
          enrollments: matchedBatch ? [{ batch: matchedBatch, isActive: true }] : [],
          feePayments: [],
          testAttempts: [],
          studentProfile: null,
          _count: { attendances: 0, feePayments: 0, testAttempts: 0 },
        };
        setStudents((prev) => [newStudent, ...prev]);
        setFormData({
          name: '',
          email: '',
          phone: '',
          guardianName: '',
          guardianPhone: '',
          academicCategory: 'CLASS_11',
          preferredMode: 'ONLINE',
          batchId: batches[0]?.id || '',
          password: '',
        });
        router.refresh();
      }
    } catch {
      setFormError('Network error while creating student.');
    } finally {
      setFormSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 animate-in">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="font-heading text-xl sm:text-3xl font-extrabold text-navy">Student Management</h1>
          <p className="text-muted-foreground text-xs sm:text-base mt-1">
            Students enrolled in a specific batch. Signed-in users without a batch appear in Users.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative">
            <Search className="h-4 w-4 absolute left-3.5 top-3.5 text-muted-foreground" />
            <Input
              placeholder="Search by name, email, phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 w-full sm:w-[280px]"
            />
          </div>

          <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
            <DialogTrigger asChild>
              <Button>
                <UserPlus className="h-4 w-4" />
                Add Student
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>Enroll New Student</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreateStudent} className="space-y-4 pt-2">
                {formError && (
                  <div className="p-3 text-xs bg-destructive-light text-destructive rounded-xl border border-destructive/20 font-medium">
                    {formError}
                  </div>
                )}
                <div className="space-y-1.5">
                  <Label htmlFor="name">Full Name *</Label>
                  <Input
                    id="name"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Rahul Sharma"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="email">Email *</Label>
                    <Input
                      id="email"
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="student@example.com"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="password">Temporary Password *</Label>
                    <Input
                      id="password"
                      type="password"
                      required
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      placeholder="••••••••"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="phone">Student Phone</Label>
                    <Input
                      id="phone"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="+91 98765 43210"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="gName">Guardian Name</Label>
                    <Input
                      id="gName"
                      value={formData.guardianName}
                      onChange={(e) => setFormData({ ...formData, guardianName: e.target.value })}
                      placeholder="Guardian full name"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="gPhone">Guardian Phone</Label>
                  <Input
                    id="gPhone"
                    value={formData.guardianPhone}
                    onChange={(e) => setFormData({ ...formData, guardianPhone: e.target.value })}
                    placeholder="+91 98765 43211"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Academic Category</Label>
                    <select
                      className="input"
                      value={formData.academicCategory}
                      onChange={(e) => setFormData({ ...formData, academicCategory: e.target.value })}
                    >
                      <option value="CLASS_9">Class 9</option>
                      <option value="CLASS_10">Class 10</option>
                      <option value="CLASS_11">Class 11</option>
                      <option value="CLASS_12">Class 12</option>
                      <option value="NEET_FOUNDATION">NEET Foundation</option>
                      <option value="NEET_DROPPER">NEET Dropper</option>
                      <option value="NEET_TARGET">NEET Target</option>
                      <option value="JENPAS_UG">JENPAS UG</option>
                      <option value="BSC_ZOOLOGY">B. Sc. Zoology</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Learning Mode</Label>
                    <select
                      className="input"
                      value={formData.preferredMode}
                      onChange={(e) => setFormData({ ...formData, preferredMode: e.target.value })}
                    >
                      <option value="ONLINE">Online</option>
                      <option value="OFFLINE">Offline</option>
                    </select>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>Assign Batch *</Label>
                  <select
                    required
                    className="input"
                    value={formData.batchId}
                    onChange={(e) => setFormData({ ...formData, batchId: e.target.value })}
                  >
                    <option value="">-- Select a Batch --</option>
                    {batches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} ({b.code})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={formSubmitting}>
                    {formSubmitting ? 'Creating...' : 'Enroll Student'}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Batch Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-border bg-card/80 p-1.5 shadow-sm w-fit max-w-full">
        <button
          type="button"
          onClick={() => setSelectedBatchId('ALL')}
          className={`relative px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors duration-200 active:scale-[0.97] ${
            selectedBatchId === 'ALL'
              ? 'text-white'
              : 'text-muted-foreground hover:text-navy hover:bg-background/70'
          }`}
        >
          {selectedBatchId === 'ALL' && (
            <motion.span
              layoutId="admin-students-batch-tab"
              transition={SLIDING_SPRING}
              className="absolute inset-0 rounded-xl bg-navy dark:bg-primary shadow-sm"
            />
          )}
          <span className="relative z-10">All Batches ({filteredStudents.length})</span>
        </button>
        {batchGroups.map(({ batch, students: groupStudents }) => {
          const active = selectedBatchId === batch.id;
          return (
            <button
              key={batch.id}
              type="button"
              onClick={() => setSelectedBatchId(batch.id)}
              className={`relative px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors duration-200 active:scale-[0.97] ${
                active
                  ? 'text-white'
                  : 'text-muted-foreground hover:text-navy hover:bg-background/70'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="admin-students-batch-tab"
                  transition={SLIDING_SPRING}
                  className="absolute inset-0 rounded-xl bg-navy dark:bg-primary shadow-sm"
                />
              )}
              <span className="relative z-10">
                {batch.name} ({groupStudents.length})
              </span>
            </button>
          );
        })}
      </div>

      {/* Separated Batch Student Lists */}
      <AnimatedPanel panelKey={selectedBatchId}>
        {visibleBatchGroups.length === 0 ? (
          <div className="table-shell p-10 text-center text-muted-foreground">
            {selectedBatchId === 'ALL'
              ? 'No students found matching your criteria.'
              : 'No students enrolled in this batch yet.'}
          </div>
        ) : (
          <div className="space-y-6">
          {visibleBatchGroups.map(({ batch, students: groupStudents }) => (
            <div key={batch.id} className="table-shell overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5 bg-primary-light/40 border-b border-border">
                <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-navy text-lime flex items-center justify-center shrink-0">
                    <GraduationCap className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-heading font-bold text-navy text-sm sm:text-base truncate">
                      {batch.name}
                    </h2>
                    <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                      <span>Code: {batch.code}</span>
                      {batch.mode && (
                        <span className="px-1.5 py-0.5 rounded bg-muted text-navy font-semibold">
                          {batch.mode}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-navy text-lime text-xs font-bold shrink-0">
                  <Users className="h-3.5 w-3.5" />
                  {groupStudents.length} Student{groupStudents.length === 1 ? '' : 's'}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-background/70 text-xs uppercase tracking-wider text-muted-foreground">
                    <th className="text-left p-4 font-semibold">Student</th>
                    <th className="text-left p-4 font-semibold">Email / Phone</th>
                    <th className="text-left p-4 font-semibold">Category</th>
                    <th className="text-left p-4 font-semibold">Approval Status</th>
                    <th className="text-right p-4 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {groupStudents.map((s) => (
                    <tr key={`${batch.id}-${s.id}`} className="hover:bg-primary-light/30 transition-colors">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-navy flex items-center justify-center text-lime text-xs font-extrabold shrink-0">
                            {s.name ? s.name.split(' ').map((n) => n[0]).join('').toUpperCase() : '?'}
                          </div>
                          <div>
                            <div className="font-semibold text-navy">{s.name || 'Unnamed'}</div>
                            <div className="text-xs text-muted-foreground">
                              Joined {new Date(s.createdAt).toLocaleDateString()}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="p-4 text-muted-foreground">
                        <div className="text-foreground font-medium">{s.email}</div>
                        <div className="text-xs">{s.phone || 'No phone'}</div>
                      </td>
                      <td className="p-4">
                        <span className="text-xs font-bold px-2.5 py-1 rounded-full border bg-primary-light text-primary border-primary/15">
                          {s.academicCategory ? s.academicCategory.replace(/_/g, ' ') : '—'}
                        </span>
                      </td>
                      <td className="p-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${
                            s.isApproved
                              ? 'bg-success-light text-success border-success/20'
                              : 'bg-destructive-light text-destructive border-destructive/20'
                          }`}
                        >
                          {s.isApproved ? (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5" /> Approved
                            </>
                          ) : (
                            <>
                              <ShieldAlert className="h-3.5 w-3.5" /> Pending
                            </>
                          )}
                        </span>
                      </td>
                      <td className="p-4 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openDetails(s)}
                            className="text-xs"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Student Details
                          </Button>
                          <Button
                            size="sm"
                            variant={s.isApproved ? 'outline' : 'default'}
                            disabled={loadingId === s.id}
                            onClick={() => toggleApproval(s.id, s.isApproved)}
                            className="text-xs"
                          >
                            {loadingId === s.id
                              ? 'Saving...'
                              : s.isApproved
                              ? 'Revoke'
                              : 'Approve Admission'}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {groupStudents.length === 0 && (
                    <tr>
                      <td colSpan={5} className="text-center py-8 text-muted-foreground">
                        No students enrolled in {batch.name} yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
              </div>
            </div>
          ))}
          </div>
        )}
      </AnimatedPanel>

      {/* Full Student Details Modal */}
      <Dialog open={!!detailStudent} onOpenChange={(open) => !open && setDetailStudent(null)}>
        <DialogContent className="sm:max-w-[720px] max-h-[90vh] overflow-y-auto">
          {detailStudent && (
            <>
              <DialogHeader>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pr-6">
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-navy flex items-center justify-center text-lime text-base font-heading font-extrabold shrink-0">
                      {detailStudent.name
                        ? detailStudent.name
                            .split(' ')
                            .map((n) => n[0])
                            .join('')
                            .toUpperCase()
                            .slice(0, 2)
                        : '?'}
                    </div>
                    <div>
                      <DialogTitle>{detailStudent.name || 'Unnamed Student'}</DialogTitle>
                      <DialogDescription className="mt-0.5">
                        {detailStudent.email || '—'} • Registered {formatDate(detailStudent.createdAt)}
                      </DialogDescription>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border ${
                        detailStudent.isApproved
                          ? 'bg-success-light text-success border-success/20'
                          : 'bg-destructive-light text-destructive border-destructive/20'
                      }`}
                    >
                      {detailStudent.isApproved ? 'Approved' : 'Pending Approval'}
                    </span>
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                        detailStudent.isActive
                          ? 'bg-primary-light text-primary border-primary/20'
                          : 'bg-muted text-muted-foreground border-border'
                      }`}
                    >
                      {detailStudent.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                </div>
              </DialogHeader>

              <Tabs defaultValue="profile" className="pt-2">
                <TabsList className="grid grid-cols-1 sm:grid-cols-3 h-auto w-full">
                  <TabsTrigger value="profile">Profile &amp; Guardian</TabsTrigger>
                  <TabsTrigger value="academic">Academic &amp; Batch</TabsTrigger>
                  <TabsTrigger value="fees">Fees &amp; Activity</TabsTrigger>
                </TabsList>

                {/* PROFILE & GUARDIAN */}
                <TabsContent value="profile" className="space-y-4 pt-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <DetailField
                      icon={<Mail className="h-4 w-4" />}
                      label="Email Address"
                      value={detailStudent.email || '—'}
                    />
                    <DetailField
                      icon={<Phone className="h-4 w-4" />}
                      label="Student Mobile"
                      value={detailStudent.phone || '—'}
                    />
                    <DetailField
                      icon={<Users className="h-4 w-4" />}
                      label="Guardian's Name"
                      value={detailStudent.guardianName || '—'}
                    />
                    <DetailField
                      icon={<Phone className="h-4 w-4" />}
                      label="Guardian Contact"
                      value={detailStudent.guardianPhone || '—'}
                    />
                    <DetailField
                      icon={<Calendar className="h-4 w-4" />}
                      label="Date of Birth"
                      value={detailStudent.dateOfBirth ? formatDate(detailStudent.dateOfBirth) : '—'}
                    />
                    <DetailField
                      icon={<MapPin className="h-4 w-4" />}
                      label="Address"
                      value={detailStudent.address || '—'}
                    />
                  </div>

                  {detailStudent.studentProfile && (
                    <div className="rounded-2xl border border-border p-4 bg-background/50 space-y-2">
                      <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Additional Student Profile
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        <div>
                          <span className="text-muted-foreground">School: </span>
                          <span className="font-semibold text-navy">
                            {detailStudent.studentProfile.schoolName || '—'}
                          </span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Board / Roll No: </span>
                          <span className="font-semibold text-navy">
                            {detailStudent.studentProfile.schoolBoard || '—'} /{' '}
                            {detailStudent.studentProfile.rollNumber || '—'}
                          </span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Target Exam: </span>
                          <span className="font-semibold text-navy">
                            {detailStudent.studentProfile.targetExam || '—'}{' '}
                            {detailStudent.studentProfile.targetYear
                              ? `(${detailStudent.studentProfile.targetYear})`
                              : ''}
                          </span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Emergency Contact: </span>
                          <span className="font-semibold text-navy">
                            {detailStudent.studentProfile.emergencyContact || '—'}
                            {detailStudent.studentProfile.emergencyRelation
                              ? ` (${detailStudent.studentProfile.emergencyRelation})`
                              : ''}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </TabsContent>

                {/* ACADEMIC & BATCH */}
                <TabsContent value="academic" className="space-y-4 pt-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <DetailField
                      icon={<GraduationCap className="h-4 w-4" />}
                      label="Academic Category"
                      value={
                        detailStudent.academicCategory
                          ? detailStudent.academicCategory.replace(/_/g, ' ')
                          : '—'
                      }
                    />
                    <DetailField
                      icon={<GraduationCap className="h-4 w-4" />}
                      label="Preferred Mode"
                      value={detailStudent.preferredMode || '—'}
                    />
                    <DetailField
                      icon={<Users className="h-4 w-4" />}
                      label="Current Enrolled Batch(es)"
                      value={
                        Array.from(
                          new Set([
                            ...detailStudent.enrollments
                              .filter((e) => e.isActive !== false && e.batch?.name)
                              .map((e) => e.batch!.name),
                            ...(detailStudent.preferredBatch?.name
                              ? [detailStudent.preferredBatch.name]
                              : []),
                          ])
                        ).join(', ') || 'Not assigned'
                      }
                    />
                    <DetailField
                      icon={<CreditCard className="h-4 w-4" />}
                      label="Batch Fee"
                      value={
                        detailStudent.enrollments[0]?.batch?.fee != null
                          ? formatCurrency(Number(detailStudent.enrollments[0].batch.fee))
                          : detailStudent.preferredBatch?.fee != null
                            ? formatCurrency(Number(detailStudent.preferredBatch.fee))
                            : '—'
                      }
                    />
                  </div>

                  {/* Assign / Update Batch */}
                  <div className="rounded-2xl border border-border p-4 bg-primary-light/30 space-y-3">
                    <Label className="text-xs font-bold uppercase tracking-wider text-navy">
                      Assign / Change Batch
                    </Label>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <select
                        className="input flex-1"
                        value={assignedBatchId}
                        onChange={(e) => setAssignedBatchId(e.target.value)}
                      >
                        <option value="">-- Select Batch --</option>
                        {batches.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.name} ({b.code}){b.fee != null ? ` — ${formatCurrency(b.fee)}` : ''}
                          </option>
                        ))}
                      </select>
                      <Button
                        type="button"
                        disabled={!assignedBatchId || savingBatch}
                        onClick={handleAssignBatch}
                      >
                        {savingBatch ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Saving...
                          </>
                        ) : (
                          'Save Batch'
                        )}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        disabled={savingBatch}
                        onClick={handleRemoveFromBatch}
                        className="text-destructive border-destructive/30 hover:bg-destructive-light"
                      >
                        Remove Batch
                      </Button>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      Saving a batch enrolls approved students and syncs batch fee installments. Removing a batch moves the account back to Users only.
                    </p>
                  </div>
                </TabsContent>

                {/* FEES & ACTIVITY */}
                <TabsContent value="fees" className="space-y-4 pt-2">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <MiniStat
                      icon={<CreditCard className="h-4 w-4" />}
                      label="Paid Fees"
                      value={formatCurrency(
                        detailStudent.feePayments
                          .filter((f) => f.status === 'PAID')
                          .reduce((sum, f) => sum + Number(f.amount || 0), 0)
                      )}
                    />
                    <MiniStat
                      icon={<CreditCard className="h-4 w-4" />}
                      label="Pending Fees"
                      value={formatCurrency(
                        detailStudent.feePayments
                          .filter((f) => f.status !== 'PAID' && f.status !== 'REFUNDED')
                          .reduce((sum, f) => sum + Number(f.amount || 0), 0)
                      )}
                    />
                    <MiniStat
                      icon={<Activity className="h-4 w-4" />}
                      label="Attendance Logs"
                      value={String(detailStudent._count.attendances)}
                    />
                    <MiniStat
                      icon={<ClipboardList className="h-4 w-4" />}
                      label="Mock Tests"
                      value={String(detailStudent._count.testAttempts)}
                    />
                  </div>

                  <div className="rounded-2xl border border-border overflow-hidden">
                    <div className="px-4 py-2.5 bg-background/80 border-b border-border text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Fee Records ({detailStudent.feePayments.length})
                    </div>
                    {detailStudent.feePayments.length > 0 ? (
                      <div className="divide-y divide-border/60 text-xs">
                        {detailStudent.feePayments.map((f) => (
                          <div key={f.id} className="flex items-center justify-between px-4 py-2.5 gap-2">
                            <div>
                              <div className="font-semibold text-navy">
                                {f.batchName || 'Course Fee'} • Installment #{f.installmentNo}
                              </div>
                              <div className="text-muted-foreground">
                                {f.method || 'Method pending'}
                                {f.paymentId ? ` • Ref: ${f.paymentId}` : ''}
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="font-bold text-navy tabular-nums">
                                {formatCurrency(f.amount)}
                              </div>
                              <div
                                className={`font-bold ${
                                  f.status === 'PAID'
                                    ? 'text-success'
                                    : f.status === 'OVERDUE'
                                      ? 'text-destructive'
                                      : 'text-primary'
                                }`}
                              >
                                {f.status}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="p-4 text-center text-xs text-muted-foreground">
                        No fee records generated yet.
                      </div>
                    )}
                  </div>

                  {detailStudent.testAttempts.length > 0 && (
                    <div className="rounded-2xl border border-border overflow-hidden">
                      <div className="px-4 py-2.5 bg-background/80 border-b border-border text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Recent Mock Test Attempts
                      </div>
                      <div className="divide-y divide-border/60 text-xs">
                        {detailStudent.testAttempts.map((a) => (
                          <div key={a.id} className="flex items-center justify-between px-4 py-2.5">
                            <span className="font-semibold text-navy">{a.testTitle}</span>
                            <span className="font-bold text-primary tabular-nums">
                              {a.score} / {a.totalMarks}
                              {a.percentage != null ? ` (${a.percentage}%)` : ''}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </TabsContent>
              </Tabs>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-border">
                <Button
                  variant={detailStudent.isApproved ? 'outline' : 'default'}
                  disabled={loadingId === detailStudent.id}
                  onClick={() => toggleApproval(detailStudent.id, detailStudent.isApproved)}
                >
                  {loadingId === detailStudent.id
                    ? 'Saving...'
                    : detailStudent.isApproved
                      ? 'Revoke Admission'
                      : 'Approve Admission'}
                </Button>
                <Button variant="outline" onClick={() => setDetailStudent(null)}>
                  Close
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function DetailField({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3 p-3 rounded-xl border border-border/70 bg-background/60">
      <div className="w-8 h-8 rounded-lg bg-primary-light flex items-center justify-center text-primary shrink-0">
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{label}</div>
        <div className="text-xs sm:text-sm font-semibold text-navy break-words mt-0.5">{value}</div>
      </div>
    </div>
  );
}

function MiniStat({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="p-3 rounded-xl border border-border bg-white">
      <div className="flex items-center gap-1.5 text-primary mb-1">{icon}</div>
      <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="text-sm font-heading font-extrabold text-navy mt-0.5 tabular-nums">{value}</div>
    </div>
  );
}
