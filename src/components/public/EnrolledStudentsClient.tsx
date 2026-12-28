'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, GraduationCap, Search, Users } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

export interface PublicEnrolledStudent {
  id: string;
  name: string;
  classLabel: string;
  batchName: string;
  batchMode: string | null;
}

function getInitials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('') || 'S'
  );
}

export function EnrolledStudentsClient({
  students,
}: {
  students: PublicEnrolledStudent[];
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClass, setSelectedClass] = useState('ALL');
  const [selectedBatch, setSelectedBatch] = useState('ALL');

  const classOptions = useMemo(() => {
    return Array.from(new Set(students.map((s) => s.classLabel).filter(Boolean))).sort();
  }, [students]);

  const batchOptions = useMemo(() => {
    return Array.from(new Set(students.map((s) => s.batchName).filter(Boolean))).sort();
  }, [students]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students.filter((s) => {
      if (selectedClass !== 'ALL' && s.classLabel !== selectedClass) return false;
      if (selectedBatch !== 'ALL' && s.batchName !== selectedBatch) return false;
      if (
        q &&
        !s.name.toLowerCase().includes(q) &&
        !s.classLabel.toLowerCase().includes(q) &&
        !s.batchName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [students, searchQuery, selectedClass, selectedBatch]);

  return (
    <div className="space-y-6">
      {/* Controls */}
      <Card className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-3.5" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by student name, class, or batch..."
              className="pl-10"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
            <span className="px-3.5 py-2 rounded-xl bg-primary-light text-primary font-bold tabular-nums">
              Showing {filteredStudents.length} of {students.length} Enrolled Students
            </span>
          </div>
        </div>

        {(classOptions.length > 1 || batchOptions.length > 1) && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-border/60">
            {classOptions.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedClass('ALL')}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                    selectedClass === 'ALL'
                      ? 'bg-navy text-white border-navy'
                      : 'bg-white text-muted-foreground border-border hover:text-navy'
                  }`}
                >
                  All Classes
                </button>
                {classOptions.map((cls) => (
                  <button
                    key={cls}
                    type="button"
                    onClick={() => setSelectedClass(cls)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                      selectedClass === cls
                        ? 'bg-primary text-white border-primary'
                        : 'bg-white text-muted-foreground border-border hover:text-navy'
                    }`}
                  >
                    {cls}
                  </button>
                ))}
              </div>
            )}

            {batchOptions.length > 1 && (
              <select
                value={selectedBatch}
                onChange={(e) => setSelectedBatch(e.target.value)}
                aria-label="Filter by batch"
                className="h-9 rounded-xl border border-input bg-white px-3 text-xs sm:text-sm font-medium text-navy focus:outline-none focus:ring-2 focus:ring-primary/30"
              >
                <option value="ALL">All Batches</option>
                {batchOptions.map((batch) => (
                  <option key={batch} value={batch}>
                    {batch}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}
      </Card>

      {/* Directory List */}
      {filteredStudents.length === 0 ? (
        <Card className="p-12 text-center">
          <div className="w-14 h-14 rounded-2xl bg-primary-light text-primary flex items-center justify-center mx-auto mb-4">
            <Users className="w-7 h-7" />
          </div>
          <h2 className="font-heading font-bold text-navy text-lg mb-1">
            {students.length === 0
              ? 'No enrolled students listed yet'
              : 'No matching students found'}
          </h2>
          <p className="text-sm text-muted-foreground max-w-md mx-auto mb-5">
            {students.length === 0
              ? 'Enrolled students assigned to active BioHub batches will appear here.'
              : 'Try adjusting your search or class/batch filters.'}
          </p>
          {students.length > 0 ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setSearchQuery('');
                setSelectedClass('ALL');
                setSelectedBatch('ALL');
              }}
              className="rounded-full"
            >
              Reset Filters
            </Button>
          ) : (
            <Link href="/">
              <Button variant="outline" className="rounded-full">
                <ArrowLeft className="w-4 h-4" />
                Back to Home
              </Button>
            </Link>
          )}
        </Card>
      ) : (
        <>
          {/* Desktop / Tablet Table */}
          <Card className="hidden sm:block overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-background/80 border-b border-border/80 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    <th className="py-3.5 px-5 w-16">#</th>
                    <th className="py-3.5 px-5">Student Name</th>
                    <th className="py-3.5 px-5">Class</th>
                    <th className="py-3.5 px-5">Batch Name</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70 text-sm">
                  {filteredStudents.map((student, index) => (
                    <tr
                      key={student.id}
                      className="hover:bg-primary-light/20 transition-colors"
                    >
                      <td className="py-3.5 px-5 font-heading font-bold text-muted-foreground tabular-nums">
                        {index + 1}
                      </td>
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-primary-light text-primary font-heading font-bold text-xs flex items-center justify-center shrink-0">
                            {getInitials(student.name)}
                          </div>
                          <span className="font-heading font-bold text-navy">
                            {student.name}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-5">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-light text-primary text-xs font-bold">
                          <GraduationCap className="w-3.5 h-3.5" />
                          {student.classLabel}
                        </span>
                      </td>
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-navy">{student.batchName}</span>
                          {student.batchMode && (
                            <span className="px-2 py-0.5 rounded-full bg-muted text-muted-foreground text-[11px] font-bold">
                              {student.batchMode}
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Mobile Card Stack */}
          <div className="grid gap-3 sm:hidden">
            {filteredStudents.map((student, index) => (
              <Card key={student.id} className="p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-primary-light text-primary font-heading font-bold text-xs flex items-center justify-center shrink-0">
                    {getInitials(student.name)}
                  </div>
                  <div className="min-w-0">
                    <p className="font-heading font-bold text-navy text-sm truncate">
                      {index + 1}. {student.name}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5 truncate">
                      {student.classLabel} • {student.batchName}
                    </p>
                  </div>
                </div>
                {student.batchMode && (
                  <span className="px-2.5 py-1 rounded-full bg-muted text-navy text-[10px] font-bold shrink-0">
                    {student.batchMode}
                  </span>
                )}
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
