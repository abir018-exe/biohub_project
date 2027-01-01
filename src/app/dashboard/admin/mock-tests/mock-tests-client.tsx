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
import { Plus, Trash2, Eye, Clock, FileQuestion, Loader2, CheckCircle2, Pencil } from 'lucide-react';

interface QuestionDraft {
  id?: string;
  questionType: 'MCQ' | 'BROAD';
  question: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctAnswer: 'A' | 'B' | 'C' | 'D';
  marks: string;
  timeLimitSeconds: string;
  explanation: string;
}

interface AdminTestItem {
  id: string;
  title: string;
  description: string | null;
  instructions: string | null;
  category: string;
  batchId: string | null;
  totalQuestions: number;
  totalMarks: number;
  duration: number;
  negativeMarking: boolean;
  passMarks: number | null;
  testMode: string;
  isPublished: boolean;
  isDemo?: boolean;
  createdAt: string;
  batch: { id: string; name: string } | null;
  chapter: { id: string; name: string } | null;
  questions: {
    id: string;
    questionType: string;
    question: string;
    optionA: string;
    optionB: string;
    optionC: string;
    optionD: string;
    correctAnswer: string;
    marks: number;
    timeLimitSeconds: number | null;
    explanation: string | null;
    order: number;
  }[];
  _count: { attempts: number };
}

interface BatchOption {
  id: string;
  name: string;
  code: string;
  category: string;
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

const emptyQuestion = (type: 'MCQ' | 'BROAD' = 'MCQ'): QuestionDraft => ({
  questionType: type,
  question: '',
  optionA: '',
  optionB: '',
  optionC: '',
  optionD: '',
  correctAnswer: 'A',
  marks: type === 'BROAD' ? '5' : '4',
  timeLimitSeconds: type === 'BROAD' ? '180' : '60',
  explanation: '',
});

export function MockTestsClient({
  initialTests,
  batches,
  defaultDemo = false,
}: {
  initialTests: AdminTestItem[];
  batches: BatchOption[];
  defaultDemo?: boolean;
}) {
  const router = useRouter();
  const [tests, setTests] = useState<AdminTestItem[]>(initialTests);
  const [createOpen, setCreateOpen] = useState(defaultDemo);
  const [editingTest, setEditingTest] = useState<AdminTestItem | null>(null);
  const [viewTest, setViewTest] = useState<AdminTestItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [instructions, setInstructions] = useState('');
  const [category, setCategory] = useState(batches[0]?.category || 'CLASS_11');
  const [batchId, setBatchId] = useState(defaultDemo ? '' : batches[0]?.id || '');
  const [duration, setDuration] = useState('30');
  const [negativeMarking, setNegativeMarking] = useState(false);
  const [passMarks, setPassMarks] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [isDemo, setIsDemo] = useState(defaultDemo);
  const [questions, setQuestions] = useState<QuestionDraft[]>([emptyQuestion('MCQ')]);

  const handleBatchChange = (newBatchId: string) => {
    setBatchId(newBatchId);
    const matched = batches.find((b) => b.id === newBatchId);
    if (matched) setCategory(matched.category);
  };

  const addQuestion = (type: 'MCQ' | 'BROAD') => {
    setQuestions((prev) => [...prev, emptyQuestion(type)]);
  };

  const removeQuestion = (idx: number) => {
    setQuestions((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev));
  };

  const updateQuestion = (idx: number, patch: Partial<QuestionDraft>) => {
    setQuestions((prev) => prev.map((q, i) => (i === idx ? { ...q, ...patch } : q)));
  };

  const resetForm = () => {
    setEditingTest(null);
    setTitle('');
    setDescription('');
    setInstructions('');
    setCategory(batches[0]?.category || 'CLASS_11');
    setBatchId(batches[0]?.id || '');
    setDuration('30');
    setNegativeMarking(false);
    setPassMarks('');
    setIsPublished(true);
    setIsDemo(false);
    setQuestions([emptyQuestion('MCQ')]);
    setError(null);
  };

  const openEditTest = (t: AdminTestItem) => {
    setEditingTest(t);
    setTitle(t.title);
    setDescription(t.description || '');
    setInstructions(t.instructions || '');
    setCategory(t.category);
    setBatchId(t.batchId || (t.isDemo ? '' : batches[0]?.id || ''));
    setDuration(String(t.duration || 30));
    setNegativeMarking(Boolean(t.negativeMarking));
    setPassMarks(t.passMarks !== null && t.passMarks !== undefined ? String(t.passMarks) : '');
    setIsPublished(Boolean(t.isPublished));
    setIsDemo(Boolean(t.isDemo));
    setQuestions(
      t.questions.length > 0
        ? t.questions.map((q) => ({
            id: q.id,
            questionType: q.questionType === 'BROAD' ? 'BROAD' : 'MCQ',
            question: q.question,
            optionA: q.optionA || '',
            optionB: q.optionB || '',
            optionC: q.optionC || '',
            optionD: q.optionD || '',
            correctAnswer: (['A', 'B', 'C', 'D'].includes(q.correctAnswer)
              ? q.correctAnswer
              : 'A') as 'A' | 'B' | 'C' | 'D',
            marks: String(q.marks || 1),
            timeLimitSeconds:
              q.timeLimitSeconds !== null && q.timeLimitSeconds !== undefined
                ? String(q.timeLimitSeconds)
                : '',
            explanation: q.explanation || '',
          }))
        : [emptyQuestion('MCQ')]
    );
    setError(null);
    setCreateOpen(true);
  };

  const handleCreateTest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);

    const isEdit = Boolean(editingTest);

    try {
      const res = await fetch('/api/admin/mock-tests', {
        method: isEdit ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(isEdit ? { id: editingTest!.id, totalMarks: editingTest!.totalMarks } : {}),
          title,
          description,
          instructions,
          category,
          batchId: batchId || null,
          duration: Number(duration) || 30,
          negativeMarking,
          passMarks: passMarks === '' ? null : Number(passMarks),
          isPublished,
          isDemo,
          questions:
            isEdit && editingTest?.testMode === 'OFFLINE'
              ? []
              : questions.map((q) => ({
                  ...q,
                  marks: Number(q.marks) || 1,
                  timeLimitSeconds: q.timeLimitSeconds === '' ? null : Number(q.timeLimitSeconds),
                })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || (isEdit ? 'Failed to update test' : 'Failed to create test'));
        return;
      }

      if (isEdit) {
        setTests((prev) => prev.map((t) => (t.id === editingTest!.id ? data.test : t)));
      } else {
        setTests((prev) => [data.test, ...prev]);
      }
      setCreateOpen(false);
      resetForm();
      router.refresh();
    } catch {
      setError(isEdit ? 'Network error while updating test' : 'Network error while creating test');
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (test: AdminTestItem) => {
    setBusyId(test.id);
    try {
      const res = await fetch('/api/admin/mock-tests', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: test.id, isPublished: !test.isPublished }),
      });
      const data = await res.json();
      if (res.ok) {
        setTests((prev) => prev.map((t) => (t.id === test.id ? data.test : t)));
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (test: AdminTestItem) => {
    if (!confirm(`Delete test "${test.title}"? This will also delete its questions and attempts.`)) return;
    setBusyId(test.id);
    try {
      const res = await fetch('/api/admin/mock-tests', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: test.id }),
      });
      if (res.ok) {
        setTests((prev) => prev.filter((t) => t.id !== test.id));
        router.refresh();
      } else {
        alert('Failed to delete test');
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-8 animate-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-navy">Mock Test Management</h1>
          <p className="text-muted-foreground text-sm sm:text-base mt-1">
            Create tests with MCQ &amp; Broad questions, fixed total time, and per-question time limits
          </p>
        </div>
        <Button
          onClick={() => {
            resetForm();
            setCreateOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Create Test
        </Button>
      </div>

      <div className="table-shell">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-background/70 text-xs uppercase tracking-wider text-muted-foreground">
              <th className="text-left p-4 font-semibold">Title</th>
              <th className="text-left p-4 font-semibold">Category</th>
              <th className="text-left p-4 font-semibold">Batch</th>
              <th className="text-left p-4 font-semibold">Total Time</th>
              <th className="text-left p-4 font-semibold">Questions</th>
              <th className="text-left p-4 font-semibold">Attempts</th>
              <th className="text-left p-4 font-semibold">Status</th>
              <th className="text-right p-4 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {tests.map((t) => (
              <tr key={t.id} className="hover:bg-primary-light/30 transition-colors">
                <td className="p-4">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-navy">{t.title}</span>
                    {t.isDemo && (
                      <span className="px-2 py-0.5 rounded-full bg-lime text-navy text-[10px] font-extrabold uppercase">
                        Demo
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {t.testMode === 'OFFLINE' ? 'Offline Exam' : 'Online Test'} • {t.totalMarks} marks
                  </div>
                </td>
                <td className="p-4">
                  <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-primary-light text-primary uppercase">
                    {t.category.replace(/_/g, ' ')}
                  </span>
                </td>
                <td className="p-4 text-muted-foreground">
                  {t.batch?.name || t.chapter?.name || (t.isDemo ? 'Demo Library' : 'Unassigned')}
                </td>
                <td className="p-4 text-muted-foreground tabular-nums">{t.duration} min</td>
                <td className="p-4 font-semibold text-navy tabular-nums">{t.totalQuestions}</td>
                <td className="p-4 font-semibold text-navy tabular-nums">{t._count.attempts}</td>
                <td className="p-4">
                  <button
                    type="button"
                    disabled={busyId === t.id}
                    onClick={() => togglePublish(t)}
                    className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                      t.isPublished
                        ? 'bg-success-light text-success border-success/20'
                        : 'bg-muted text-muted-foreground border-border'
                    }`}
                  >
                    {t.isPublished ? 'Published' : 'Draft'}
                  </button>
                </td>
                <td className="p-4 text-right">
                  <div className="inline-flex items-center gap-1">
                    <Button size="sm" variant="outline" onClick={() => setViewTest(t)} className="text-xs">
                      <Eye className="h-3.5 w-3.5" />
                      Questions
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 text-navy hover:text-primary"
                      onClick={() => openEditTest(t)}
                      title="Edit Test"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 text-destructive hover:text-destructive"
                      disabled={busyId === t.id}
                      onClick={() => handleDelete(t)}
                      title="Delete Test"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
            {tests.length === 0 && (
              <tr>
                <td colSpan={8} className="text-center py-12 text-muted-foreground">
                  No mock tests created yet. Click &ldquo;Create Test&rdquo; to add MCQ or Broad questions.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Create / Edit Test Modal */}
      <Dialog
        open={createOpen}
        onOpenChange={(open) => {
          setCreateOpen(open);
          if (!open) setEditingTest(null);
        }}
      >
        <DialogContent className="sm:max-w-[780px] max-h-[92vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingTest ? 'Edit Mock Test' : 'Create Mock Test'}</DialogTitle>
            <DialogDescription>
              Set fixed total test duration and per-question timing for each MCQ or Broad question.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateTest} className="space-y-5 pt-2">
            {error && (
              <div className="p-3 text-xs bg-destructive-light text-destructive rounded-xl border border-destructive/20 font-medium">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="mt-title">Test Title *</Label>
                <Input
                  id="mt-title"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Cell Biology Weekly Assessment"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="mt-batch">{isDemo ? 'Batch (Optional for Demo)' : 'Target Batch *'}</Label>
                <select
                  id="mt-batch"
                  required={!isDemo}
                  className="input"
                  value={batchId}
                  onChange={(e) => handleBatchChange(e.target.value)}
                >
                  <option value="">{isDemo ? '-- Demo Only (Non-Enrolled Users) --' : '-- Select Target Batch --'}</option>
                  {batches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="mt-cat">Academic Category *</Label>
                <select
                  id="mt-cat"
                  className="input"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="mt-dur">Total Test Time (Minutes) *</Label>
                <Input
                  id="mt-dur"
                  type="number"
                  min={1}
                  required
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="mt-pass">Pass Marks (Optional)</Label>
                <Input
                  id="mt-pass"
                  type="number"
                  min={0}
                  value={passMarks}
                  onChange={(e) => setPassMarks(e.target.value)}
                  placeholder="e.g. 20"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="mt-desc">Description</Label>
                <Input
                  id="mt-desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Syllabus chapters covered"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mt-inst">Instructions</Label>
                <Input
                  id="mt-inst"
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="e.g. Each question locks after its timer ends"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-6">
              <label className="flex items-center gap-2 text-sm text-navy cursor-pointer">
                <input
                  type="checkbox"
                  checked={negativeMarking}
                  onChange={(e) => setNegativeMarking(e.target.checked)}
                  className="w-4 h-4 rounded border-input text-primary focus:ring-primary"
                />
                <span>Negative Marking (-1 for wrong MCQ)</span>
              </label>
              <label className="flex items-center gap-2 text-sm text-navy cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                  className="w-4 h-4 rounded border-input text-primary focus:ring-primary"
                />
                <span>Publish Immediately</span>
              </label>
              <label className="flex items-center gap-2 text-sm text-navy cursor-pointer">
                <input
                  type="checkbox"
                  checked={isDemo}
                  onChange={(e) => setIsDemo(e.target.checked)}
                  className="w-4 h-4 rounded border-input text-primary focus:ring-primary"
                />
                <span>Show in Demo Section (Free for non-enrolled users)</span>
              </label>
            </div>

            {/* Questions Builder (hidden only for legacy offline exams without online questions) */}
            {(!editingTest || editingTest.testMode !== 'OFFLINE') && (
            <div className="space-y-3 pt-2 border-t border-border">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-heading font-bold text-navy text-sm">
                    Questions ({questions.length}) • Total Marks:{' '}
                    {questions.reduce((s, q) => s + (Number(q.marks) || 0), 0)}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Set per-question time in seconds — once a question&apos;s timer ends, students cannot answer it.
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button type="button" size="sm" variant="outline" onClick={() => addQuestion('MCQ')}>
                    <Plus className="h-3.5 w-3.5" />
                    Add MCQ
                  </Button>
                  <Button type="button" size="sm" variant="outline" onClick={() => addQuestion('BROAD')}>
                    <Plus className="h-3.5 w-3.5" />
                    Add Broad Question
                  </Button>
                </div>
              </div>

              <div className="space-y-4">
                {questions.map((q, idx) => (
                  <div key={idx} className="p-4 rounded-2xl border border-border bg-background/60 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-extrabold px-2.5 py-1 rounded-lg bg-navy text-lime">
                          Q{idx + 1}
                        </span>
                        <select
                          className="input h-9 text-xs w-auto"
                          value={q.questionType}
                          onChange={(e) =>
                            updateQuestion(idx, {
                              questionType: e.target.value as 'MCQ' | 'BROAD',
                            })
                          }
                        >
                          <option value="MCQ">MCQ (4 Options)</option>
                          <option value="BROAD">Broad / Descriptive Question</option>
                        </select>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="flex items-center gap-1.5">
                          <Label className="text-xs">Marks</Label>
                          <Input
                            type="number"
                            min={1}
                            className="w-16 h-8 text-xs"
                            value={q.marks}
                            onChange={(e) => updateQuestion(idx, { marks: e.target.value })}
                          />
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Label className="text-xs">Time (sec)</Label>
                          <Input
                            type="number"
                            min={5}
                            placeholder="No limit"
                            className="w-24 h-8 text-xs"
                            value={q.timeLimitSeconds}
                            onChange={(e) => updateQuestion(idx, { timeLimitSeconds: e.target.value })}
                          />
                        </div>
                        {questions.length > 1 && (
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 text-destructive"
                            onClick={() => removeQuestion(idx)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </div>

                    <textarea
                      required
                      rows={2}
                      className="input min-h-[68px] py-2"
                      placeholder={
                        q.questionType === 'BROAD'
                          ? 'Write your descriptive / broad question here...'
                          : 'Write your MCQ question here...'
                      }
                      value={q.question}
                      onChange={(e) => updateQuestion(idx, { question: e.target.value })}
                    />

                    {q.questionType === 'MCQ' ? (
                      <>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {(['A', 'B', 'C', 'D'] as const).map((opt) => (
                            <Input
                              key={opt}
                              required
                              placeholder={`Option ${opt}`}
                              value={(q as any)[`option${opt}`]}
                              onChange={(e) => updateQuestion(idx, { [`option${opt}`]: e.target.value })}
                            />
                          ))}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div className="space-y-1">
                            <Label className="text-xs">Correct Option *</Label>
                            <select
                              className="input h-9 text-xs"
                              value={q.correctAnswer}
                              onChange={(e) =>
                                updateQuestion(idx, {
                                  correctAnswer: e.target.value as 'A' | 'B' | 'C' | 'D',
                                })
                              }
                            >
                              <option value="A">Option A</option>
                              <option value="B">Option B</option>
                              <option value="C">Option C</option>
                              <option value="D">Option D</option>
                            </select>
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs">Explanation (Optional)</Label>
                            <Input
                              className="h-9 text-xs"
                              placeholder="Answer explanation"
                              value={q.explanation}
                              onChange={(e) => updateQuestion(idx, { explanation: e.target.value })}
                            />
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="space-y-1">
                        <Label className="text-xs">Reference Answer / Marking Key (Optional, Admin only)</Label>
                        <Input
                          className="h-9 text-xs"
                          placeholder="Key points expected in student's written answer"
                          value={q.explanation}
                          onChange={(e) => updateQuestion(idx, { explanation: e.target.value })}
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-border">
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)} disabled={saving}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving Test...
                  </>
                ) : editingTest ? (
                  'Save Changes'
                ) : (
                  'Publish Mock Test'
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* View Test Questions Modal */}
      <Dialog open={!!viewTest} onOpenChange={(open) => !open && setViewTest(null)}>
        <DialogContent className="sm:max-w-[680px] max-h-[90vh] overflow-y-auto">
          {viewTest && (
            <>
              <DialogHeader>
                <DialogTitle>{viewTest.title}</DialogTitle>
                <DialogDescription>
                  Total Time: {viewTest.duration} min • {viewTest.totalQuestions} Questions •{' '}
                  {viewTest.totalMarks} Marks
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3 pt-2">
                {viewTest.questions.map((q, idx) => (
                  <div key={q.id} className="p-4 rounded-xl border border-border bg-background/60 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-navy">
                        Q{idx + 1} ({q.questionType === 'BROAD' ? 'Broad Question' : 'MCQ'})
                      </span>
                      <div className="flex items-center gap-3 text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <FileQuestion className="h-3.5 w-3.5 text-primary" /> {q.marks} marks
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-primary" />{' '}
                          {q.timeLimitSeconds ? `${q.timeLimitSeconds}s limit` : 'No per-question limit'}
                        </span>
                      </div>
                    </div>
                    <div className="text-sm font-medium text-navy">{q.question}</div>
                    {q.questionType !== 'BROAD' && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs pt-1">
                        {(['A', 'B', 'C', 'D'] as const).map((opt) => (
                          <div
                            key={opt}
                            className={`px-2.5 py-1.5 rounded-lg border ${
                              q.correctAnswer === opt
                                ? 'bg-success-light border-success/30 text-success font-bold'
                                : 'bg-white border-border text-muted-foreground'
                            }`}
                          >
                            {opt}. {(q as any)[`option${opt}`]}
                            {q.correctAnswer === opt && (
                              <CheckCircle2 className="inline h-3 w-3 ml-1" />
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
                {viewTest.questions.length === 0 && (
                  <div className="text-center py-8 text-sm text-muted-foreground">
                    No questions recorded (Offline exam).
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
