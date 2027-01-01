'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Plus, Search, ExternalLink, Trash2, Loader2, Pencil } from 'lucide-react';

interface Batch {
  id: string;
  name: string;
  code: string;
}

interface NoteItem {
  id: string;
  title: string;
  description: string | null;
  fileUrl: string;
  category: string;
  batchId?: string | null;
  uploadDate: string | Date;
  isPublished: boolean;
  isDemo?: boolean;
  batch: { name: string } | null;
  chapter: { name: string } | null;
}

export function NotesClient({
  initialNotes,
  batches,
}: {
  initialNotes: NoteItem[];
  batches: Batch[];
}) {
  const router = useRouter();
  const [notes, setNotes] = useState<NoteItem[]>(initialNotes);
  const [search, setSearch] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<NoteItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('CLASS_11');
  const [batchId, setBatchId] = useState(batches[0]?.id || '');
  const [driveUrl, setDriveUrl] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [isDemo, setIsDemo] = useState(false);

  const openCreateModal = () => {
    setEditingNote(null);
    setTitle('');
    setDescription('');
    setCategory('CLASS_11');
    setBatchId(batches[0]?.id || '');
    setDriveUrl('');
    setIsPublished(true);
    setIsDemo(false);
    setError(null);
    setIsOpen(true);
  };

  const openEditModal = (n: NoteItem) => {
    setEditingNote(n);
    setTitle(n.title);
    setDescription(n.description || '');
    setCategory(n.category);
    setBatchId(n.batchId || (n.isDemo ? '' : batches[0]?.id || ''));
    setDriveUrl(n.fileUrl);
    setIsPublished(n.isPublished);
    setIsDemo(Boolean(n.isDemo));
    setError(null);
    setIsOpen(true);
  };

  const filteredNotes = notes.filter((n) => {
    const q = search.toLowerCase();
    return (
      n.title.toLowerCase().includes(q) ||
      n.category.toLowerCase().includes(q) ||
      (n.batch?.name && n.batch.name.toLowerCase().includes(q))
    );
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedUrl = driveUrl.trim();
    if (!trimmedUrl.includes('drive.google.com') && !trimmedUrl.includes('docs.google.com')) {
      setError('Please enter a valid Google Drive or Google Docs link.');
      return;
    }

    setError(null);
    setSaving(true);

    try {
      const isEdit = Boolean(editingNote);
      const res = await fetch('/api/admin/notes', {
        method: isEdit ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(isEdit ? { id: editingNote!.id } : {}),
          title,
          description,
          category,
          batchId: batchId || null,
          fileUrl: trimmedUrl,
          isPublished,
          isDemo,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to save note link');
      }

      if (isEdit) {
        setNotes((prev) => prev.map((n) => (n.id === editingNote!.id ? data.note : n)));
      } else {
        setNotes([data.note, ...notes]);
      }
      setIsOpen(false);
      setEditingNote(null);
      setTitle('');
      setDescription('');
      setDriveUrl('');
      router.refresh();
    } catch (err: any) {
      setError(err.message || 'An error occurred while saving');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (note: NoteItem) => {
    if (!confirm(`Delete note "${note.title}"?`)) return;
    setDeletingId(note.id);
    try {
      const res = await fetch('/api/admin/notes', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: note.id }),
      });
      if (!res.ok) {
        alert('Failed to delete note');
        return;
      }
      setNotes((prev) => prev.filter((n) => n.id !== note.id));
      router.refresh();
    } catch {
      alert('Error deleting note');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6 animate-in">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-navy">Notes Management</h1>
          <p className="text-muted-foreground text-sm sm:text-base mt-1">
            Share Google Drive links for study notes and cheat sheets with your students
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative">
            <Search className="h-4 w-4 absolute left-3.5 top-3.5 text-muted-foreground" />
            <Input
              placeholder="Search notes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 w-full sm:w-[260px]"
            />
          </div>

          <Dialog
            open={isOpen}
            onOpenChange={(open) => {
              setIsOpen(open);
              if (!open) setEditingNote(null);
            }}
          >
            <DialogTrigger asChild>
              <Button onClick={openCreateModal}>
                <Plus className="h-4 w-4" />
                Add Notes Link
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[480px]">
              <DialogHeader>
                <DialogTitle>
                  {editingNote ? 'Edit Study Notes' : 'Add Notes Google Drive Link'}
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4 pt-2">
                {error && (
                  <div className="p-3 text-xs bg-destructive-light text-destructive rounded-xl border border-destructive/20 font-medium">
                    {error}
                  </div>
                )}
                <div className="space-y-1.5">
                  <Label htmlFor="note-title">Notes Title *</Label>
                  <Input
                    id="note-title"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Chapter 5 - Genetics Key Notes & Formula Sheet"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="note-desc">Description</Label>
                  <Input
                    id="note-desc"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Comprehensive summary for board exams and NEET"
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
                    <Label>{isDemo ? 'Batch (Optional for Demo)' : 'Target Batch *'}</Label>
                    <select required={!isDemo} className="input" value={batchId} onChange={(e) => setBatchId(e.target.value)}>
                      <option value="">{isDemo ? '-- Demo Only (Non-Enrolled Users) --' : '-- Select Batch --'}</option>
                      {batches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="note-url">Google Drive Link *</Label>
                  <Input
                    id="note-url"
                    type="url"
                    required
                    value={driveUrl}
                    onChange={(e) => setDriveUrl(e.target.value)}
                    placeholder="https://drive.google.com/file/d/.../view?usp=sharing"
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Set Google Drive sharing to &ldquo;Anyone with the link → Viewer&rdquo; so students can open it.
                  </p>
                </div>
                <div className="space-y-2">
                  <label className="flex items-center gap-2 text-sm text-navy cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isDemo}
                      onChange={(e) => setIsDemo(e.target.checked)}
                      className="w-4 h-4 rounded border-input text-primary focus:ring-primary"
                    />
                    <span>Show in Demo Section (Free for non-enrolled users)</span>
                  </label>
                  <label className="flex items-center gap-2 text-sm text-navy cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isPublished}
                      onChange={(e) => setIsPublished(e.target.checked)}
                      className="w-4 h-4 rounded border-input text-primary focus:ring-primary"
                    />
                    <span>Published (visible to enrolled batch students)</span>
                  </label>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" variant="outline" onClick={() => setIsOpen(false)} disabled={saving}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={saving}>
                    {saving ? 'Saving...' : editingNote ? 'Save Changes' : 'Save & Publish'}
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
              <th className="text-left p-4 font-semibold">Title</th>
              <th className="text-left p-4 font-semibold">Category</th>
              <th className="text-left p-4 font-semibold">Batch / Chapter</th>
              <th className="text-left p-4 font-semibold">Added</th>
              <th className="text-left p-4 font-semibold">Status</th>
              <th className="text-right p-4 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {filteredNotes.map((n) => (
              <tr key={n.id} className="hover:bg-primary-light/30 transition-colors">
                <td className="p-4 font-semibold text-navy">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span>{n.title}</span>
                    {n.isDemo && (
                      <span className="px-2 py-0.5 rounded-full bg-lime text-navy text-[10px] font-extrabold uppercase">
                        Demo
                      </span>
                    )}
                  </div>
                </td>
                <td className="p-4">
                  <span className="text-xs font-bold px-2.5 py-1 rounded-full border bg-primary-light text-primary border-primary/15">
                    {n.category.replace('_', ' ')}
                  </span>
                </td>
                <td className="p-4 text-muted-foreground">
                  {n.batch?.name || n.chapter?.name || (n.isDemo ? 'Demo Library' : 'Unassigned')}
                </td>
                <td className="p-4 text-muted-foreground tabular-nums">
                  {new Date(n.uploadDate).toLocaleDateString()}
                </td>
                <td className="p-4">
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                      n.isPublished
                        ? 'bg-success-light text-success border-success/20'
                        : 'bg-muted text-muted-foreground border-border'
                    }`}
                  >
                    {n.isPublished ? 'Published' : 'Draft'}
                  </span>
                </td>
                <td className="p-4 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <a
                      href={n.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center text-xs font-bold text-primary hover:underline gap-1 mr-1"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Open Drive
                    </a>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 text-navy hover:text-primary"
                      onClick={() => openEditModal(n)}
                      title="Edit Notes"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 text-destructive hover:text-destructive"
                      disabled={deletingId === n.id}
                      onClick={() => handleDelete(n)}
                      title="Delete Note"
                    >
                      {deletingId === n.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
            {filteredNotes.length === 0 && (
              <tr>
                <td colSpan={6} className="text-center py-10 text-muted-foreground">
                  No notes found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
