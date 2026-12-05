'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Search, UserPlus, CheckCircle2, ShieldAlert } from 'lucide-react';

interface Batch {
  id: string;
  name: string;
  code: string;
}

interface Student {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  academicCategory: string | null;
  preferredMode: string | null;
  preferredBatchId: string | null;
  isApproved: boolean;
  isActive: boolean;
  createdAt: string | Date;
  enrollments: {
    batch: Batch | null;
  }[];
  _count: {
    attendances: number;
    feePayments: number;
  };
}

export function StudentsClient({
  initialStudents,
  batches,
}: {
  initialStudents: Student[];
  batches: Batch[];
}) {
  const [students, setStudents] = useState<Student[]>(initialStudents);
  const [search, setSearch] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [loadingId, setLoadingId] = useState<string | null>(null);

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
      (s.phone && s.phone.toLowerCase().includes(q))
    );
  });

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
      } else {
        alert('Failed to update student approval status.');
      }
    } catch {
      alert('Error updating status.');
    } finally {
      setLoadingId(null);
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
        const newStudent: Student = {
          ...data.user,
          enrollments: formData.batchId
            ? [{ batch: batches.find((b) => b.id === formData.batchId) || null }]
            : [],
          _count: { attendances: 0, feePayments: 0 },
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
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-navy">Student Management</h1>
          <p className="text-muted-foreground text-sm sm:text-base mt-1">
            Manage student enrollments, batches, and admission approvals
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
                  <Label>Assign Batch (Optional)</Label>
                  <select
                    className="input"
                    value={formData.batchId}
                    onChange={(e) => setFormData({ ...formData, batchId: e.target.value })}
                  >
                    <option value="">-- No Batch Assigned --</option>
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

      <div className="table-shell">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-background/70 text-xs uppercase tracking-wider text-muted-foreground">
              <th className="text-left p-4 font-semibold">Student</th>
              <th className="text-left p-4 font-semibold">Email / Phone</th>
              <th className="text-left p-4 font-semibold">Category</th>
              <th className="text-left p-4 font-semibold">Batch</th>
              <th className="text-left p-4 font-semibold">Approval Status</th>
              <th className="text-right p-4 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {filteredStudents.map((s) => (
              <tr key={s.id} className="hover:bg-primary-light/30 transition-colors">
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
                    {s.academicCategory ? s.academicCategory.replace('_', ' ') : '—'}
                  </span>
                </td>
                <td className="p-4 text-muted-foreground">
                  {s.enrollments[0]?.batch?.name || 'Not assigned'}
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
                </td>
              </tr>
            ))}
            {filteredStudents.length === 0 && (
              <tr>
                <td colSpan={6} className="text-center py-10 text-muted-foreground">
                  No students found matching your criteria.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
