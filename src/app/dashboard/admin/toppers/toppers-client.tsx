'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Award,
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  Plus,
  Trash2,
  Trophy,
  Users,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export interface TopperItem {
  id: string;
  studentName: string;
  classLevel: string;
  academicYear: string;
  rank: number;
  score: string;
  schoolOrNote: string | null;
  photoUrl: string | null;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

interface StudentOption {
  id: string;
  name: string | null;
  academicCategory: string | null;
  image: string | null;
}

const CLASS_OPTIONS = [
  { value: 'CLASS_9', label: 'Class 9' },
  { value: 'CLASS_10', label: 'Class 10' },
  { value: 'CLASS_11', label: 'Class 11' },
  { value: 'CLASS_12', label: 'Class 12' },
] as const;

function formatClassLabel(level: string) {
  return CLASS_OPTIONS.find((c) => c.value === level)?.label || level.replace(/_/g, ' ');
}

export function ToppersClient({
  initialToppers,
  students,
}: {
  initialToppers: TopperItem[];
  students: StudentOption[];
}) {
  const router = useRouter();
  const [toppers, setToppers] = useState<TopperItem[]>(initialToppers);
  const [activeClassFilter, setActiveClassFilter] = useState<string>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Form fields
  const [studentName, setStudentName] = useState('');
  const [classLevel, setClassLevel] = useState<'CLASS_9' | 'CLASS_10' | 'CLASS_11' | 'CLASS_12'>('CLASS_12');
  const [academicYear, setAcademicYear] = useState('2025-26');
  const [rank, setRank] = useState('1');
  const [score, setScore] = useState('');
  const [schoolOrNote, setSchoolOrNote] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [isPublished, setIsPublished] = useState(true);

  const filteredToppers = useMemo(() => {
    const list =
      activeClassFilter === 'ALL'
        ? toppers
        : toppers.filter((t) => t.classLevel === activeClassFilter);
    return [...list].sort((a, b) => {
      if (a.classLevel !== b.classLevel) return a.classLevel.localeCompare(b.classLevel);
      return a.rank - b.rank;
    });
  }, [toppers, activeClassFilter]);

  const publishedCount = toppers.filter((t) => t.isPublished).length;
  const coveredClassesCount = new Set(
    toppers.filter((t) => t.isPublished).map((t) => t.classLevel)
  ).size;

  const openAddModal = () => {
    setEditingId(null);
    setErrorMsg(null);
    setStudentName('');
    setClassLevel(
      activeClassFilter !== 'ALL'
        ? (activeClassFilter as 'CLASS_9' | 'CLASS_10' | 'CLASS_11' | 'CLASS_12')
        : 'CLASS_12'
    );
    setAcademicYear('2025-26');
    setRank('1');
    setScore('');
    setSchoolOrNote('');
    setPhotoUrl('');
    setIsPublished(true);
    setModalOpen(true);
  };

  const openEditModal = (topper: TopperItem) => {
    setEditingId(topper.id);
    setErrorMsg(null);
    setStudentName(topper.studentName);
    setClassLevel(topper.classLevel as 'CLASS_9' | 'CLASS_10' | 'CLASS_11' | 'CLASS_12');
    setAcademicYear(topper.academicYear);
    setRank(String(topper.rank));
    setScore(topper.score);
    setSchoolOrNote(topper.schoolOrNote || '');
    setPhotoUrl(topper.photoUrl || '');
    setIsPublished(topper.isPublished);
    setModalOpen(true);
  };

  const handleQuickFillStudent = (studentId: string) => {
    const selected = students.find((s) => s.id === studentId);
    if (!selected) return;
    if (selected.name) setStudentName(selected.name);
    if (selected.image) setPhotoUrl(selected.image);
    if (
      selected.academicCategory === 'CLASS_9' ||
      selected.academicCategory === 'CLASS_10' ||
      selected.academicCategory === 'CLASS_11' ||
      selected.academicCategory === 'CLASS_12'
    ) {
      setClassLevel(selected.academicCategory);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!studentName.trim()) {
      setErrorMsg('Student name is required.');
      return;
    }
    if (!score.trim()) {
      setErrorMsg('Score or percentage is required (e.g. 98% or 99/100).');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...(editingId ? { id: editingId } : {}),
        studentName: studentName.trim(),
        classLevel,
        academicYear: academicYear.trim() || '2025-26',
        rank: Number(rank) || 1,
        score: score.trim(),
        schoolOrNote: schoolOrNote.trim() || null,
        photoUrl: photoUrl.trim() || null,
        isPublished,
      };

      const res = await fetch('/api/admin/toppers', {
        method: editingId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.message || 'Unable to save topper.');
        return;
      }

      if (editingId) {
        setToppers((prev) => prev.map((t) => (t.id === editingId ? data : t)));
      } else {
        setToppers((prev) => [...prev, data]);
      }

      setModalOpen(false);
      router.refresh();
    } catch {
      setErrorMsg('Network error while saving topper.');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublished = async (topper: TopperItem) => {
    try {
      const res = await fetch('/api/admin/toppers', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: topper.id, isPublished: !topper.isPublished }),
      });
      if (!res.ok) return;
      const updated = await res.json();
      setToppers((prev) => prev.map((t) => (t.id === topper.id ? updated : t)));
      router.refresh();
    } catch {
      // ignore
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Remove this topper from the leaderboard?')) return;
    try {
      const res = await fetch(`/api/admin/toppers?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (!res.ok) return;
      setToppers((prev) => prev.filter((t) => t.id !== id));
      router.refresh();
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-8 animate-in">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-navy text-white p-6 sm:p-8 shadow-elevated">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-lime text-xs font-bold mb-3">
              <Trophy className="w-3.5 h-3.5" />
              Homepage Leaderboard Manager
            </div>
            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-white">
              Annual Class Toppers
            </h1>
            <p className="text-white/75 text-sm sm:text-base mt-1">
              Add, edit, or reorder annual Class 9, 10, 11, and 12 toppers displayed on the landing page.
            </p>
          </div>
          <Button
            type="button"
            variant="accent"
            onClick={openAddModal}
            className="rounded-xl font-bold text-navy shrink-0"
          >
            <Plus className="w-4 h-4" />
            Add Topper
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
        <Card className="p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-2xl bg-primary-light text-primary flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Total Entries
            </p>
            <p className="text-2xl font-heading font-extrabold text-navy tabular-nums">
              {toppers.length}
            </p>
          </div>
        </Card>

        <Card className="p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-2xl bg-success-light text-success flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Live on Website
            </p>
            <p className="text-2xl font-heading font-extrabold text-navy tabular-nums">
              {publishedCount}
            </p>
          </div>
        </Card>

        <Card className="p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-2xl bg-accent-light text-navy flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Classes Covered
            </p>
            <p className="text-2xl font-heading font-extrabold text-navy tabular-nums">
              {coveredClassesCount} / 4
            </p>
          </div>
        </Card>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveClassFilter('ALL')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-all ${
              activeClassFilter === 'ALL'
                ? 'bg-navy text-white border-navy shadow-sm'
                : 'bg-white text-muted-foreground border-border hover:border-primary/40 hover:text-navy'
            }`}
          >
            All Classes ({toppers.length})
          </button>
          {CLASS_OPTIONS.map((cls) => {
            const count = toppers.filter((t) => t.classLevel === cls.value).length;
            return (
              <button
                key={cls.value}
                type="button"
                onClick={() => setActiveClassFilter(cls.value)}
                className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-all ${
                  activeClassFilter === cls.value
                    ? 'bg-primary text-white border-primary shadow-sm'
                    : 'bg-white text-muted-foreground border-border hover:border-primary/40 hover:text-navy'
                }`}
              >
                {cls.label} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Toppers List */}
      <Card>
        <CardHeader className="border-b border-border/60 pb-4 flex flex-row items-center justify-between">
          <CardTitle className="text-lg text-navy">
            {activeClassFilter === 'ALL' ? 'All Annual Toppers' : `${formatClassLabel(activeClassFilter)} Toppers`}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {filteredToppers.length === 0 ? (
            <div className="p-12 text-center">
              <div className="w-14 h-14 rounded-2xl bg-primary-light text-primary flex items-center justify-center mx-auto mb-4">
                <Users className="w-7 h-7" />
              </div>
              <h3 className="font-heading font-bold text-navy text-lg mb-1">No toppers added yet</h3>
              <p className="text-sm text-muted-foreground mb-5">
                Click &quot;Add Topper&quot; to publish Class 9–12 annual rank holders on the homepage.
              </p>
              <Button type="button" onClick={openAddModal} className="rounded-full px-6">
                <Plus className="w-4 h-4" />
                Add First Topper
              </Button>
            </div>
          ) : (
            <div className="divide-y divide-border/70">
              {filteredToppers.map((topper) => (
                <div
                  key={topper.id}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-background/60 transition-colors"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center font-heading font-extrabold text-sm shrink-0 ${
                        topper.rank === 1
                          ? 'bg-lime text-navy'
                          : topper.rank === 2
                          ? 'bg-primary text-white'
                          : topper.rank === 3
                          ? 'bg-cyan-light text-navy'
                          : 'bg-muted text-navy'
                      }`}
                    >
                      #{topper.rank}
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-heading font-bold text-navy text-base truncate">
                          {topper.studentName}
                        </p>
                        <span className="px-2.5 py-0.5 rounded-full bg-primary-light text-primary text-xs font-bold">
                          {formatClassLabel(topper.classLevel)}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-muted text-muted-foreground text-xs font-semibold">
                          {topper.academicYear}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                            topper.isPublished
                              ? 'bg-success-light text-success'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {topper.isPublished ? 'Published' : 'Hidden'}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                        Score: <span className="font-bold text-navy">{topper.score}</span>
                        {topper.schoolOrNote ? ` • ${topper.schoolOrNote}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleTogglePublished(topper)}
                      className="rounded-xl"
                      title={topper.isPublished ? 'Hide from homepage' : 'Publish on homepage'}
                    >
                      {topper.isPublished ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      <span className="hidden md:inline">
                        {topper.isPublished ? 'Hide' : 'Publish'}
                      </span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => openEditModal(topper)}
                      className="rounded-xl"
                    >
                      <Edit3 className="w-4 h-4" />
                      <span>Edit</span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleDelete(topper.id)}
                      className="rounded-xl text-destructive hover:text-destructive hover:bg-destructive-light"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add / Edit Topper Dialog */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingId ? 'Edit Annual Topper' : 'Add Annual Topper'}</DialogTitle>
            <DialogDescription>
              This entry appears under the Annual Class Toppers (Classes 9–12) leaderboard on the homepage.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4">
            {errorMsg && (
              <div className="p-3 rounded-xl bg-destructive-light border border-destructive/25 text-destructive text-xs sm:text-sm font-medium">
                {errorMsg}
              </div>
            )}

            {!editingId && students.length > 0 && (
              <div className="space-y-1.5">
                <Label>Pick Existing Student (Optional)</Label>
                <Select onValueChange={handleQuickFillStudent}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a registered student to auto-fill" />
                  </SelectTrigger>
                  <SelectContent>
                    {students.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.name || 'Unnamed Student'}
                        {s.academicCategory ? ` (${s.academicCategory.replace(/_/g, ' ')})` : ''}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="topper-name">Student Name</Label>
                <Input
                  id="topper-name"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="e.g. Ananya Das"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label>Class</Label>
                <Select
                  value={classLevel}
                  onValueChange={(v) =>
                    setClassLevel(v as 'CLASS_9' | 'CLASS_10' | 'CLASS_11' | 'CLASS_12')
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CLASS_OPTIONS.map((cls) => (
                      <SelectItem key={cls.value} value={cls.value}>
                        {cls.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="topper-rank">Rank</Label>
                <Input
                  id="topper-rank"
                  type="number"
                  min={1}
                  max={100}
                  value={rank}
                  onChange={(e) => setRank(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="topper-score">Score / Marks</Label>
                <Input
                  id="topper-score"
                  value={score}
                  onChange={(e) => setScore(e.target.value)}
                  placeholder="e.g. 98% or 97/100"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="topper-year">Academic Year</Label>
                <Input
                  id="topper-year"
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  placeholder="2025-26"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="topper-note">Achievement / School Note (Optional)</Label>
              <Input
                id="topper-note"
                value={schoolOrNote}
                onChange={(e) => setSchoolOrNote(e.target.value)}
                placeholder="e.g. Highest in Biology • Board Topper"
              />
            </div>

            <label className="flex items-center gap-2.5 text-sm font-medium text-navy cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="w-4 h-4 rounded border-input text-primary"
              />
              <span>Publish immediately on homepage leaderboard</span>
            </label>

            <div className="pt-3 border-t border-border/70 flex justify-end gap-2.5">
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
                disabled={saving}
                className="rounded-full px-5"
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving} className="rounded-full px-6 font-bold">
                {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Add Topper'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
