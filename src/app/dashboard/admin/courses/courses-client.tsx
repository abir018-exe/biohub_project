'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Card } from '@/components/ui/card';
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
import { Plus, GraduationCap, ArrowRight, Pencil, Trash2, Loader2 } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';

export interface AdminCourseItem {
  id: string;
  name: string;
  slug: string;
  category: string;
  description: string | null;
  duration: string | null;
  totalChapters: number;
  isActive: boolean;
  featured: boolean;
  price: number | null;
  createdAt: string;
  _count: {
    batches: number;
    enrollments: number;
  };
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

const EMPTY_FORM = {
  name: '',
  category: 'CLASS_11',
  price: '',
  duration: '1 year',
  totalChapters: '0',
  description: '',
  isActive: true,
  featured: false,
};

export function CoursesClient({ initialCourses }: { initialCourses: AdminCourseItem[] }) {
  const router = useRouter();
  const [courses, setCourses] = useState<AdminCourseItem[]>(initialCourses);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<AdminCourseItem | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const openCreate = () => {
    setEditingCourse(null);
    setForm(EMPTY_FORM);
    setError(null);
    setDialogOpen(true);
  };

  const openEdit = (course: AdminCourseItem) => {
    setEditingCourse(course);
    setForm({
      name: course.name,
      category: course.category,
      price: course.price != null ? String(course.price) : '',
      duration: course.duration || '',
      totalChapters: String(course.totalChapters || 0),
      description: course.description || '',
      isActive: course.isActive,
      featured: course.featured,
    });
    setError(null);
    setDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      const isEdit = Boolean(editingCourse);
      const res = await fetch('/api/admin/courses', {
        method: isEdit ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(isEdit ? { id: editingCourse!.id } : {}),
          name: form.name,
          category: form.category,
          price: form.price === '' ? null : Number(form.price),
          duration: form.duration,
          totalChapters: Number(form.totalChapters) || 0,
          description: form.description,
          isActive: form.isActive,
          featured: form.featured,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Failed to save course');
        return;
      }

      if (isEdit) {
        setCourses((prev) => prev.map((c) => (c.id === editingCourse!.id ? data.course : c)));
      } else {
        setCourses((prev) => [data.course, ...prev]);
      }
      setDialogOpen(false);
      router.refresh();
    } catch {
      setError('Network error while saving course.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (course: AdminCourseItem) => {
    if (!confirm(`Delete course "${course.name}"?`)) return;
    setDeletingId(course.id);
    try {
      const res = await fetch('/api/admin/courses', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: course.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.message || 'Could not delete course');
        return;
      }
      setCourses((prev) => prev.filter((c) => c.id !== course.id));
      router.refresh();
    } catch {
      alert('Network error while deleting course.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-8 animate-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-navy">Course Management</h1>
          <p className="text-muted-foreground text-sm sm:text-base mt-1">
            Create and manage Biology courses, pricing, and linked batches
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/dashboard/admin/batches">
            <Button variant="outline">Manage Batches</Button>
          </Link>
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Add Course
          </Button>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {courses.map((course) => (
          <Card key={course.id} className="p-6 flex flex-col justify-between hover:-translate-y-0.5 group">
            <div>
              <div className="flex items-start justify-between gap-2 mb-4">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-bold uppercase tracking-wider text-primary bg-primary-light px-3 py-1 rounded-full border border-primary/15">
                    {course.category.replace(/_/g, ' ')}
                  </span>
                  {!course.isActive && (
                    <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-muted text-muted-foreground border border-border">
                      Inactive
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8"
                    onClick={() => openEdit(course)}
                    title="Edit Course"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-destructive hover:text-destructive"
                    disabled={deletingId === course.id}
                    onClick={() => handleDelete(course)}
                    title="Delete Course"
                  >
                    {deletingId === course.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="w-3.5 h-3.5" />
                    )}
                  </Button>
                </div>
              </div>

              <h3 className="font-heading font-bold text-navy text-lg mb-2">{course.name}</h3>
              <p className="text-muted-foreground text-sm mb-5 leading-relaxed line-clamp-3">
                {course.description || 'No description provided.'}
              </p>

              <div className="grid grid-cols-2 gap-3 mb-5 p-3.5 rounded-xl bg-background border border-border/60">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Batches
                  </div>
                  <div className="text-lg font-heading font-extrabold text-navy tabular-nums">
                    {course._count.batches}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Enrollments
                  </div>
                  <div className="text-lg font-heading font-extrabold text-navy tabular-nums">
                    {course._count.enrollments}
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-border/70 flex items-center justify-between gap-2">
              <div>
                <div className="text-xl font-heading font-extrabold text-navy tabular-nums">
                  {course.price != null ? formatCurrency(course.price) : 'Free'}
                </div>
                {course.duration && (
                  <div className="text-[11px] text-muted-foreground">{course.duration}</div>
                )}
              </div>
              <Link
                href={`/dashboard/admin/batches?courseId=${course.id}`}
                className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
              >
                + Add Batch <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </Card>
        ))}

        {courses.length === 0 && (
          <div className="sm:col-span-2 lg:col-span-3 card p-12 text-center">
            <div className="w-14 h-14 rounded-2xl bg-primary-light text-primary flex items-center justify-center mx-auto mb-4">
              <GraduationCap className="h-7 w-7" />
            </div>
            <h3 className="font-heading font-bold text-navy text-lg mb-2">No courses found</h3>
            <p className="text-muted-foreground text-sm mb-4">Create your first course to get started.</p>
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Add Course
            </Button>
          </div>
        )}
      </div>

      {/* Add / Edit Course Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[520px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingCourse ? 'Edit Course' : 'Create New Course'}</DialogTitle>
            <DialogDescription>
              Courses organize your curriculum and can contain multiple online or offline batches.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 pt-2">
            {error && (
              <div className="p-3 text-xs bg-destructive-light text-destructive rounded-xl border border-destructive/20 font-medium">
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="course-name">Course Name *</Label>
              <Input
                id="course-name"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Class 11 Biology - NEET Foundation"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="course-category">Academic Category *</Label>
                <select
                  id="course-category"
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
                <Label htmlFor="course-price">Default Fee / Price (₹)</Label>
                <Input
                  id="course-price"
                  type="number"
                  min={0}
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  placeholder="e.g. 25000"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="course-duration">Duration</Label>
                <Input
                  id="course-duration"
                  value={form.duration}
                  onChange={(e) => setForm({ ...form, duration: e.target.value })}
                  placeholder="e.g. 1 year / 6 months"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="course-chapters">Total Chapters</Label>
                <Input
                  id="course-chapters"
                  type="number"
                  min={0}
                  value={form.totalChapters}
                  onChange={(e) => setForm({ ...form, totalChapters: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="course-desc">Description</Label>
              <textarea
                id="course-desc"
                rows={3}
                className="input min-h-[84px] py-2.5"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Syllabus focus, key topics, and target exam..."
              />
            </div>

            <div className="flex flex-wrap items-center gap-6 pt-1">
              <label className="flex items-center gap-2 text-sm text-navy cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  className="w-4 h-4 rounded border-input text-primary focus:ring-primary"
                />
                <span>Active Course</span>
              </label>
              <label className="flex items-center gap-2 text-sm text-navy cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                  className="w-4 h-4 rounded border-input text-primary focus:ring-primary"
                />
                <span>Featured</span>
              </label>
            </div>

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
                ) : editingCourse ? (
                  'Save Changes'
                ) : (
                  'Create Course'
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
