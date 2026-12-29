import { prisma } from '@/lib/db';
import {
  ADMIN_USER_LIST_INCLUDE,
  ENROLLED_STUDENT_WHERE,
  serializeAdminStudent,
} from '@/lib/admin-helpers';
import { StudentsClient } from './students-client';

export const dynamic = 'force-dynamic';

export default async function AdminStudentsPage({
  searchParams,
}: {
  searchParams?: { studentId?: string };
}) {
  const [students, batches] = await Promise.all([
    prisma.user.findMany({
      where: ENROLLED_STUDENT_WHERE,
      orderBy: { createdAt: 'desc' },
      include: ADMIN_USER_LIST_INCLUDE,
    }),
    prisma.batch.findMany({
      where: { isActive: true },
      select: { id: true, name: true, code: true, mode: true, fee: true },
      orderBy: { name: 'asc' },
    }),
  ]);

  const serializedStudents = students.map(serializeAdminStudent);
  const serializedBatches = batches.map((b) => ({
    id: b.id,
    name: b.name,
    code: b.code,
    mode: b.mode,
    fee: b.fee ? Number(b.fee) : null,
  }));

  return (
    <StudentsClient
      initialStudents={serializedStudents}
      batches={serializedBatches}
      initialStudentId={searchParams?.studentId || null}
    />
  );
}
