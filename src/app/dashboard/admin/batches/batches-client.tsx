'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Plus, Pencil, Trash2, Loader2, Users } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';

export interface AdminBatchItem {
  id: string;
  name: string;
  code: string;
  category: string;
  mode: 'ONLINE' | 'OFFLINE';
  description: string | null;
  startDate: string | null;
  endDate: string | null;
  location: string | null;
  roomNumber: string | null;
  fee: number | null;
  installments: number;
  isActive: boolean;
  capacity: number | null;
  courseId: string | null;
  course: {
    id: string;
    name: string;
    price: number | null;
  } | null;
  _count: {
    enrollments: number;
  };
}

export interface CourseOption {
  id: string;
  name: string;
  category: string;
  price: number | null;
}

const CATEGORIES = [
  { value: 'CLASS_9', label: 'Class 9' },
  { value: 'CLASS_10', label: 'Class 10' },
  { value: 'CLASS_11', label: 'Class 11' },
  { value: 'CLASS_12', label: 'Class 12' },
  { value: 'NEET_FOUNDATION', label: 'NEET Foundation' },
  { value: 'NEET_DROPPER', label: 'NEET Dropper' },
  { value: 'NEET_TARGET', label: 'NEET Target' },
  { value: 'JENPAS_UG', label: 'JENPAS UG' },
  { value: 'BSC_ZOOLOGY', label: 'B. Sc. Zoology' },
];

export function BatchesClient({
  initialBatches,
  courses,
  initialCourseId = null,
}: {
  initialBatches: AdminBatchItem[];
  courses: CourseOption[];
  initialCourseId?: string | null;
}) {
  const router = useRouter();
  const matchedInitialCourse = initialCourseId
    ? courses.find((c) => c.id === initialCourseId) || null
    : null;

  const buildEmptyForm = (preCourse: CourseOption | null = null) => ({
    name: '',
    code: '',
    courseId: preCourse?.id || courses[0]?.id || '',
    category: preCourse?.category || courses[0]?.category || 'CLASS_11',
    mode: 'ONLINE' as 'ONLINE' | 'OFFLINE',
    fee:
      preCourse?.price != null
        ? String(preCourse.price)
        : courses[0]?.price != null
          ? String(courses[0].price)
          : '',
    installments: '1',
    capacity: '50',
    startDate: '',
    endDate: '',
    location: '',
    roomNumber: '',
    description: '',
    isActive: true,
  });

  const [batches, setBatches] = useState<AdminBatchItem[]>(initialBatches);
  const [dialogOpen, setDialogOpen] = useState(Boolean(matchedInitialCourse));
  const [editingBatch, setEditingBatch] = useState<AdminBatchItem | null>(null);
  const [form, setForm] = useState(() => buildEmptyForm(matchedInitialCourse));
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const openCreate = () => {
    setEditingBatch(null);
    setForm(buildEmptyForm(null));
    setError(null);
    setDialogOpen(true);
  };

  const openEdit = (batch: AdminBatchItem) => {
    setEditingBatch(batch);
    setForm({
      name: batch.name,
      code: batch.code,
      courseId: batch.courseId || '',
      category: batch.category,
      mode: batch.mode,
      fee: batch.fee != null ? String(batch.fee) : '',
      installments: String(batch.installments || 1),
      capacity: batch.capacity != null ? String(batch.capacity) : '',
      startDate: batch.startDate ? batch.startDate.slice(0, 10) : '',
      endDate: batch.endDate ? batch.endDate.slice(0, 10) : '',
      location: batch.location || '',
      roomNumber: batch.roomNumber || '',
      description: batch.description || '',
      isActive: batch.isActive,
    });
    setError(null);
    setDialogOpen(true);
  };

  const handleCourseChange = (newCourseId: string) => {
    const course = courses.find((c) => c.id === newCourseId);
    setForm((prev) => ({
      ...prev,
      courseId: newCourseId,
      category: course ? course.category : prev.category,
      fee: prev.fee === '' && course?.price != null ? String(course.price) : prev.fee,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      const isEdit = Boolean(editingBatch);
      const res = await fetch('/api/admin/batches', {
        method: isEdit ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(isEdit ? { id: editingBatch!.id } : {}),
          name: form.name,
          code: form.code,
          courseId: form.courseId || null,
          category: form.category,
          mode: form.mode,
          fee: form.fee === '' ? null : Number(form.fee),
          installments: Number(form.installments) || 1,
          capacity: form.capacity === '' ? null : Number(form.capacity),
          startDate: form.startDate || null,
          endDate: form.endDate || null,
          location: form.location,
          roomNumber: form.roomNumber,
          description: form.description,
          isActive: form.isActive,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Failed to save batch');
        return;
      }

      if (isEdit) {
        setBatches((prev) => prev.map((b) => (b.id === editingBatch!.id ? data.batch : b)));
      } else {
        setBatches((prev) => [data.batch, ...prev]);
      }
      setDialogOpen(false);
      router.refresh();
    } catch {
      setError('Network error while saving batch.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (batch: AdminBatchItem) => {
    if (!confirm(`Delete batch "${batch.name}" (${batch.code})?`)) return;
    setDeletingId(batch.id);
    try {
      const res = await fetch('/api/admin/batches', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: batch.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.message || 'Could not delete batch');
        return;
      }
      setBatches((prev) => prev.filter((b) => b.id !== batch.id));
      router.refresh();
    } catch {
      alert('Network error while deleting batch.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-8 animate-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-navy">Batch Management</h1>
          <p className="text-muted-foreground text-sm sm:text-base mt-1">
            Create and manage class batches, fees, and installment schedules
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/dashboard/admin/courses">
            <Button variant="outline">Manage Courses</Button>
          </Link>
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Add Batch
          </Button>
        </div>
      </div>

      <div className="table-shell">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-background/70 text-xs uppercase tracking-wider text-muted-foreground">
              <th className="text-left p-4 font-semibold">Batch Name</th>
              <th className="text-left p-4 font-semibold">Course</th>
              <th className="text-left p-4 font-semibold">Category</th>
              <th className="text-left p-4 font-semibold">Mode</th>
              <th className="text-left p-4 font-semibold">Students</th>
              <th className="text-left p-4 font-semibold">Fee</th>
              <th className="text-left p-4 font-semibold">Status</th>
              <th className="text-right p-4 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {batches.map((b) => (
              <tr key={b.id} className="hover:bg-primary-light/30 transition-colors">
                <td className="p-4">
                  <div className="font-semibold text-navy">{b.name}</div>
                  <div className="text-xs font-mono text-muted-foreground">{b.code}</div>
                </td>
                <td className="p-4 text-muted-foreground">{b.course?.name || '—'}</td>
                <td className="p-4">
                  <span className="text-xs font-bold text-muted-foreground uppercase">
                    {b.category.replace(/_/g, ' ')}
                  </span>
                </td>
                <td className="p-4">
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                      b.mode === 'ONLINE'
                        ? 'bg-primary-light text-primary border-primary/20'
                        : 'bg-accent-light text-navy border-accent'
                    }`}
                  >
                    {b.mode}
                  </span>
                </td>
                <td className="p-4 font-semibold text-navy tabular-nums">{b._count.enrollments}</td>
                <td className="p-4">
                  <div className="font-semibold text-navy tabular-nums">
                    {b.fee != null ? formatCurrency(b.fee) : '—'}
                  </div>
                  {b.fee != null && (
                    <div className="text-[11px] text-muted-foreground">
                      {b.installments} {b.installments === 1 ? 'installment' : 'installments'}
                    </div>
                  )}
                </td>
                <td className="p-4">
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                      b.isActive
                        ? 'bg-success-light text-success border-success/20'
                        : 'bg-muted text-muted-foreground border-border'
                    }`}
                  >
                    {b.isActive ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="p-4 text-right">
                  <div className="inline-flex items-center gap-1">
                    <Button size="sm" variant="outline" onClick={() => openEdit(b)} className="text-xs">
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 text-destructive hover:text-destructive"
                      disabled={deletingId === b.id}
                      onClick={() => handleDelete(b)}
                      title="Delete Batch"
                    >
                      {deletingId === b.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                    </Button>
                  </div>
                </td>
              </tr>
            ))}

            {batches.length === 0 && (
              <tr>
                <td colSpan={8} className="text-center py-12 text-muted-foreground">
                  <div className="w-12 h-12 rounded-2xl bg-primary-light text-primary flex items-center justify-center mx-auto mb-3">
                    <Users className="h-6 w-6" />
                  </div>
                  <div className="font-semibold text-navy mb-1">No batches created yet</div>
                  <p className="text-xs mb-4">
                    Create a batch and set its fee so students can select it during registration.
                  </p>
                  <Button size="sm" onClick={openCreate}>
                    <Plus className="h-4 w-4" />
                    Add First Batch
                  </Button>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Batch Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[560px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingBatch ? 'Edit Batch' : 'Create New Batch'}</DialogTitle>
            <DialogDescription>
              Student fees are automatically calculated from the batch fee and installment count.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 pt-2">
            {error && (
              <div className="p-3 text-xs bg-destructive-light text-destructive rounded-xl border border-destructive/20 font-medium">
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="batch-course">Linked Course (Recommended)</Label>
              <select
                id="batch-course"
                className="input"
                value={form.courseId}
                onChange={(e) => handleCourseChange(e.target.value)}
              >
                <option value="">-- No Course Linked --</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.category.replace(/_/g, ' ')})
                  </option>
                ))}
              </select>
              {courses.length === 0 && (
                <p className="text-[11px] text-muted-foreground">
                  Tip: Create a course in{' '}
                  <Link href="/dashboard/admin/courses" className="text-primary font-semibold hover:underline">
                    Course Management
                  </Link>{' '}
                  first so students enrolling in this batch get full course access.
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="batch-name">Batch Name *</Label>
                <Input
                  id="batch-name"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Class 11 Biology - Morning Batch"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="batch-code">Batch Code {editingBatch ? '' : '(Optional)'}</Label>
                <Input
                  id="batch-code"
                  disabled={Boolean(editingBatch)}
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                  placeholder="Auto-generated if blank"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="batch-cat">Academic Category *</Label>
                <select
                  id="batch-cat"
                  className="input"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="batch-mode">Learning Mode *</Label>
                <select
                  id="batch-mode"
                  className="input"
                  value={form.mode}
                  onChange={(e) => setForm({ ...form, mode: e.target.value as 'ONLINE' | 'OFFLINE' })}
                >
                  <option value="ONLINE">Online</option>
                  <option value="OFFLINE">Offline</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="batch-fee">Batch Fee (₹) *</Label>
                <Input
                  id="batch-fee"
                  type="number"
                  min={0}
                  required
                  value={form.fee}
                  onChange={(e) => setForm({ ...form, fee: e.target.value })}
                  placeholder="e.g. 25000"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="batch-inst">Installments *</Label>
                <Input
                  id="batch-inst"
                  type="number"
                  min={1}
                  max={12}
                  required
                  value={form.installments}
                  onChange={(e) => setForm({ ...form, installments: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="batch-cap">Capacity</Label>
                <Input
                  id="batch-cap"
                  type="number"
                  min={1}
                  value={form.capacity}
                  onChange={(e) => setForm({ ...form, capacity: e.target.value })}
                  placeholder="50"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="batch-start">Start Date</Label>
                <Input
                  id="batch-start"
                  type="date"
                  value={form.startDate}
                  onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="batch-end">End Date</Label>
                <Input
                  id="batch-end"
                  type="date"
                  value={form.endDate}
                  onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                />
              </div>
            </div>

            {form.mode === 'OFFLINE' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-accent-light/40 border border-accent">
                <div className="space-y-1.5">
                  <Label htmlFor="batch-loc">Center Location</Label>
                  <Input
                    id="batch-loc"
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    placeholder="e.g. Kolkata Main Center"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="batch-room">Room Number</Label>
                  <Input
                    id="batch-room"
                    value={form.roomNumber}
                    onChange={(e) => setForm({ ...form, roomNumber: e.target.value })}
                    placeholder="e.g. Lab 2"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="batch-desc">Description</Label>
              <Input
                id="batch-desc"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Class timings, schedule, or notes"
              />
            </div>

            <label className="flex items-center gap-2 text-sm text-navy cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                className="w-4 h-4 rounded border-input text-primary focus:ring-primary"
              />
              <span>Active Batch (visible during student registration)</span>
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : editingBatch ? (
                  'Save Batch'
                ) : (
                  'Create Batch'
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
