import { prisma } from '@/lib/db';
import { ENROLLED_STUDENT_WHERE, serializeAttendance } from '@/lib/admin-helpers';
import { AttendanceClient } from './attendance-client';

export const dynamic = 'force-dynamic';

export default async function AdminAttendancePage() {
  const [attendancesRaw, batchesRaw, studentsRaw] = await Promise.all([
    prisma.attendance.findMany({
      include: {
        user: { select: { id: true, name: true, email: true } },
        batch: { select: { id: true, name: true } },
        markedBy: { select: { id: true, name: true } },
      },
      orderBy: { date: 'desc' },
      take: 300,
    }),
    prisma.batch.findMany({
      where: { isActive: true },
      select: { id: true, name: true, category: true },
      orderBy: { name: 'asc' },
    }),
    prisma.user.findMany({
      where: ENROLLED_STUDENT_WHERE,
      select: {
        id: true,
        name: true,
        email: true,
        preferredBatchId: true,
        enrollments: {
          where: { isActive: true },
          select: { batchId: true },
        },
      },
      orderBy: { name: 'asc' },
    }),
  ]);

  const students = studentsRaw.map((s) => ({
    id: s.id,
    name: s.name,
    email: s.email,
    batchIds: Array.from(
      new Set([
        ...(s.preferredBatchId ? [s.preferredBatchId] : []),
        ...s.enrollments.map((e) => e.batchId),
      ])
    ),
  }));

  return (
    <AttendanceClient
      initialAttendances={attendancesRaw.map(serializeAttendance)}
      batches={batchesRaw}
      students={students}
    />
  );
}
