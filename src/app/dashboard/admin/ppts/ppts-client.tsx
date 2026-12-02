'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Plus, Upload, Search } from 'lucide-react';

interface Batch {
  id: string;
  name: string;
  code: string;
}

interface PptItem {
  id: string;
  title: string;
  description: string | null;
  fileUrl: string;
  category: string;
  uploadDate: string | Date;
  isPublished: boolean;
  batch: { name: string } | null;
  chapter: { name: string } | null;
}

export function PptsClient({
  initialPpts,
  batches,
}: {
  initialPpts: PptItem[];
  batches: Batch[];
}) {
  const [ppts, setPpts] = useState<PptItem[]>(initialPpts);
  const [search, setSearch] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('CLASS_11');
  const [batchId, setBatchId] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const filteredPpts = ppts.filter((p) => {
    const q = search.toLowerCase();
    return (
      p.title.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      (p.batch?.name && p.batch.name.toLowerCase().includes(q))
    );
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setError('Please select a presentation file (.pptx, .ppt, or .pdf)');
      return;
    }

    setError(null);
    setUploading(true);

    try {
      const uploadForm = new FormData();
      uploadForm.append('file', selectedFile);
      uploadForm.append('folder', 'ppts');

      const uploadRes = await fetch('/api/upload', {
        method: 'POST',
        body: uploadForm,
      });

      if (!uploadRes.ok) {
        const errData = await uploadRes.json();
        throw new Error(errData.message || 'File upload failed');
      }

      const uploadData = await uploadRes.json();

      const res = await fetch('/api/admin/ppts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          description,
          category,
          batchId: batchId || null,
          fileUrl: uploadData.url,
          fileKey: uploadData.fileKey,
          fileSize: uploadData.fileSize,
          isPublished: true,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || 'Failed to save presentation record');
      }

      const { ppt } = await res.json();
      setPpts([ppt, ...ppts]);
      setIsOpen(false);
      setTitle('');
      setDescription('');
      setSelectedFile(null);
    } catch (err: any) {
      setError(err.message || 'An error occurred during upload');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6 animate-in">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-navy">PPT Management</h1>
          <p className="text-muted-foreground text-sm sm:text-base mt-1">
            Upload and manage PowerPoint presentations for students
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative">
            <Search className="h-4 w-4 absolute left-3.5 top-3.5 text-muted-foreground" />
            <Input
              placeholder="Search presentations..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 w-full sm:w-[260px]"
            />
          </div>

          <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4" />
                Upload PPT
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[480px]">
              <DialogHeader>
                <DialogTitle>Upload Presentation</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4 pt-2">
                {error && (
                  <div className="p-3 text-xs bg-destructive-light text-destructive rounded-xl border border-destructive/20 font-medium">
                    {error}
                  </div>
                )}
                <div className="space-y-1.5">
                  <Label htmlFor="ppt-title">Presentation Title *</Label>
                  <Input
                    id="ppt-title"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Chapter 8 - Cell Biology Slide Deck"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ppt-desc">Description</Label>
                  <Input
                    id="ppt-desc"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Overview of cell structure and organelles"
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
                  <Label htmlFor="ppt-file">Presentation File (.pptx, .ppt, .pdf) *</Label>
                  <Input
                    id="ppt-file"
                    type="file"
                    accept=".ppt,.pptx,.pdf,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/pdf"
                    required
                    onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                    className="pt-2.5"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" variant="outline" onClick={() => setIsOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={uploading}>
                    {uploading ? 'Uploading...' : 'Save & Publish'}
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
              <th className="text-left p-4 font-semibold">Uploaded</th>
              <th className="text-left p-4 font-semibold">Status</th>
              <th className="text-right p-4 font-semibold">File</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {filteredPpts.map((p) => (
              <tr key={p.id} className="hover:bg-primary-light/30 transition-colors">
                <td className="p-4 font-semibold text-navy">{p.title}</td>
                <td className="p-4">
                  <span className="text-xs font-bold px-2.5 py-1 rounded-full border bg-primary-light text-primary border-primary/15">
                    {p.category.replace('_', ' ')}
                  </span>
                </td>
                <td className="p-4 text-muted-foreground">
                  {p.batch?.name || p.chapter?.name || 'All students'}
                </td>
                <td className="p-4 text-muted-foreground tabular-nums">
                  {new Date(p.uploadDate).toLocaleDateString()}
                </td>
                <td className="p-4">
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                      p.isPublished
                        ? 'bg-success-light text-success border-success/20'
                        : 'bg-muted text-muted-foreground border-border'
                    }`}
                  >
                    {p.isPublished ? 'Published' : 'Draft'}
                  </span>
                </td>
                <td className="p-4 text-right">
                  <a
                    href={p.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center text-xs font-bold text-primary hover:underline gap-1"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Open
                  </a>
                </td>
              </tr>
            ))}
            {filteredPpts.length === 0 && (
              <tr>
                <td colSpan={6} className="text-center py-10 text-muted-foreground">
                  No presentations found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
