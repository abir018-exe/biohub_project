'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Plus, Search, Play } from 'lucide-react';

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
  uploadDate: string | Date;
  isPublished: boolean;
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
  const [videos, setVideos] = useState<VideoItem[]>(initialVideos);
  const [search, setSearch] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('CLASS_11');
  const [batchId, setBatchId] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('45');
  const [uploadType, setUploadType] = useState<'url' | 'file'>('url');
  const [videoUrl, setVideoUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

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
    setError(null);
    setSaving(true);

    try {
      let finalVideoUrl = videoUrl;

      if (uploadType === 'file') {
        if (!selectedFile) {
          throw new Error('Please select a video file (.mp4, .webm)');
        }
        const uploadForm = new FormData();
        uploadForm.append('file', selectedFile);
        uploadForm.append('folder', 'videos');

        const uploadRes = await fetch('/api/upload', {
          method: 'POST',
          body: uploadForm,
        });

        if (!uploadRes.ok) {
          const errData = await uploadRes.json();
          throw new Error(errData.message || 'Video upload failed');
        }

        const uploadData = await uploadRes.json();
        finalVideoUrl = uploadData.url;
      }

      if (!finalVideoUrl) {
        throw new Error('Video URL or file is required');
      }

      const res = await fetch('/api/admin/videos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          description,
          category,
          batchId: batchId || null,
          videoUrl: finalVideoUrl,
          duration: Number(durationMinutes) * 60,
          isPublished: true,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || 'Failed to save video record');
      }

      const { video } = await res.json();
      setVideos([video, ...videos]);
      setIsOpen(false);
      setTitle('');
      setDescription('');
      setVideoUrl('');
      setSelectedFile(null);
    } catch (err: any) {
      setError(err.message || 'An error occurred during save');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-in">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-navy">Video Lectures</h1>
          <p className="text-muted-foreground text-sm sm:text-base mt-1">
            Upload recordings and link video lecture classes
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

          <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4" />
                Upload Video
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>Add Video Lecture</DialogTitle>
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
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Batch (Optional)</Label>
                    <select className="input" value={batchId} onChange={(e) => setBatchId(e.target.value)}>
                      <option value="">-- All Batches --</option>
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
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(e.target.value)}
                    placeholder="45"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Video Source</Label>
                  <div className="flex flex-wrap gap-4 py-1">
                    <label className="flex items-center gap-2 text-sm cursor-pointer font-medium text-navy">
                      <input
                        type="radio"
                        checked={uploadType === 'url'}
                        onChange={() => setUploadType('url')}
                        className="text-primary focus:ring-primary"
                      />
                      <span>Direct URL / Embed Link</span>
                    </label>
                    <label className="flex items-center gap-2 text-sm cursor-pointer font-medium text-navy">
                      <input
                        type="radio"
                        checked={uploadType === 'file'}
                        onChange={() => setUploadType('file')}
                        className="text-primary focus:ring-primary"
                      />
                      <span>Upload Video File</span>
                    </label>
                  </div>

                  {uploadType === 'url' ? (
                    <Input
                      placeholder="https://example.com/video.mp4 or YouTube URL"
                      value={videoUrl}
                      onChange={(e) => setVideoUrl(e.target.value)}
                      required
                    />
                  ) : (
                    <Input
                      type="file"
                      accept="video/mp4,video/webm"
                      required
                      onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                      className="pt-2.5"
                    />
                  )}
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" variant="outline" onClick={() => setIsOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={saving}>
                    {saving ? 'Saving...' : 'Add Video Lecture'}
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
              <th className="text-right p-4 font-semibold">Watch</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {filteredVideos.map((v) => (
              <tr key={v.id} className="hover:bg-primary-light/30 transition-colors">
                <td className="p-4 font-semibold text-navy">{v.title}</td>
                <td className="p-4">
                  <span className="text-xs font-bold px-2.5 py-1 rounded-full border bg-primary-light text-primary border-primary/15">
                    {v.category.replace('_', ' ')}
                  </span>
                </td>
                <td className="p-4 text-muted-foreground">
                  {v.batch?.name || v.chapter?.name || 'All students'}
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
                  <a
                    href={v.videoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center text-xs font-bold text-primary hover:underline gap-1"
                  >
                    <Play className="h-3.5 w-3.5" />
                    Watch
                  </a>
                </td>
              </tr>
            ))}
            {filteredVideos.length === 0 && (
              <tr>
                <td colSpan={6} className="text-center py-10 text-muted-foreground">
                  No video lectures recorded yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
