'use client';

import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { FileText, Printer, Award, Calendar, CheckCircle2 } from 'lucide-react';

interface StudentReportCard {
  id: string;
  title: string;
  period: string | null;
  batchName: string | null;
  attendanceRate: number;
  averageScore: number;
  testsAttempted: number;
  totalPresent: number;
  totalClasses: number;
  grade: string | null;
  teacherRemarks: string | null;
  generatedByName: string;
  createdAt: string;
}

export function StudentReportsPanel({
  reports,
  studentName,
  studentEmail,
}: {
  reports: StudentReportCard[];
  studentName: string;
  studentEmail: string;
}) {
  const [selected, setSelected] = useState<StudentReportCard | null>(null);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <FileText className="h-5 w-5 text-primary" />
        <h2 className="font-heading text-xl font-bold text-navy">
          Official Progress Reports ({reports.length})
        </h2>
      </div>

      {reports.length === 0 ? (
        <Card className="p-8 text-center text-muted-foreground text-sm">
          No progress reports have been issued by the admin yet. Your generated report cards will appear here.
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reports.map((r) => (
            <Card key={r.id} className="p-5 flex flex-col justify-between gap-4 border-primary/20">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-heading font-bold text-navy text-base">{r.title}</h3>
                    <div className="text-xs text-muted-foreground flex items-center gap-2 mt-0.5">
                      <span>{r.period || 'Term Report'}</span>
                      {r.batchName && <span>• {r.batchName}</span>}
                    </div>
                  </div>
                  <Badge className="bg-navy text-lime font-extrabold text-sm px-3 py-1">
                    Grade: {r.grade || 'N/A'}
                  </Badge>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2">
                  <div className="p-2.5 rounded-xl bg-primary-light/50 text-center">
                    <div className="text-[10px] font-bold uppercase text-muted-foreground">Avg Score</div>
                    <div className="font-heading font-extrabold text-navy text-base tabular-nums">
                      {Math.round(r.averageScore)}%
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-success-light/60 text-center">
                    <div className="text-[10px] font-bold uppercase text-muted-foreground">Attendance</div>
                    <div className="font-heading font-extrabold text-success text-base tabular-nums">
                      {Math.round(r.attendanceRate)}%
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-muted/60 text-center">
                    <div className="text-[10px] font-bold uppercase text-muted-foreground">Tests</div>
                    <div className="font-heading font-extrabold text-navy text-base tabular-nums">
                      {r.testsAttempted}
                    </div>
                  </div>
                </div>

                {r.teacherRemarks && (
                  <p className="text-xs text-muted-foreground bg-muted/40 p-3 rounded-xl border">
                    <strong className="text-navy">Instructor Remarks:</strong> {r.teacherRemarks}
                  </p>
                )}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2 border-t border-border/60 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 shrink-0" />
                  Issued {new Date(r.createdAt).toLocaleDateString()} by {r.generatedByName}
                </span>
                <Button size="sm" variant="outline" className="w-full sm:w-auto" onClick={() => setSelected(r)}>
                  View Report Card
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>BioHub Official Student Report Card</DialogTitle>
          </DialogHeader>
          {selected && (
            <div className="space-y-5">
              <div className="p-4 rounded-2xl bg-navy text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-xs uppercase tracking-wider text-lime font-bold">
                    {selected.period || 'Performance Report'}
                  </div>
                  <h3 className="font-heading text-lg font-bold mt-0.5">{selected.title}</h3>
                  <p className="text-xs text-white/80 mt-1">
                    {studentName} • {studentEmail}
                  </p>
                  {selected.batchName && (
                    <p className="text-xs text-white/70">Batch: {selected.batchName}</p>
                  )}
                </div>
                <div className="text-center bg-white/10 px-4 py-2 rounded-xl border border-white/15">
                  <div className="text-[10px] uppercase text-white/70">Grade</div>
                  <div className="text-2xl font-heading font-extrabold text-lime">
                    {selected.grade || 'N/A'}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div className="p-3.5 rounded-xl border bg-muted/20 flex items-center gap-3">
                  <Award className="h-5 w-5 text-primary shrink-0" />
                  <div>
                    <div className="text-xs text-muted-foreground">Average Test Score</div>
                    <div className="font-bold text-navy">{Math.round(selected.averageScore)}%</div>
                  </div>
                </div>
                <div className="p-3.5 rounded-xl border bg-muted/20 flex items-center gap-3">
                  <CheckCircle2 className="h-5 w-5 text-success shrink-0" />
                  <div>
                    <div className="text-xs text-muted-foreground">Attendance Record</div>
                    <div className="font-bold text-navy">
                      {Math.round(selected.attendanceRate)}% ({selected.totalPresent}/{selected.totalClasses})
                    </div>
                  </div>
                </div>
              </div>

              {selected.teacherRemarks && (
                <div className="p-4 rounded-xl border bg-primary-light/20 text-sm">
                  <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1">
                    Teacher Remarks
                  </div>
                  <p className="text-navy">{selected.teacherRemarks}</p>
                </div>
              )}

              <div className="flex items-center justify-between pt-2 print:hidden">
                <span className="text-xs text-muted-foreground">
                  Generated by {selected.generatedByName} on{' '}
                  {new Date(selected.createdAt).toLocaleDateString()}
                </span>
                <Button onClick={() => window.print()}>
                  <Printer className="h-4 w-4" />
                  Print Report
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
