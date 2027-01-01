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
  BarChart3,
  Download,
  Plus,
  Pencil,
  Trash2,
  Award,
  Search,
  CheckCircle2,
  ClipboardCheck,
  RefreshCw,
} from 'lucide-react';
import { formatDate } from '@/lib/utils';

interface AnswerItem {
  id: string;
  questionId: string;
  selectedAnswer: string | null;
  textAnswer: string | null;
  isCorrect: boolean;
  isTimedOut: boolean;
  marksObtained: number;
  question: {
    id: string;
    questionType: string;
    question: string;
    marks: number;
    correctAnswer: string;
  } | null;
}

interface AttemptItem {
  id: string;
  userId: string;
  testId: string;
  score: number;
  totalMarks: number;
  percentage: number;
  rank: number | null;
  percentile: number | null;
  remarks: string | null;
  submittedAt: string | null;
  user: {
    id: string;
    name: string | null;
    email: string | null;
    academicCategory: string | null;
  } | null;
  test: {
    id: string;
    title: string;
    testMode: string;
    totalMarks: number;
    category: string;
    batch: { id: string; name: string } | null;
  } | null;
  answers: AnswerItem[];
}

interface TestOption {
  id: string;
  title: string;
  testMode: string;
  totalMarks: number;
  category: string;
  batchId: string | null;
}

interface StudentOption {
  id: string;
  name: string | null;
  email: string | null;
  academicCategory: string | null;
  preferredBatchId: string | null;
}

interface BatchOption {
  id: string;
  name: string;
  category: string;
}

const CATEGORIES = [
  'CLASS_9',
  'CLASS_10',
  'CLASS_11',
  'CLASS_12',
  'NEET_FOUNDATION',
  'NEET_DROPPER',
  'NEET_TARGET',
  'JENPAS_UG',
  'BSC_ZOOLOGY',
];

export function ResultsClient({
  initialAttempts,
  tests: initialTests,
  students,
  batches,
}: {
  initialAttempts: AttemptItem[];
  tests: TestOption[];
  students: StudentOption[];
  batches: BatchOption[];
}) {
  const [attempts, setAttempts] = useState<AttemptItem[]>(initialAttempts);
  const [tests, setTests] = useState<TestOption[]>(initialTests);
  const [search, setSearch] = useState('');
  const [modeFilter, setModeFilter] = useState<'ALL' | 'ONLINE' | 'OFFLINE'>('ALL');
  const [testFilter, setTestFilter] = useState<string>('ALL');
  const [loading, setLoading] = useState(false);

  // Add Offline Exam Result Modal state
  const [offlineOpen, setOfflineOpen] = useState(false);
  const [examChoice, setExamChoice] = useState<'NEW' | 'EXISTING'>('NEW');
  const [existingTestId, setExistingTestId] = useState('');
  const [newExamTitle, setNewExamTitle] = useState('');
  const [examCategory, setExamCategory] = useState('CLASS_11');
  const [examBatchId, setExamBatchId] = useState('');
  const [examTotalMarks, setExamTotalMarks] = useState('100');
  const [entryMode, setEntryMode] = useState<'SINGLE' | 'BATCH'>('SINGLE');
  const [singleStudentId, setSingleStudentId] = useState('');
  const [singleScore, setSingleScore] = useState('');
  const [singleRemarks, setSingleRemarks] = useState('');
  const [batchScores, setBatchScores] = useState<Record<string, { score: string; remarks: string }>>({});

  // Edit / Grade Attempt Modal state
  const [editAttempt, setEditAttempt] = useState<AttemptItem | null>(null);
  const [editScore, setEditScore] = useState('');
  const [editRank, setEditRank] = useState('');
  const [editRemarks, setEditRemarks] = useState('');
  const [answerGrades, setAnswerGrades] = useState<Record<string, number>>({});

  const refreshAttempts = async () => {
    const res = await fetch('/api/admin/results');
    if (res.ok) {
      setAttempts(await res.json());
    }
  };

  const filteredAttempts = useMemo(() => {
    return attempts.filter((a) => {
      if (modeFilter !== 'ALL' && (a.test?.testMode || 'ONLINE') !== modeFilter) return false;
      if (testFilter !== 'ALL' && a.testId !== testFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const name = (a.user?.name || '').toLowerCase();
        const email = (a.user?.email || '').toLowerCase();
        const title = (a.test?.title || '').toLowerCase();
        if (!name.includes(q) && !email.includes(q) && !title.includes(q)) return false;
      }
      return true;
    });
  }, [attempts, modeFilter, testFilter, search]);

  const batchStudents = useMemo(() => {
    if (!examBatchId) return students;
    return students.filter((s) => s.preferredBatchId === examBatchId);
  }, [students, examBatchId]);

  const handleOpenEdit = (attempt: AttemptItem) => {
    setEditAttempt(attempt);
    setEditScore(String(attempt.score));
    setEditRank(attempt.rank != null ? String(attempt.rank) : '');
    setEditRemarks(attempt.remarks || '');
    const grades: Record<string, number> = {};
    for (const ans of attempt.answers) {
      grades[ans.id] = ans.marksObtained;
    }
    setAnswerGrades(grades);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editAttempt) return;
    setLoading(true);
    try {
      const hasBroad = editAttempt.answers.some((a) => a.question?.questionType === 'BROAD');
      const res = await fetch('/api/admin/results', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          attemptId: editAttempt.id,
          ...(hasBroad ? { answerGrades } : { score: Number(editScore) }),
          rank: editRank ? Number(editRank) : null,
          remarks: editRemarks,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        alert(err.message || 'Failed to update result');
        return;
      }
      setEditAttempt(null);
      await refreshAttempts();
    } finally {
      setLoading(false);
    }
  };

  const handleSaveOfflineResult = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const entries =
        entryMode === 'SINGLE'
          ? singleStudentId && singleScore !== ''
            ? [{ userId: singleStudentId, score: Number(singleScore), remarks: singleRemarks }]
            : []
          : batchStudents
              .filter((s) => batchScores[s.id]?.score !== undefined && batchScores[s.id]?.score !== '')
              .map((s) => ({
                userId: s.id,
                score: Number(batchScores[s.id].score),
                remarks: batchScores[s.id].remarks || '',
              }));

      if (entries.length === 0) {
        alert('Please enter at least one student score.');
        setLoading(false);
        return;
      }

      const res = await fetch('/api/admin/results', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          testId: examChoice === 'EXISTING' ? existingTestId : undefined,
          newExamTitle: examChoice === 'NEW' ? newExamTitle : undefined,
          category: examCategory,
          batchId: examBatchId || null,
          totalMarks: Number(examTotalMarks) || 100,
          entries,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        alert(data.message || 'Failed to save offline results');
        return;
      }

      if (data.test && !tests.some((t) => t.id === data.test.id)) {
        setTests((prev) => [{ ...data.test, batchId: examBatchId || null }, ...prev]);
      }

      setOfflineOpen(false);
      setNewExamTitle('');
      setSingleStudentId('');
      setSingleScore('');
      setSingleRemarks('');
      setBatchScores({});
      await refreshAttempts();
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAttempt = async (id: string) => {
    if (!confirm('Delete this exam result record?')) return;
    const res = await fetch(`/api/admin/results?id=${id}`, { method: 'DELETE' });
    if (res.ok) {
      await refreshAttempts();
    } else {
      alert('Failed to delete result');
    }
  };

  const handleRecalculateRanks = async () => {
    if (testFilter === 'ALL') {
      alert('Please select a specific Exam from the dropdown first to recalculate its ranks.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/admin/results', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'RECALCULATE_RANKS', testId: testFilter }),
      });
      if (res.ok) {
        await refreshAttempts();
      }
    } finally {
      setLoading(false);
    }
  };

  const handleExportCsv = () => {
    const header = ['Student Name', 'Email', 'Exam', 'Mode', 'Score', 'Total Marks', 'Percentage', 'Rank', 'Remarks', 'Date'];
    const rows = filteredAttempts.map((a) => [
      `"${(a.user?.name || 'Student').replace(/"/g, '""')}"`,
      `"${(a.user?.email || '').replace(/"/g, '""')}"`,
      `"${(a.test?.title || '').replace(/"/g, '""')}"`,
      a.test?.testMode || 'ONLINE',
      a.score,
      a.totalMarks,
      `${Math.round(a.percentage)}%`,
      a.rank ?? '',
      `"${(a.remarks || '').replace(/"/g, '""')}"`,
      a.submittedAt ? formatDate(a.submittedAt) : '',
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'biohub-results.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const avgPct =
    filteredAttempts.length > 0
      ? Math.round(
          filteredAttempts.reduce((sum, a) => sum + Number(a.percentage || 0), 0) /
            filteredAttempts.length
        )
      : 0;

  return (
    <div className="space-y-8 animate-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-navy">
            Result Management
          </h1>
          <p className="text-muted-foreground text-sm sm:text-base mt-1">
            Grade online mock tests (including Broad questions) and manage offline exam results
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={handleExportCsv}>
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
          <Button onClick={() => setOfflineOpen(true)}>
            <Plus className="h-4 w-4" />
            Add Offline Exam Result
          </Button>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <StatCard title="Total Records" value={filteredAttempts.length} icon={<BarChart3 className="h-5 w-5" />} />
        <StatCard
          title="Average Score"
          value={filteredAttempts.length > 0 ? `${avgPct}%` : '—'}
          icon={<Award className="h-5 w-5" />}
        />
        <StatCard
          title="Passed (≥ 60%)"
          value={filteredAttempts.filter((a) => Number(a.percentage || 0) >= 60).length}
          icon={<CheckCircle2 className="h-5 w-5" />}
        />
        <StatCard
          title="Offline Exam Entries"
          value={attempts.filter((a) => a.test?.testMode === 'OFFLINE').length}
          icon={<ClipboardCheck className="h-5 w-5" />}
        />
      </div>

      {/* Filters */}
      <Card className="p-4 flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative w-full sm:flex-1 sm:min-w-[200px]">
            <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              placeholder="Search student or exam title..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <select
            value={modeFilter}
            onChange={(e) => setModeFilter(e.target.value as any)}
            className="h-10 rounded-xl border border-input bg-white px-3 text-sm"
          >
            <option value="ALL">All Modes</option>
            <option value="ONLINE">Online Mock Tests</option>
            <option value="OFFLINE">Offline Exams</option>
          </select>
          <select
            value={testFilter}
            onChange={(e) => setTestFilter(e.target.value)}
            className="h-10 rounded-xl border border-input bg-white px-3 text-sm w-full sm:w-auto sm:max-w-[240px]"
          >
            <option value="ALL">All Tests & Exams</option>
            {tests.map((t) => (
              <option key={t.id} value={t.id}>
                [{t.testMode}] {t.title}
              </option>
            ))}
          </select>
        </div>
        {testFilter !== 'ALL' && (
          <Button variant="outline" size="sm" onClick={handleRecalculateRanks} disabled={loading}>
            <RefreshCw className="h-3.5 w-3.5" />
            Recalculate Ranks
          </Button>
        )}
      </Card>

      {/* Results Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-primary-light/40 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                <th className="py-3.5 px-5">Student</th>
                <th className="py-3.5 px-5">Test / Exam</th>
                <th className="py-3.5 px-5">Score</th>
                <th className="py-3.5 px-5">Percentage</th>
                <th className="py-3.5 px-5">Rank</th>
                <th className="py-3.5 px-5">Remarks</th>
                <th className="py-3.5 px-5">Date</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70 text-sm">
              {filteredAttempts.map((attempt) => {
                const pct = Math.round(Number(attempt.percentage || 0));
                const hasBroad = attempt.answers.some((a) => a.question?.questionType === 'BROAD');
                return (
                  <tr key={attempt.id} className="hover:bg-primary-light/20 transition-colors">
                    <td className="py-3.5 px-5">
                      <div className="font-semibold text-navy">{attempt.user?.name || 'Unknown'}</div>
                      <div className="text-xs text-muted-foreground">{attempt.user?.email}</div>
                    </td>
                    <td className="py-3.5 px-5">
                      <div className="font-medium text-navy">{attempt.test?.title || 'Exam'}</div>
                      <div className="flex items-center gap-1.5 mt-1">
                        <Badge variant={attempt.test?.testMode === 'OFFLINE' ? 'outline' : 'secondary'}>
                          {attempt.test?.testMode || 'ONLINE'}
                        </Badge>
                        {hasBroad && <Badge variant="default">Has Broad Qs</Badge>}
                      </div>
                    </td>
                    <td className="py-3.5 px-5 font-bold text-navy tabular-nums">
                      {attempt.score} / {attempt.totalMarks}
                    </td>
                    <td className="py-3.5 px-5">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-bold tabular-nums ${
                          pct >= 60 ? 'bg-lime/40 text-navy' : 'bg-destructive/10 text-destructive'
                        }`}
                      >
                        {pct}%
                      </span>
                    </td>
                    <td className="py-3.5 px-5 font-bold text-navy tabular-nums">
                      {attempt.rank ? `#${attempt.rank}` : '—'}
                    </td>
                    <td className="py-3.5 px-5 text-xs text-muted-foreground max-w-[180px] truncate">
                      {attempt.remarks || '—'}
                    </td>
                    <td className="py-3.5 px-5 text-muted-foreground text-xs whitespace-nowrap">
                      {attempt.submittedAt ? formatDate(attempt.submittedAt) : 'In Progress'}
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleOpenEdit(attempt)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          {hasBroad ? 'Grade / Edit' : 'Edit'}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                          onClick={() => handleDeleteAttempt(attempt.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredAttempts.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-muted-foreground">
                    No exam results match your current filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Add Offline Exam Result Modal */}
      <Dialog open={offlineOpen} onOpenChange={setOfflineOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Record Offline Exam / Manual Result</DialogTitle>
            <DialogDescription>
              Create an offline exam entry or select an existing exam and enter student marks. Ranks calculate automatically.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveOfflineResult} className="space-y-4">
            <div className="flex gap-2">
              <Button
                type="button"
                variant={examChoice === 'NEW' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setExamChoice('NEW')}
              >
                New Offline Exam
              </Button>
              <Button
                type="button"
                variant={examChoice === 'EXISTING' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setExamChoice('EXISTING')}
              >
                Use Existing Exam
              </Button>
            </div>

            {examChoice === 'NEW' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-muted/40 p-4 rounded-xl border">
                <div className="sm:col-span-2">
                  <Label>Offline Exam Title</Label>
                  <Input
                    required
                    placeholder="e.g., Sunday Offline NEET Mock Test - 04"
                    value={newExamTitle}
                    onChange={(e) => setNewExamTitle(e.target.value)}
                  />
                </div>
                <div>
                  <Label>Academic Category</Label>
                  <select
                    value={examCategory}
                    onChange={(e) => setExamCategory(e.target.value)}
                    className="w-full h-10 rounded-xl border border-input bg-white px-3 text-sm mt-1"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label>Batch (Optional)</Label>
                  <select
                    value={examBatchId}
                    onChange={(e) => setExamBatchId(e.target.value)}
                    className="w-full h-10 rounded-xl border border-input bg-white px-3 text-sm mt-1"
                  >
                    <option value="">All Students</option>
                    {batches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label>Total Marks</Label>
                  <Input
                    type="number"
                    min={1}
                    required
                    value={examTotalMarks}
                    onChange={(e) => setExamTotalMarks(e.target.value)}
                  />
                </div>
              </div>
            ) : (
              <div>
                <Label>Select Exam</Label>
                <select
                  required
                  value={existingTestId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setExistingTestId(id);
                    const found = tests.find((t) => t.id === id);
                    if (found) setExamTotalMarks(String(found.totalMarks));
                  }}
                  className="w-full h-10 rounded-xl border border-input bg-white px-3 text-sm mt-1"
                >
                  <option value="">Choose an exam...</option>
                  {tests.map((t) => (
                    <option key={t.id} value={t.id}>
                      [{t.testMode}] {t.title} (Max: {t.totalMarks})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex gap-2 pt-2">
              <Button
                type="button"
                variant={entryMode === 'SINGLE' ? 'secondary' : 'outline'}
                size="sm"
                onClick={() => setEntryMode('SINGLE')}
              >
                Single Student
              </Button>
              <Button
                type="button"
                variant={entryMode === 'BATCH' ? 'secondary' : 'outline'}
                size="sm"
                onClick={() => setEntryMode('BATCH')}
              >
                Bulk Entry ({batchStudents.length} Students)
              </Button>
            </div>

            {entryMode === 'SINGLE' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <Label>Student</Label>
                  <select
                    required
                    value={singleStudentId}
                    onChange={(e) => setSingleStudentId(e.target.value)}
                    className="w-full h-10 rounded-xl border border-input bg-white px-3 text-sm mt-1"
                  >
                    <option value="">Select student...</option>
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name || s.email} ({s.email})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label>Marks Obtained (out of {examTotalMarks})</Label>
                  <Input
                    type="number"
                    min={0}
                    required
                    value={singleScore}
                    onChange={(e) => setSingleScore(e.target.value)}
                  />
                </div>
                <div>
                  <Label>Teacher Remarks (Optional)</Label>
                  <Input
                    placeholder="e.g. Excellent diagram work"
                    value={singleRemarks}
                    onChange={(e) => setSingleRemarks(e.target.value)}
                  />
                </div>
              </div>
            ) : (
              <div className="max-h-64 overflow-y-auto border rounded-xl divide-y">
                {batchStudents.map((s) => (
                  <div key={s.id} className="p-2.5 flex flex-col sm:flex-row sm:items-center gap-2 text-sm">
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-navy truncate">{s.name || 'Student'}</div>
                      <div className="text-xs text-muted-foreground truncate">{s.email}</div>
                    </div>
                    <Input
                      type="number"
                      min={0}
                      placeholder="Score"
                      className="w-full sm:w-24 h-8"
                      value={batchScores[s.id]?.score || ''}
                      onChange={(e) =>
                        setBatchScores((prev) => ({
                          ...prev,
                          [s.id]: { score: e.target.value, remarks: prev[s.id]?.remarks || '' },
                        }))
                      }
                    />
                    <Input
                      placeholder="Remarks"
                      className="w-full sm:w-36 h-8"
                      value={batchScores[s.id]?.remarks || ''}
                      onChange={(e) =>
                        setBatchScores((prev) => ({
                          ...prev,
                          [s.id]: { score: prev[s.id]?.score || '', remarks: e.target.value },
                        }))
                      }
                    />
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setOfflineOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? 'Saving...' : 'Save Results'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit / Grade Attempt Modal */}
      <Dialog open={!!editAttempt} onOpenChange={(o) => !o && setEditAttempt(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Grade & Update Result — {editAttempt?.user?.name || 'Student'}
            </DialogTitle>
            <DialogDescription>
              {editAttempt?.test?.title} (Max Marks: {editAttempt?.totalMarks})
            </DialogDescription>
          </DialogHeader>

          {editAttempt && (
            <form onSubmit={handleSaveEdit} className="space-y-4">
              {editAttempt.answers.some((a) => a.question?.questionType === 'BROAD') ? (
                <div className="space-y-3">
                  <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Question-by-Question Evaluation (Total auto-sums from marks below)
                  </div>
                  <div className="max-h-72 overflow-y-auto space-y-3 pr-1">
                    {editAttempt.answers.map((ans, idx) => (
                      <div key={ans.id} className="p-3.5 rounded-xl border bg-muted/20 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="text-sm font-semibold text-navy">
                            Q{idx + 1} [{ans.question?.questionType || 'MCQ'}] — {ans.question?.question}
                          </div>
                          <span className="text-xs font-bold text-primary shrink-0">
                            Max: {ans.question?.marks || 1}
                          </span>
                        </div>

                        {ans.question?.questionType === 'BROAD' ? (
                          <div className="bg-white border rounded-lg p-3 text-sm text-foreground whitespace-pre-wrap">
                            {ans.textAnswer || (
                              <span className="text-muted-foreground italic">
                                {ans.isTimedOut ? 'Timed out — no answer submitted' : 'No answer written'}
                              </span>
                            )}
                          </div>
                        ) : (
                          <div className="text-xs text-muted-foreground">
                            Selected: <strong>{ans.selectedAnswer || 'None'}</strong> | Correct:{' '}
                            <strong>{ans.question?.correctAnswer}</strong>{' '}
                            {ans.isTimedOut && '(Timed out)'}
                          </div>
                        )}

                        <div className="flex items-center gap-2">
                          <Label className="text-xs">Marks Awarded:</Label>
                          <Input
                            type="number"
                            className="w-24 h-8"
                            value={answerGrades[ans.id] ?? ans.marksObtained}
                            onChange={(e) =>
                              setAnswerGrades((prev) => ({
                                ...prev,
                                [ans.id]: Number(e.target.value),
                              }))
                            }
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div>
                  <Label>Score (out of {editAttempt.totalMarks})</Label>
                  <Input
                    type="number"
                    min={0}
                    max={editAttempt.totalMarks}
                    value={editScore}
                    onChange={(e) => setEditScore(e.target.value)}
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label>Rank Override (Leave blank to auto-rank)</Label>
                  <Input
                    type="number"
                    min={1}
                    placeholder="Auto"
                    value={editRank}
                    onChange={(e) => setEditRank(e.target.value)}
                  />
                </div>
                <div>
                  <Label>Remarks</Label>
                  <Input
                    placeholder="Teacher feedback..."
                    value={editRemarks}
                    onChange={(e) => setEditRemarks(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setEditAttempt(null)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={loading}>
                  {loading ? 'Updating...' : 'Save Changes'}
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function StatCard({ title, value, icon }: { title: string; value: string | number; icon: React.ReactNode }) {
  return (
    <Card className="p-5 flex items-center justify-between">
      <div>
        <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{title}</div>
        <div className="text-2xl font-heading font-extrabold text-navy mt-1 tabular-nums">{value}</div>
      </div>
      <div className="w-11 h-11 rounded-xl bg-primary-light flex items-center justify-center text-primary">
        {icon}
      </div>
    </Card>
  );
}
