import { prisma } from '@/lib/db';
import { StudentsClient } from './students-client';

export const dynamic = 'force-dynamic';

export default async function AdminStudentsPage({
  searchParams,
}: {
  searchParams?: { studentId?: string };
}) {
  const [students, batches] = await Promise.all([
    prisma.user.findMany({
      where: { role: 'STUDENT' },
      orderBy: { createdAt: 'desc' },
      include: {
        preferredBatch: { include: { course: true } },
        enrollments: {
          where: { isActive: true },
          include: { batch: { include: { course: true } }, course: true },
          orderBy: { enrolledAt: 'desc' },
        },
        feePayments: {
          include: { batch: true },
          orderBy: [{ installmentNo: 'asc' }, { dueDate: 'asc' }],
        },
        testAttempts: {
          include: { test: true },
          orderBy: { startedAt: 'desc' },
          take: 5,
        },
        studentProfile: true,
        _count: { select: { attendances: true, feePayments: true, testAttempts: true } },
      },
    }),
    prisma.batch.findMany({
      where: { isActive: true },
      select: { id: true, name: true, code: true, mode: true, fee: true },
      orderBy: { name: 'asc' },
    }),
  ]);

  const serializedStudents = students.map((s) => ({
    id: s.id,
    name: s.name,
    email: s.email,
    phone: s.phone,
    guardianName: s.guardianName,
    guardianPhone: s.guardianPhone,
    address: s.address,
    dateOfBirth: s.dateOfBirth ? s.dateOfBirth.toISOString() : null,
    academicCategory: s.academicCategory,
    preferredMode: s.preferredMode,
    preferredBatchId: s.preferredBatchId,
    preferredBatch: s.preferredBatch
      ? {
          id: s.preferredBatch.id,
          name: s.preferredBatch.name,
          code: s.preferredBatch.code,
          mode: s.preferredBatch.mode,
          fee: s.preferredBatch.fee ? Number(s.preferredBatch.fee) : null,
          courseName: s.preferredBatch.course?.name || null,
        }
      : null,
    isApproved: s.isApproved,
    isActive: s.isActive,
    createdAt: s.createdAt.toISOString(),
    enrollments: s.enrollments.map((e) => ({
      id: e.id,
      enrolledAt: e.enrolledAt.toISOString(),
      isActive: e.isActive,
      batch: e.batch
        ? {
            id: e.batch.id,
            name: e.batch.name,
            code: e.batch.code,
            mode: e.batch.mode,
            fee: e.batch.fee ? Number(e.batch.fee) : null,
          }
        : null,
      course: e.course
        ? {
            id: e.course.id,
            name: e.course.name,
          }
        : null,
    })),
    feePayments: s.feePayments.map((f) => ({
      id: f.id,
      amount: Number(f.amount || 0),
      status: f.status,
      method: f.method,
      paymentId: f.paymentId,
      installmentNo: f.installmentNo,
      dueDate: f.dueDate ? f.dueDate.toISOString() : null,
      paymentDate: f.paymentDate ? f.paymentDate.toISOString() : null,
      batchName: f.batch?.name || null,
    })),
    testAttempts: s.testAttempts.map((a) => ({
      id: a.id,
      testTitle: a.test.title,
      score: a.score,
      totalMarks: a.totalMarks,
      percentage: a.percentage ? Number(a.percentage) : null,
      submittedAt: a.submittedAt ? a.submittedAt.toISOString() : null,
    })),
    studentProfile: s.studentProfile
      ? {
          schoolName: s.studentProfile.schoolName,
          schoolBoard: s.studentProfile.schoolBoard,
          rollNumber: s.studentProfile.rollNumber,
          targetExam: s.studentProfile.targetExam,
          targetYear: s.studentProfile.targetYear,
          bio: s.studentProfile.bio,
          emergencyContact: s.studentProfile.emergencyContact,
          emergencyRelation: s.studentProfile.emergencyRelation,
        }
      : null,
    _count: s._count,
  }));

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
