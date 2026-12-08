'use client';

import { useState, useMemo, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  CheckCircle2,
  XCircle,
  Clock,
  ShieldCheck,
  Search,
  Trash2,
  Calendar,
  Save,
  Users,
} from 'lucide-react';

type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';

interface AttendanceRecord {
  id: string;
  userId: string;
  batchId: string | null;
  date: string;
  status: AttendanceStatus | string;
  note: string | null;
  user: { id: string; name: string | null; email: string | null } | null;
  batch: { id: string; name: string } | null;
  markedBy: { id: string; name: string | null } | null;
}

interface BatchOption {
  id: string;
  name: string;
  category: string;
}

interface StudentOption {
  id: string;
  name: string | null;
  email: string | null;
  batchIds: string[];
}

export function AttendanceClient({
  initialAttendances,
  batches,
  students,
}: {
  initialAttendances: AttendanceRecord[];
  batches: BatchOption[];
  students: StudentOption[];
}) {
  const [attendances, setAttendances] = useState<AttendanceRecord[]>(initialAttendances);
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [selectedBatchId, setSelectedBatchId] = useState<string>(batches[0]?.id || '');
  const [sheetSearch, setSheetSearch] = useState('');
  const [draftStatuses, setDraftStatuses] = useState<Record<string, AttendanceStatus>>({});
  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  // History tab filters
  const [historySearch, setHistorySearch] = useState('');
  const [historyStatus, setHistoryStatus] = useState<string>('ALL');

  const sheetStudents = useMemo(() => {
    return students.filter((s) => {
      if (selectedBatchId && !s.batchIds.includes(selectedBatchId)) return false;
      if (sheetSearch.trim()) {
        const q = sheetSearch.toLowerCase();
        const name = (s.name || '').toLowerCase();
        const email = (s.email || '').toLowerCase();
        if (!name.includes(q) && !email.includes(q)) return false;
      }
      return true;
    });
  }, [students, selectedBatchId, sheetSearch]);

  // Pre-fill statuses for the selected date & batch from existing records
  useEffect(() => {
    const nextStatuses: Record<string, AttendanceStatus> = {};
    const nextNotes: Record<string, string> = {};
    for (const rec of attendances) {
      const recDate = rec.date.slice(0, 10);
      const batchMatch = (rec.batchId || '') === selectedBatchId;
      if (recDate === selectedDate && batchMatch) {
        nextStatuses[rec.userId] = (rec.status as AttendanceStatus) || 'PRESENT';
        if (rec.note) nextNotes[rec.userId] = rec.note;
      }
    }
    setDraftStatuses(nextStatuses);
    setDraftNotes(nextNotes);
  }, [selectedDate, selectedBatchId, attendances]);

  const refreshAttendance = async () => {
    const res = await fetch('/api/admin/attendance');
    if (res.ok) {
      setAttendances(await res.json());
    }
  };

  const handleMarkAll = (status: AttendanceStatus) => {
    const next = { ...draftStatuses };
    for (const s of sheetStudents) {
      next[s.id] = status;
    }
    setDraftStatuses(next);
  };

  const handleSaveSheet = async () => {
    const records = sheetStudents
      .filter((s) => draftStatuses[s.id])
      .map((s) => ({
        userId: s.id,
        status: draftStatuses[s.id],
        note: draftNotes[s.id] || '',
      }));

    if (records.length === 0) {
      alert('Please mark Present or Absent for at least one student first.');
      return;
    }

    setSaving(true);
    setSavedBanner(null);
    try {
      const res = await fetch('/api/admin/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: selectedDate,
          batchId: selectedBatchId || null,
          records,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        alert(err.message || 'Failed to save attendance');
        return;
      }
      await refreshAttendance();
      setSavedBanner(`Saved attendance for ${records.length} student(s) on ${selectedDate}.`);
    } finally {
      setSaving(false);
    }
  };

  const handleQuickUpdate = async (id: string, status: AttendanceStatus) => {
    const res = await fetch('/api/admin/attendance', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      await refreshAttendance();
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this attendance entry?')) return;
    const res = await fetch(`/api/admin/attendance?id=${id}`, { method: 'DELETE' });
    if (res.ok) {
      await refreshAttendance();
    }
  };

  const filteredHistory = useMemo(() => {
    return attendances.filter((a) => {
      if (historyStatus !== 'ALL' && a.status !== historyStatus) return false;
      if (historySearch.trim()) {
        const q = historySearch.toLowerCase();
        const name = (a.user?.name || '').toLowerCase();
        const email = (a.user?.email || '').toLowerCase();
        const batch = (a.batch?.name || '').toLowerCase();
        if (!name.includes(q) && !email.includes(q) && !batch.includes(q)) return false;
      }
      return true;
    });
  }, [attendances, historyStatus, historySearch]);

  const presentCount = Object.values(draftStatuses).filter((v) => v === 'PRESENT').length;
  const absentCount = Object.values(draftStatuses).filter((v) => v === 'ABSENT').length;

  return (
    <div className="space-y-8 animate-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-navy">
            Attendance Management
          </h1>
          <p className="text-muted-foreground text-sm sm:text-base mt-1">
            Mark students Present or Absent by batch and date, and review attendance history
          </p>
        </div>
        <div className="flex items-center gap-3 text-sm font-semibold">
          <span className="px-3 py-1.5 rounded-xl bg-success-light text-success">
            Present: {presentCount}
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-destructive-light text-destructive">
            Absent: {absentCount}
          </span>
        </div>
      </div>

      <Tabs defaultValue="mark" className="space-y-6">
        <TabsList>
          <TabsTrigger value="mark">Mark Attendance</TabsTrigger>
          <TabsTrigger value="history">Attendance History ({attendances.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="mark" className="space-y-5">
          {/* Controls Card */}
          <Card className="p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label className="flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-primary" /> Date
                </Label>
                <Input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="mt-1"
                />
              </div>
              <div>
                <Label className="flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 text-primary" /> Batch
                </Label>
                <select
                  value={selectedBatchId}
                  onChange={(e) => setSelectedBatchId(e.target.value)}
                  className="w-full h-10 rounded-xl border border-input bg-white px-3 text-sm mt-1"
                >
                  <option value="">All Students (No Batch Filter)</option>
                  {batches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label>Filter Student</Label>
                <div className="relative mt-1">
                  <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    placeholder="Search name or email..."
                    value={sheetSearch}
                    onChange={(e) => setSheetSearch(e.target.value)}
                    className="pl-9"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border/60">
              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => handleMarkAll('PRESENT')}>
                  <CheckCircle2 className="h-4 w-4 text-success" />
                  Mark All Present
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={() => handleMarkAll('ABSENT')}>
                  <XCircle className="h-4 w-4 text-destructive" />
                  Mark All Absent
                </Button>
              </div>
              <Button onClick={handleSaveSheet} disabled={saving}>
                <Save className="h-4 w-4" />
                {saving ? 'Saving...' : 'Save Attendance'}
              </Button>
            </div>

            {savedBanner && (
              <div className="p-3 rounded-xl bg-success-light text-success text-sm font-medium border border-success/20">
                {savedBanner}
              </div>
            )}
          </Card>

          {/* Student List */}
          <div className="table-shell">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-background/70 text-xs uppercase tracking-wider text-muted-foreground">
                  <th className="text-left p-4 font-semibold">Student</th>
                  <th className="text-left p-4 font-semibold">Attendance Status</th>
                  <th className="text-left p-4 font-semibold">Note (Optional)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {sheetStudents.map((student) => {
                  const currentStatus = draftStatuses[student.id];
                  return (
                    <tr key={student.id} className="hover:bg-primary-light/20 transition-colors">
                      <td className="p-4">
                        <div className="font-semibold text-navy">{student.name || 'Student'}</div>
                        <div className="text-xs text-muted-foreground">{student.email}</div>
                      </td>
                      <td className="p-4">
                        <div className="flex flex-wrap gap-1.5">
                          {(
                            [
                              { key: 'PRESENT', label: 'Present', icon: CheckCircle2, active: 'bg-success text-white border-success' },
                              { key: 'ABSENT', label: 'Absent', icon: XCircle, active: 'bg-destructive text-white border-destructive' },
                              { key: 'LATE', label: 'Late', icon: Clock, active: 'bg-amber-500 text-white border-amber-500' },
                              { key: 'EXCUSED', label: 'Excused', icon: ShieldCheck, active: 'bg-primary text-white border-primary' },
                            ] as const
                          ).map(({ key, label, icon: Icon, active }) => {
                            const isSelected = currentStatus === key;
                            return (
                              <button
                                key={key}
                                type="button"
                                onClick={() =>
                                  setDraftStatuses((prev) => ({ ...prev, [student.id]: key }))
                                }
                                className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all ${
                                  isSelected
                                    ? active
                                    : 'bg-white border-border text-muted-foreground hover:border-primary/40'
                                }`}
                              >
                                <Icon className="h-3.5 w-3.5" />
                                {label}
                              </button>
                            );
                          })}
                        </div>
                      </td>
                      <td className="p-4">
                        <Input
                          placeholder="Reason / note..."
                          className="h-9 min-w-[150px] max-w-xs"
                          value={draftNotes[student.id] || ''}
                          onChange={(e) =>
                            setDraftNotes((prev) => ({ ...prev, [student.id]: e.target.value }))
                          }
                        />
                      </td>
                    </tr>
                  );
                })}
                {sheetStudents.length === 0 && (
                  <tr>
                    <td colSpan={3} className="text-center py-10 text-muted-foreground">
                      No students found for this batch filter. Try selecting &quot;All Students&quot;.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </TabsContent>

        <TabsContent value="history" className="space-y-4">
          <Card className="p-4 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                placeholder="Search student or batch..."
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <select
              value={historyStatus}
              onChange={(e) => setHistoryStatus(e.target.value)}
              className="h-10 rounded-xl border border-input bg-white px-3 text-sm"
            >
              <option value="ALL">All Statuses</option>
              <option value="PRESENT">Present</option>
              <option value="ABSENT">Absent</option>
              <option value="LATE">Late</option>
              <option value="EXCUSED">Excused</option>
            </select>
          </Card>

          <div className="table-shell">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-background/70 text-xs uppercase tracking-wider text-muted-foreground">
                  <th className="text-left p-4 font-semibold">Student</th>
                  <th className="text-left p-4 font-semibold">Batch</th>
                  <th className="text-left p-4 font-semibold">Date</th>
                  <th className="text-left p-4 font-semibold">Status</th>
                  <th className="text-left p-4 font-semibold">Note</th>
                  <th className="text-left p-4 font-semibold">Marked By</th>
                  <th className="text-right p-4 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filteredHistory.map((a) => (
                  <tr key={a.id} className="hover:bg-primary-light/30 transition-colors">
                    <td className="p-4 font-semibold text-navy">{a.user?.name || a.user?.email}</td>
                    <td className="p-4 text-muted-foreground">{a.batch?.name || 'All / General'}</td>
                    <td className="p-4 text-muted-foreground tabular-nums">
                      {new Date(a.date).toLocaleDateString()}
                    </td>
                    <td className="p-4">
                      <select
                        value={a.status}
                        onChange={(e) => handleQuickUpdate(a.id, e.target.value as AttendanceStatus)}
                        className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                          a.status === 'PRESENT'
                            ? 'bg-success-light text-success border-success/20'
                            : a.status === 'ABSENT'
                            ? 'bg-destructive-light text-destructive border-destructive/20'
                            : a.status === 'LATE'
                            ? 'bg-primary-light text-primary border-primary/20'
                            : 'bg-muted text-muted-foreground border-border'
                        }`}
                      >
                        <option value="PRESENT">PRESENT</option>
                        <option value="ABSENT">ABSENT</option>
                        <option value="LATE">LATE</option>
                        <option value="EXCUSED">EXCUSED</option>
                      </select>
                    </td>
                    <td className="p-4 text-muted-foreground text-xs">{a.note || '—'}</td>
                    <td className="p-4 text-muted-foreground text-xs">{a.markedBy?.name || '—'}</td>
                    <td className="p-4 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:text-destructive"
                        onClick={() => handleDelete(a.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                ))}
                {filteredHistory.length === 0 && (
                  <tr>
                    <td colSpan={7} className="text-center py-10 text-muted-foreground">
                      No attendance records found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
