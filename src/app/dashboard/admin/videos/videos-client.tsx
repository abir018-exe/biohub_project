'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Plus, Search, Play, Trash2, Loader2, Pencil } from 'lucide-react';

interface Batch {
  id: string;
  name: string;
  code: string;
}

interface VideoItem {
  id: string;
  title: string;
  description: string | null;
  videoUrl: string;
  duration: number | null;
  category: string;
  batchId?: string | null;
  uploadDate: string | Date;
  isPublished: boolean;
  isDemo?: boolean;
  batch: { name: string } | null;
  chapter: { name: string } | null;
}

export function VideosClient({
  initialVideos,
  batches,
}: {
  initialVideos: VideoItem[];
  batches: Batch[];
}) {
  const router = useRouter();
  const [videos, setVideos] = useState<VideoItem[]>(initialVideos);
  const [search, setSearch] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [editingVideo, setEditingVideo] = useState<VideoItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('CLASS_11');
  const [batchId, setBatchId] = useState(batches[0]?.id || '');
  const [durationMinutes, setDurationMinutes] = useState('45');
  const [videoUrl, setVideoUrl] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [isDemo, setIsDemo] = useState(false);

  const openCreateModal = () => {
    setEditingVideo(null);
    setTitle('');
    setDescription('');
    setCategory('CLASS_11');
    setBatchId(batches[0]?.id || '');
    setDurationMinutes('45');
    setVideoUrl('');
    setIsPublished(true);
    setIsDemo(false);
    setError(null);
    setIsOpen(true);
  };

  const openEditModal = (v: VideoItem) => {
    setEditingVideo(v);
    setTitle(v.title);
    setDescription(v.description || '');
    setCategory(v.category);
    setBatchId(v.batchId || (v.isDemo ? '' : batches[0]?.id || ''));
    setDurationMinutes(v.duration ? String(Math.max(1, Math.round(v.duration / 60))) : '45');
    setVideoUrl(v.videoUrl);
    setIsPublished(v.isPublished);
    setIsDemo(Boolean(v.isDemo));
    setError(null);
    setIsOpen(true);
  };

  const filteredVideos = videos.filter((v) => {
    const q = search.toLowerCase();
    return (
      v.title.toLowerCase().includes(q) ||
      v.category.toLowerCase().includes(q) ||
      (v.batch?.name && v.batch.name.toLowerCase().includes(q))
    );
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = videoUrl.trim();
    if (!trimmed.includes('youtube.com') && !trimmed.includes('youtu.be')) {
      setError('Please enter a valid YouTube video URL (youtube.com or youtu.be).');
      return;
    }

    setError(null);
    setSaving(true);

    try {
      const isEdit = Boolean(editingVideo);
      const res = await fetch('/api/admin/videos', {
        method: isEdit ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(isEdit ? { id: editingVideo!.id } : {}),
          title,
          description,
          category,
          batchId: batchId || null,
          videoUrl: trimmed,
          duration: Number(durationMinutes) * 60,
          isPublished,
          isDemo,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to save video lecture');
      }

      if (isEdit) {
        setVideos((prev) => prev.map((v) => (v.id === editingVideo!.id ? data.video : v)));
      } else {
        setVideos([data.video, ...videos]);
      }
      setIsOpen(false);
      setEditingVideo(null);
      setTitle('');
      setDescription('');
      setVideoUrl('');
      router.refresh();
    } catch (err: any) {
      setError(err.message || 'An error occurred during save');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (video: VideoItem) => {
    if (!confirm(`Delete video lecture "${video.title}"?`)) return;
    setDeletingId(video.id);
    try {
      const res = await fetch('/api/admin/videos', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: video.id }),
      });
      if (!res.ok) {
        alert('Failed to delete video');
        return;
      }
      setVideos((prev) => prev.filter((v) => v.id !== video.id));
      router.refresh();
    } catch {
      alert('Error deleting video');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6 animate-in">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-navy">Video Lectures</h1>
          <p className="text-muted-foreground text-sm sm:text-base mt-1">
            Add YouTube lecture links (unlisted or public) for your students
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative">
            <Search className="h-4 w-4 absolute left-3.5 top-3.5 text-muted-foreground" />
            <Input
              placeholder="Search lectures..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 w-full sm:w-[260px]"
            />
          </div>

          <Dialog
            open={isOpen}
            onOpenChange={(open) => {
              setIsOpen(open);
              if (!open) setEditingVideo(null);
            }}
          >
            <DialogTrigger asChild>
              <Button onClick={openCreateModal}>
                <Plus className="h-4 w-4" />
                Add YouTube Video
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>
                  {editingVideo ? 'Edit Video Lecture' : 'Add YouTube Video Lecture'}
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4 pt-2">
                {error && (
                  <div className="p-3 text-xs bg-destructive-light text-destructive rounded-xl border border-destructive/20 font-medium">
                    {error}
                  </div>
                )}
                <div className="space-y-1.5">
                  <Label htmlFor="vid-title">Lecture Title *</Label>
                  <Input
                    id="vid-title"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Photosynthesis in Higher Plants - Part 1"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="vid-desc">Description</Label>
                  <Input
                    id="vid-desc"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Detailed explanation of light reaction and Calvin cycle"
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
                  <Label htmlFor="vid-duration">Duration (Minutes)</Label>
                  <Input
                    id="vid-duration"
                    type="number"
                    min={1}
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(e.target.value)}
                    placeholder="45"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="vid-url">YouTube Video Link *</Label>
                  <Input
                    id="vid-url"
                    type="url"
                    required
                    placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Supports YouTube watch, youtu.be, live, and unlisted video links. Thumbnail is fetched automatically.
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
                    {saving ? 'Saving...' : editingVideo ? 'Save Changes' : 'Add Video Lecture'}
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
              <th className="text-left p-4 font-semibold">Duration</th>
              <th className="text-left p-4 font-semibold">Status</th>
              <th className="text-right p-4 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {filteredVideos.map((v) => (
              <tr key={v.id} className="hover:bg-primary-light/30 transition-colors">
                <td className="p-4 font-semibold text-navy">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span>{v.title}</span>
                    {v.isDemo && (
                      <span className="px-2 py-0.5 rounded-full bg-lime text-navy text-[10px] font-extrabold uppercase">
                        Demo
                      </span>
                    )}
                  </div>
                </td>
                <td className="p-4">
                  <span className="text-xs font-bold px-2.5 py-1 rounded-full border bg-primary-light text-primary border-primary/15">
                    {v.category.replace('_', ' ')}
                  </span>
                </td>
                <td className="p-4 text-muted-foreground">
                  {v.batch?.name || v.chapter?.name || (v.isDemo ? 'Demo Library' : 'Unassigned')}
                </td>
                <td className="p-4 text-muted-foreground tabular-nums">
                  {v.duration ? Math.floor(v.duration / 60) + ' min' : '—'}
                </td>
                <td className="p-4">
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                      v.isPublished
                        ? 'bg-success-light text-success border-success/20'
                        : 'bg-muted text-muted-foreground border-border'
                    }`}
                  >
                    {v.isPublished ? 'Published' : 'Draft'}
                  </span>
                </td>
                <td className="p-4 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <a
                      href={v.videoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center text-xs font-bold text-primary hover:underline gap-1 mr-1"
                    >
                      <Play className="h-3.5 w-3.5" />
                      YouTube
                    </a>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 text-navy hover:text-primary"
                      onClick={() => openEditModal(v)}
                      title="Edit Video"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 text-destructive hover:text-destructive"
                      disabled={deletingId === v.id}
                      onClick={() => handleDelete(v)}
                      title="Delete Video"
                    >
                      {deletingId === v.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
            {filteredVideos.length === 0 && (
              <tr>
                <td colSpan={6} className="text-center py-10 text-muted-foreground">
                  No video lectures added yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
