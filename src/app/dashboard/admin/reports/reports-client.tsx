'use client';

import { useState, useMemo } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  FileText,
  Plus,
  Search,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  Users,
  Award,
  CheckCircle2,
} from 'lucide-react';
import { formatDate } from '@/lib/utils';

interface ReportItem {
  id: string;
  userId: string;
  batchId: string | null;
  title: string;
  period: string | null;
  attendanceRate: number;
  averageScore: number;
  testsAttempted: number;
  totalPresent: number;
  totalClasses: number;
  totalFeePaid: number;
  pendingFee: number;
  grade: string | null;
  teacherRemarks: string | null;
  isPublished: boolean;
  createdAt: string;
  user: {
    id: string;
    name: string | null;
    email: string | null;
    academicCategory: string | null;
  } | null;
  batch: { id: string; name: string } | null;
  generatedBy: { id: string; name: string | null } | null;
}

export function ReportsClient({
  initialReports,
  students,
  batches,
}: {
  initialReports: ReportItem[];
  students: Array<{ id: string; name: string | null; email: string | null; preferredBatchId: string | null }>;
  batches: Array<{ id: string; name: string }>;
}) {
  const [reports, setReports] = useState<ReportItem[]>(initialReports);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);

  // Generate Modal
  const [genOpen, setGenOpen] = useState(false);
  const [scope, setScope] = useState<'STUDENT' | 'BATCH' | 'ALL'>('STUDENT');
  const [selectedUserId, setSelectedUserId] = useState('');
  const [selectedBatchId, setSelectedBatchId] = useState('');
  const [title, setTitle] = useState('');
  const [period, setPeriod] = useState('');
  const [grade, setGrade] = useState('');
  const [teacherRemarks, setTeacherRemarks] = useState('');
  const [isPublished, setIsPublished] = useState(true);

  // Edit Modal
  const [editReport, setEditReport] = useState<ReportItem | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editPeriod, setEditPeriod] = useState('');
  const [editGrade, setEditGrade] = useState('');
  const [editRemarks, setEditRemarks] = useState('');

  const refreshReports = async () => {
    const res = await fetch('/api/admin/reports');
    if (res.ok) setReports(await res.json());
  };

  const filteredReports = useMemo(() => {
    if (!search.trim()) return reports;
    const q = search.toLowerCase();
    return reports.filter((r) => {
      const name = (r.user?.name || '').toLowerCase();
      const email = (r.user?.email || '').toLowerCase();
      const t = r.title.toLowerCase();
      return name.includes(q) || email.includes(q) || t.includes(q);
    });
  }, [reports, search]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/admin/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scope,
          userId: scope === 'STUDENT' ? selectedUserId : undefined,
          batchId: scope === 'BATCH' ? selectedBatchId : undefined,
          title,
          period,
          grade,
          teacherRemarks,
          isPublished,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.message || 'Failed to generate report');
        return;
      }
      setGenOpen(false);
      setTitle('');
      setPeriod('');
      setGrade('');
      setTeacherRemarks('');
      await refreshReports();
    } finally {
      setLoading(false);
    }
  };

  const handleTogglePublish = async (r: ReportItem) => {
    const res = await fetch('/api/admin/reports', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: r.id, isPublished: !r.isPublished }),
    });
    if (res.ok) await refreshReports();
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editReport) return;
    setLoading(true);
    try {
      const res = await fetch('/api/admin/reports', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editReport.id,
          title: editTitle,
          period: editPeriod,
          grade: editGrade,
          teacherRemarks: editRemarks,
        }),
      });
      if (res.ok) {
        setEditReport(null);
        await refreshReports();
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this student report?')) return;
    const res = await fetch(`/api/admin/reports?id=${id}`, { method: 'DELETE' });
    if (res.ok) await refreshReports();
  };

  const uniqueStudentsCount = new Set(reports.map((r) => r.userId)).size;
  const avgScoreOverall =
    reports.length > 0
      ? Math.round(reports.reduce((sum, r) => sum + r.averageScore, 0) / reports.length)
      : 0;

  return (
    <div className="space-y-8 animate-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-navy">
            Student Report Generation
          </h1>
          <p className="text-muted-foreground text-sm sm:text-base mt-1">
            Generate performance report cards using attendance, test scores, and remarks — automatically delivered to students&apos; Results panels
          </p>
        </div>
        <Button onClick={() => setGenOpen(true)}>
          <Plus className="h-4 w-4" />
          Generate Student Reports
        </Button>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <StatCard title="Generated Reports" value={reports.length} icon={<FileText className="h-5 w-5" />} />
        <StatCard
          title="Published to Students"
          value={reports.filter((r) => r.isPublished).length}
          icon={<CheckCircle2 className="h-5 w-5" />}
        />
        <StatCard title="Students Covered" value={uniqueStudentsCount} icon={<Users className="h-5 w-5" />} />
        <StatCard title="Overall Avg Score" value={`${avgScoreOverall}%`} icon={<Award className="h-5 w-5" />} />
      </div>

      {/* Search */}
      <Card className="p-4">
        <div className="relative max-w-md">
          <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            placeholder="Search by student name, email, or report title..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
      </Card>

      {/* Reports Table */}
      <div className="table-shell">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-background/70 text-xs uppercase tracking-wider text-muted-foreground">
              <th className="text-left p-4 font-semibold">Student</th>
              <th className="text-left p-4 font-semibold">Report Title & Period</th>
              <th className="text-left p-4 font-semibold">Attendance</th>
              <th className="text-left p-4 font-semibold">Test Avg</th>
              <th className="text-left p-4 font-semibold">Grade</th>
              <th className="text-left p-4 font-semibold">Status</th>
              <th className="text-left p-4 font-semibold">Generated</th>
              <th className="text-right p-4 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {filteredReports.map((r) => (
              <tr key={r.id} className="hover:bg-primary-light/25 transition-colors">
                <td className="p-4">
                  <div className="font-semibold text-navy">{r.user?.name || 'Student'}</div>
                  <div className="text-xs text-muted-foreground">{r.user?.email}</div>
                </td>
                <td className="p-4">
                  <div className="font-medium text-navy">{r.title}</div>
                  <div className="text-xs text-muted-foreground">
                    {r.period || 'General Term'} • {r.batch?.name || 'All Batches'}
                  </div>
                </td>
                <td className="p-4 tabular-nums">
                  <div className="font-bold text-navy">{Math.round(r.attendanceRate)}%</div>
                  <div className="text-xs text-muted-foreground">
                    {r.totalPresent} / {r.totalClasses} classes
                  </div>
                </td>
                <td className="p-4 tabular-nums">
                  <div className="font-bold text-navy">{Math.round(r.averageScore)}%</div>
                  <div className="text-xs text-muted-foreground">{r.testsAttempted} tests</div>
                </td>
                <td className="p-4">
                  <Badge variant="secondary">{r.grade || 'N/A'}</Badge>
                </td>
                <td className="p-4">
                  <button
                    type="button"
                    onClick={() => handleTogglePublish(r)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border ${
                      r.isPublished
                        ? 'bg-success-light text-success border-success/20'
                        : 'bg-muted text-muted-foreground border-border'
                    }`}
                  >
                    {r.isPublished ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                    {r.isPublished ? 'Visible to Student' : 'Hidden Draft'}
                  </button>
                </td>
                <td className="p-4 text-xs text-muted-foreground whitespace-nowrap">
                  {formatDate(r.createdAt)}
                </td>
                <td className="p-4 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setEditReport(r);
                        setEditTitle(r.title);
                        setEditPeriod(r.period || '');
                        setEditGrade(r.grade || '');
                        setEditRemarks(r.teacherRemarks || '');
                      }}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:text-destructive"
                      onClick={() => handleDelete(r.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
            {filteredReports.length === 0 && (
              <tr>
                <td colSpan={8} className="text-center py-10 text-muted-foreground">
                  No reports generated yet. Click &quot;Generate Student Reports&quot; above.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Generate Report Modal */}
      <Dialog open={genOpen} onOpenChange={setGenOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Generate Student Progress Report</DialogTitle>
            <DialogDescription>
              Metrics (Attendance, Test Avg, Tests Taken, Fees) are automatically calculated from each student&apos;s live records.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleGenerate} className="space-y-4">
            <div>
              <Label>Generate For</Label>
              <select
                value={scope}
                onChange={(e) => setScope(e.target.value as any)}
                className="w-full h-10 rounded-xl border border-input bg-white px-3 text-sm mt-1"
              >
                <option value="STUDENT">Single Student</option>
                <option value="BATCH">All Students in a Batch</option>
                <option value="ALL">All Registered Students ({students.length})</option>
              </select>
            </div>

            {scope === 'STUDENT' && (
              <div>
                <Label>Select Student</Label>
                <select
                  required
                  value={selectedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                  className="w-full h-10 rounded-xl border border-input bg-white px-3 text-sm mt-1"
                >
                  <option value="">Choose student...</option>
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name || s.email} ({s.email})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {scope === 'BATCH' && (
              <div>
                <Label>Select Batch</Label>
                <select
                  required
                  value={selectedBatchId}
                  onChange={(e) => setSelectedBatchId(e.target.value)}
                  className="w-full h-10 rounded-xl border border-input bg-white px-3 text-sm mt-1"
                >
                  <option value="">Choose batch...</option>
                  {batches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label>Report Title</Label>
                <Input
                  required
                  placeholder="e.g., Monthly Progress Report"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
              <div>
                <Label>Period / Term</Label>
                <Input
                  placeholder="e.g., Term 1 / Dec 2026"
                  value={period}
                  onChange={(e) => setPeriod(e.target.value)}
                />
              </div>
            </div>

            <div>
              <Label>Grade Override (Leave blank to auto-calculate)</Label>
              <Input
                placeholder="Auto (A+, A, B+, ...)"
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
              />
            </div>

            <div>
              <Label>Teacher Remarks</Label>
              <textarea
                rows={3}
                placeholder="Overall feedback, strengths, and areas to focus..."
                value={teacherRemarks}
                onChange={(e) => setTeacherRemarks(e.target.value)}
                className="w-full rounded-xl border border-input bg-white p-3 text-sm mt-1 focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            <label className="flex items-center gap-2 text-sm font-medium text-navy cursor-pointer">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="rounded border-input"
              />
              Publish immediately to student&apos;s Results panel & send alert
            </label>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setGenOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? 'Generating...' : 'Generate Report'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Report Modal */}
      <Dialog open={!!editReport} onOpenChange={(o) => !o && setEditReport(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Student Report — {editReport?.user?.name || 'Student'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label>Title</Label>
                <Input required value={editTitle} onChange={(e) => setEditTitle(e.target.value)} />
              </div>
              <div>
                <Label>Period</Label>
                <Input value={editPeriod} onChange={(e) => setEditPeriod(e.target.value)} />
              </div>
            </div>
            <div>
              <Label>Grade</Label>
              <Input value={editGrade} onChange={(e) => setEditGrade(e.target.value)} />
            </div>
            <div>
              <Label>Teacher Remarks</Label>
              <textarea
                rows={3}
                value={editRemarks}
                onChange={(e) => setEditRemarks(e.target.value)}
                className="w-full rounded-xl border border-input bg-white p-3 text-sm mt-1 focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setEditReport(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function StatCard({ title, value, icon }: { title: string; value: string | number; icon: React.ReactNode }) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{title}</h3>
          <div className="text-2xl font-heading font-extrabold text-navy mt-1 tabular-nums">{value}</div>
        </div>
        <div className="w-11 h-11 rounded-xl bg-primary-light flex items-center justify-center text-primary shrink-0">
          {icon}
        </div>
      </div>
    </Card>
  );
}
