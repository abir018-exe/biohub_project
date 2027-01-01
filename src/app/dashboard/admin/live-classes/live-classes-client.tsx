'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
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
import { Plus, Video, Pencil, Trash2, Loader2, ExternalLink } from 'lucide-react';
import { formatDateTime } from '@/lib/utils';

export interface LiveClassItem {
  id: string;
  title: string;
  description: string | null;
  scheduledAt: string;
  duration: number;
  meetingLink: string | null;
  category: string;
  batchId: string | null;
  isOnline: boolean;
  location: string | null;
  isPublished: boolean;
  batch: { id: string; name: string; code: string } | null;
}

interface BatchOption {
  id: string;
  name: string;
  code: string;
  category: string;
  mode: 'ONLINE' | 'OFFLINE';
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

function toDateTimeLocal(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function LiveClassesClient({
  initialClasses,
  batches,
}: {
  initialClasses: LiveClassItem[];
  batches: BatchOption[];
}) {
  const router = useRouter();
  const [classes, setClasses] = useState<LiveClassItem[]>(initialClasses);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<LiveClassItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const defaultBatch = batches[0] || null;
  const emptyForm = () => ({
    title: '',
    description: '',
    batchId: '',
    category: defaultBatch?.category || 'CLASS_11',
    scheduledAt: '',
    duration: '60',
    isOnline: true,
    meetingLink: '',
    location: '',
    isPublished: true,
  });

  const [form, setForm] = useState(emptyForm);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm());
    setError(null);
    setDialogOpen(true);
  };

  const openEdit = (cls: LiveClassItem) => {
    setEditing(cls);
    setForm({
      title: cls.title,
      description: cls.description || '',
      batchId: cls.batchId || '',
      category: cls.category,
      scheduledAt: toDateTimeLocal(cls.scheduledAt),
      duration: String(cls.duration || 60),
      isOnline: cls.isOnline,
      meetingLink: cls.meetingLink || '',
      location: cls.location || '',
      isPublished: cls.isPublished,
    });
    setError(null);
    setDialogOpen(true);
  };

  const handleBatchChange = (newBatchId: string) => {
    const matched = batches.find((b) => b.id === newBatchId);
    setForm((prev) => ({
      ...prev,
      batchId: newBatchId,
      category: matched ? matched.category : prev.category,
      isOnline: matched ? matched.mode === 'ONLINE' : prev.isOnline,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (form.isOnline && !form.meetingLink.includes('meet.google.com')) {
      setError('Please enter a valid Google Meet link (e.g. https://meet.google.com/xxx-yyyy-zzz)');
      return;
    }

    setSaving(true);
    try {
      const isEdit = Boolean(editing);
      const res = await fetch('/api/admin/live-classes', {
        method: isEdit ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(isEdit ? { id: editing!.id } : {}),
          title: form.title,
          description: form.description,
          batchId: form.batchId || null,
          category: form.category,
          scheduledAt: new Date(form.scheduledAt).toISOString(),
          duration: Number(form.duration) || 60,
          isOnline: form.isOnline,
          meetingLink: form.isOnline ? form.meetingLink : null,
          location: !form.isOnline ? form.location : null,
          isPublished: form.isPublished,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Failed to save live class');
        return;
      }

      if (isEdit) {
        setClasses((prev) => prev.map((c) => (c.id === editing!.id ? data.liveClass : c)));
      } else {
        setClasses((prev) => [data.liveClass, ...prev]);
      }
      setDialogOpen(false);
      router.refresh();
    } catch {
      setError('Network error while scheduling class.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cls: LiveClassItem) => {
    if (!confirm(`Delete scheduled class "${cls.title}"?`)) return;
    setDeletingId(cls.id);
    try {
      const res = await fetch('/api/admin/live-classes', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: cls.id }),
      });
      if (!res.ok) {
        alert('Failed to delete live class');
        return;
      }
      setClasses((prev) => prev.filter((c) => c.id !== cls.id));
      router.refresh();
    } catch {
      alert('Network error while deleting class.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-8 animate-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-navy">Live Class Management</h1>
          <p className="text-muted-foreground text-sm sm:text-base mt-1">
            Schedule online Google Meet sessions and offline classroom schedules
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Schedule Class
        </Button>
      </div>

      <div className="table-shell">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-background/70 text-xs uppercase tracking-wider text-muted-foreground">
              <th className="text-left p-4 font-semibold">Title</th>
              <th className="text-left p-4 font-semibold">Batch</th>
              <th className="text-left p-4 font-semibold">Scheduled At</th>
              <th className="text-left p-4 font-semibold">Type</th>
              <th className="text-left p-4 font-semibold">Google Meet / Location</th>
              <th className="text-left p-4 font-semibold">Status</th>
              <th className="text-right p-4 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {classes.map((c) => (
              <tr key={c.id} className="hover:bg-primary-light/30 transition-colors">
                <td className="p-4">
                  <div className="font-semibold text-navy">{c.title}</div>
                  <div className="text-xs text-muted-foreground">
                    {c.category.replace(/_/g, ' ')} • {c.duration} min
                  </div>
                </td>
                <td className="p-4 text-muted-foreground">{c.batch?.name || 'All Batches'}</td>
                <td className="p-4 text-muted-foreground tabular-nums">
                  {formatDateTime(c.scheduledAt)}
                </td>
                <td className="p-4">
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                      c.isOnline
                        ? 'bg-primary-light text-primary border-primary/20'
                        : 'bg-accent-light text-navy border-accent'
                    }`}
                  >
                    {c.isOnline ? 'Online' : 'Offline'}
                  </span>
                </td>
                <td className="p-4">
                  {c.meetingLink ? (
                    <a
                      href={c.meetingLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                    >
                      <Video className="h-3.5 w-3.5" />
                      Join Meet
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : (
                    <span className="text-xs text-muted-foreground">{c.location || '—'}</span>
                  )}
                </td>
                <td className="p-4">
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                      c.isPublished
                        ? 'bg-success-light text-success border-success/20'
                        : 'bg-muted text-muted-foreground border-border'
                    }`}
                  >
                    {c.isPublished ? 'Published' : 'Draft'}
                  </span>
                </td>
                <td className="p-4 text-right">
                  <div className="inline-flex items-center gap-1">
                    <Button size="sm" variant="outline" onClick={() => openEdit(c)} className="text-xs">
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 text-destructive hover:text-destructive"
                      disabled={deletingId === c.id}
                      onClick={() => handleDelete(c)}
                      title="Delete Class"
                    >
                      {deletingId === c.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
            {classes.length === 0 && (
              <tr>
                <td colSpan={7} className="text-center py-12 text-muted-foreground">
                  No live classes scheduled yet. Click &ldquo;Schedule Class&rdquo; to add a Google Meet session.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Schedule / Edit Class Modal */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[520px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Scheduled Class' : 'Schedule Live Class'}</DialogTitle>
            <DialogDescription>
              Provide a Google Meet link for online classes so students can join directly from their dashboard.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 pt-2">
            {error && (
              <div className="p-3 text-xs bg-destructive-light text-destructive rounded-xl border border-destructive/20 font-medium">
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="cls-title">Class Title *</Label>
              <Input
                id="cls-title"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Human Physiology - Doubt & Revision Session"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="cls-batch">Batch (Optional)</Label>
                <select
                  id="cls-batch"
                  className="input"
                  value={form.batchId}
                  onChange={(e) => handleBatchChange(e.target.value)}
                >
                  <option value="">-- All Students (All Batches) --</option>
                  {batches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.mode})
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cls-cat">Academic Category *</Label>
                <select
                  id="cls-cat"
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
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="cls-date">Date &amp; Time *</Label>
                <Input
                  id="cls-date"
                  type="datetime-local"
                  required
                  value={form.scheduledAt}
                  onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cls-dur">Duration (Minutes)</Label>
                <Input
                  id="cls-dur"
                  type="number"
                  min={10}
                  value={form.duration}
                  onChange={(e) => setForm({ ...form, duration: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Class Type</Label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setForm({ ...form, isOnline: true })}
                  className={`h-10 rounded-xl border text-xs font-bold transition-all ${
                    form.isOnline
                      ? 'border-primary bg-primary text-white shadow-sm'
                      : 'border-border bg-white text-navy hover:border-primary/40'
                  }`}
                >
                  Online (Google Meet)
                </button>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, isOnline: false })}
                  className={`h-10 rounded-xl border text-xs font-bold transition-all ${
                    !form.isOnline
                      ? 'border-primary bg-primary text-white shadow-sm'
                      : 'border-border bg-white text-navy hover:border-primary/40'
                  }`}
                >
                  Offline (Classroom)
                </button>
              </div>
            </div>

            {form.isOnline ? (
              <div className="space-y-1.5">
                <Label htmlFor="cls-meet">Google Meet Link *</Label>
                <Input
                  id="cls-meet"
                  type="url"
                  required
                  value={form.meetingLink}
                  onChange={(e) => setForm({ ...form, meetingLink: e.target.value })}
                  placeholder="https://meet.google.com/xxx-yyyy-zzz"
                />
                <p className="text-[11px] text-muted-foreground">
                  Students will see a &ldquo;Join Meeting&rdquo; button opening this Google Meet link.
                </p>
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label htmlFor="cls-loc">Classroom / Center Location</Label>
                <Input
                  id="cls-loc"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  placeholder="e.g. BioHub Main Center - Room 2"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="cls-desc">Topic / Description (Optional)</Label>
              <Input
                id="cls-desc"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Topics to be covered in this session"
              />
            </div>

            <label className="flex items-center gap-2 text-sm text-navy cursor-pointer">
              <input
                type="checkbox"
                checked={form.isPublished}
                onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
                className="w-4 h-4 rounded border-input text-primary focus:ring-primary"
              />
              <span>Publish immediately (visible to students)</span>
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
                ) : editing ? (
                  'Save Changes'
                ) : (
                  'Schedule Class'
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
