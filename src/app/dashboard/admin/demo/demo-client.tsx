'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ClipboardList,
  FileText,
  Loader2,
  Pencil,
  Play,
  Plus,
  Presentation,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

interface BatchOption {
  id: string;
  name: string;
  code: string;
}

interface DemoMediaRecord {
  id: string;
  title: string;
  description: string | null;
  url: string;
  category: string;
  batchId: string | null;
  batchName: string | null;
  duration?: number | null;
  isPublished: boolean;
}

interface DemoTestRecord {
  id: string;
  title: string;
  category: string;
  duration: number;
  totalQuestions: number;
  totalMarks: number;
  isPublished: boolean;
  batchName: string | null;
}

type ModalKind = 'VIDEO' | 'PPT' | 'NOTE';

export function AdminDemoClient({
  initialTests,
  initialVideos,
  initialPpts,
  initialNotes,
  batches,
}: {
  initialTests: DemoTestRecord[];
  initialVideos: DemoMediaRecord[];
  initialPpts: DemoMediaRecord[];
  initialNotes: DemoMediaRecord[];
  batches: BatchOption[];
}) {
  const router = useRouter();
  const [tests, setTests] = useState<DemoTestRecord[]>(initialTests);
  const [videos, setVideos] = useState<DemoMediaRecord[]>(initialVideos);
  const [ppts, setPpts] = useState<DemoMediaRecord[]>(initialPpts);
  const [notes, setNotes] = useState<DemoMediaRecord[]>(initialNotes);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalKind, setModalKind] = useState<ModalKind>('VIDEO');
  const [editingItem, setEditingItem] = useState<DemoMediaRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('CLASS_11');
  const [batchId, setBatchId] = useState('');
  const [url, setUrl] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('30');

  const openCreate = (kind: ModalKind) => {
    setModalKind(kind);
    setEditingItem(null);
    setTitle('');
    setDescription('');
    setCategory('CLASS_11');
    setBatchId('');
    setUrl('');
    setDurationMinutes('30');
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (kind: ModalKind, item: DemoMediaRecord) => {
    setModalKind(kind);
    setEditingItem(item);
    setTitle(item.title);
    setDescription(item.description || '');
    setCategory(item.category);
    setBatchId(item.batchId || '');
    setUrl(item.url);
    setDurationMinutes(item.duration ? String(Math.max(1, Math.round(item.duration / 60))) : '30');
    setError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);

    const endpoint =
      modalKind === 'VIDEO'
        ? '/api/admin/videos'
        : modalKind === 'PPT'
          ? '/api/admin/ppts'
          : '/api/admin/notes';

    const isEdit = Boolean(editingItem);
    const payload =
      modalKind === 'VIDEO'
        ? {
            ...(isEdit ? { id: editingItem!.id } : {}),
            title,
            description,
            category,
            batchId: batchId || null,
            videoUrl: url.trim(),
            duration: Number(durationMinutes) * 60,
            isPublished: true,
            isDemo: true,
          }
        : {
            ...(isEdit ? { id: editingItem!.id } : {}),
            title,
            description,
            category,
            batchId: batchId || null,
            fileUrl: url.trim(),
            isPublished: true,
            isDemo: true,
          };

    try {
      const res = await fetch(endpoint, {
        method: isEdit ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Failed to save demo item');
        return;
      }

      const raw = data.video || data.ppt || data.note;
      const mapped: DemoMediaRecord = {
        id: raw.id,
        title: raw.title,
        description: raw.description,
        url: raw.videoUrl || raw.fileUrl,
        category: raw.category,
        batchId: raw.batchId || null,
        batchName: raw.batch?.name || null,
        duration: raw.duration ?? null,
        isPublished: raw.isPublished,
      };

      const updater =
        modalKind === 'VIDEO' ? setVideos : modalKind === 'PPT' ? setPpts : setNotes;

      updater((prev) =>
        isEdit ? prev.map((item) => (item.id === mapped.id ? mapped : item)) : [mapped, ...prev]
      );
      setModalOpen(false);
      router.refresh();
    } catch {
      setError('Network error while saving demo item');
    } finally {
      setSaving(false);
    }
  };

  const removeFromDemo = async (
    kind: ModalKind | 'TEST',
    id: string
  ) => {
    setBusyId(id);
    const endpoint =
      kind === 'VIDEO'
        ? '/api/admin/videos'
        : kind === 'PPT'
          ? '/api/admin/ppts'
          : kind === 'NOTE'
            ? '/api/admin/notes'
            : '/api/admin/mock-tests';
    try {
      const res = await fetch(endpoint, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, isDemo: false }),
      });
      if (!res.ok) {
        alert('Failed to remove item from demo section');
        return;
      }
      if (kind === 'VIDEO') setVideos((p) => p.filter((x) => x.id !== id));
      if (kind === 'PPT') setPpts((p) => p.filter((x) => x.id !== id));
      if (kind === 'NOTE') setNotes((p) => p.filter((x) => x.id !== id));
      if (kind === 'TEST') setTests((p) => p.filter((x) => x.id !== id));
      router.refresh();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6 animate-in">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-lime text-navy text-[11px] font-extrabold uppercase mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            Non-Enrolled User Showcase
          </div>
          <h1 className="font-heading text-xl sm:text-3xl font-extrabold text-navy">
            Demo Content Manager
          </h1>
          <p className="text-muted-foreground text-xs sm:text-base mt-1">
            Add &amp; manage free demo Mock Tests, Videos, PPTs, and Notes visible to normal signed-in users without a batch.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => openCreate('VIDEO')} className="gap-1.5">
            <Plus className="w-4 h-4" />
            Demo Video
          </Button>
          <Button size="sm" variant="outline" onClick={() => openCreate('PPT')} className="gap-1.5">
            <Plus className="w-4 h-4" />
            Demo PPT
          </Button>
          <Button size="sm" variant="outline" onClick={() => openCreate('NOTE')} className="gap-1.5">
            <Plus className="w-4 h-4" />
            Demo Note
          </Button>
          <Link href="/dashboard/admin/mock-tests?demo=1" prefetch={false}>
            <Button size="sm" variant="secondary" className="gap-1.5">
              <Plus className="w-4 h-4" />
              Demo Mock Test
            </Button>
          </Link>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Card className="p-4">
          <div className="text-xs font-semibold text-muted-foreground uppercase">Demo Mock Tests</div>
          <div className="text-2xl font-heading font-extrabold text-navy mt-1 tabular-nums">{tests.length}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-semibold text-muted-foreground uppercase">Demo Videos</div>
          <div className="text-2xl font-heading font-extrabold text-navy mt-1 tabular-nums">{videos.length}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-semibold text-muted-foreground uppercase">Demo PPTs</div>
          <div className="text-2xl font-heading font-extrabold text-navy mt-1 tabular-nums">{ppts.length}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-semibold text-muted-foreground uppercase">Demo PDF Notes</div>
          <div className="text-2xl font-heading font-extrabold text-navy mt-1 tabular-nums">{notes.length}</div>
        </Card>
      </div>

      {/* Demo Mock Tests */}
      <Card className="p-4 sm:p-6 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-heading font-bold text-navy text-base sm:text-lg flex items-center gap-2">
            <ClipboardList className="w-4 h-4 text-primary" />
            Demo Mock Tests ({tests.length})
          </h2>
          <Link href="/dashboard/admin/mock-tests?demo=1" className="text-xs font-bold text-primary hover:underline">
            + Create / Edit in Mock Tests
          </Link>
        </div>
        <div className="divide-y divide-border/70">
          {tests.map((t) => (
            <div key={t.id} className="py-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="font-semibold text-navy text-sm truncate">{t.title}</div>
                <div className="text-xs text-muted-foreground">
                  {t.category.replace(/_/g, ' ')} • {t.totalQuestions} Qs • {t.totalMarks} marks • {t.duration} min
                </div>
              </div>
              <Button
                size="sm"
                variant="outline"
                disabled={busyId === t.id}
                onClick={() => removeFromDemo('TEST', t.id)}
                className="text-xs text-destructive border-destructive/30 hover:bg-destructive-light shrink-0"
              >
                {busyId === t.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Remove Demo'}
              </Button>
            </div>
          ))}
          {tests.length === 0 && (
            <p className="text-xs text-muted-foreground py-4">
              No demo mock tests yet. Click &ldquo;Demo Mock Test&rdquo; above or edit any existing mock test and check &ldquo;Show in Demo Section&rdquo;.
            </p>
          )}
        </div>
      </Card>

      {/* Videos, PPTs, Notes sections */}
      {[
        { title: 'Demo Video Lectures', kind: 'VIDEO' as const, items: videos, icon: Play },
        { title: 'Demo PPT Presentations', kind: 'PPT' as const, items: ppts, icon: Presentation },
        { title: 'Demo PDF Notes', kind: 'NOTE' as const, items: notes, icon: FileText },
      ].map((section) => (
        <Card key={section.kind} className="p-4 sm:p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-heading font-bold text-navy text-base sm:text-lg flex items-center gap-2">
              <section.icon className="w-4 h-4 text-primary" />
              {section.title} ({section.items.length})
            </h2>
            <Button size="sm" variant="outline" onClick={() => openCreate(section.kind)} className="text-xs">
              <Plus className="w-3.5 h-3.5" />
              Add
            </Button>
          </div>
          <div className="divide-y divide-border/70">
            {section.items.map((item) => (
              <div key={item.id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-semibold text-navy text-sm truncate">{item.title}</div>
                  <div className="text-xs text-muted-foreground truncate">
                    {item.category.replace(/_/g, ' ')}
                    {item.batchName ? ` • Also in ${item.batchName}` : ' • Demo Only'}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-navy hover:text-primary"
                    onClick={() => openEdit(section.kind, item)}
                    title="Edit Demo Item"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-destructive hover:text-destructive"
                    disabled={busyId === item.id}
                    onClick={() => removeFromDemo(section.kind, item.id)}
                    title="Remove from Demo Section"
                  >
                    {busyId === item.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="w-3.5 h-3.5" />
                    )}
                  </Button>
                </div>
              </div>
            ))}
            {section.items.length === 0 && (
              <p className="text-xs text-muted-foreground py-4">
                No {section.title.toLowerCase()} added yet.
              </p>
            )}
          </div>
        </Card>
      ))}

      {/* Add / Edit Demo Media Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-[490px]">
          <DialogHeader>
            <DialogTitle>
              {editingItem ? 'Edit' : 'Add'} Demo{' '}
              {modalKind === 'VIDEO' ? 'Video Lecture' : modalKind === 'PPT' ? 'PPT' : 'PDF Notes'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4 pt-2">
            {error && (
              <div className="p-3 text-xs bg-destructive-light text-destructive rounded-xl border border-destructive/20 font-medium">
                {error}
              </div>
            )}
            <div className="space-y-1.5">
              <Label>Title *</Label>
              <Input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Demo Chapter 1 - Cell Structure"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short summary for students"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Academic Category *</Label>
                <select className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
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
                <Label>Also Link Batch (Optional)</Label>
                <select className="input" value={batchId} onChange={(e) => setBatchId(e.target.value)}>
                  <option value="">-- Demo Only --</option>
                  {batches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            {modalKind === 'VIDEO' && (
              <div className="space-y-1.5">
                <Label>Duration (Minutes)</Label>
                <Input
                  type="number"
                  min={1}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(e.target.value)}
                />
              </div>
            )}
            <div className="space-y-1.5">
              <Label>{modalKind === 'VIDEO' ? 'YouTube Video Link *' : 'Google Drive Link *'}</Label>
              <Input
                type="url"
                required
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder={
                  modalKind === 'VIDEO'
                    ? 'https://www.youtube.com/watch?v=...'
                    : 'https://drive.google.com/file/d/.../view?usp=sharing'
                }
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)} disabled={saving}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : editingItem ? 'Save Changes' : 'Publish Demo'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
