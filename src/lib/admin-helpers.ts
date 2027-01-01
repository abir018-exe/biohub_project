import { prisma } from '@/lib/db';

export async function recalculateRanksForTest(testId: string) {
  const attempts = await prisma.testAttempt.findMany({
    where: { testId },
    orderBy: [{ score: 'desc' }, { timeTaken: 'asc' }, { submittedAt: 'asc' }],
  });

  const total = attempts.length;
  let prevScore: number | null = null;
  let currentRank = 0;

  for (let i = 0; i < total; i++) {
    const a = attempts[i];
    if (prevScore === null || a.score !== prevScore) {
      currentRank = i + 1;
      prevScore = a.score;
    }
    const percentile = total > 1 ? Math.round(((total - i - 1) / (total - 1)) * 100) : 100;
    await prisma.testAttempt.update({
      where: { id: a.id },
      data: { rank: currentRank, percentile },
    });
  }
}

export function serializeAttempt(a: any) {
  return {
    id: a.id,
    userId: a.userId,
    testId: a.testId,
    score: a.score,
    totalMarks: a.totalMarks,
    percentage: a.percentage != null ? Number(a.percentage) : 0,
    rank: a.rank ?? null,
    percentile: a.percentile != null ? Number(a.percentile) : null,
    remarks: a.remarks || null,
    timeTaken: a.timeTaken ?? null,
    startedAt: a.startedAt instanceof Date ? a.startedAt.toISOString() : a.startedAt,
    submittedAt: a.submittedAt instanceof Date ? a.submittedAt.toISOString() : a.submittedAt,
    user: a.user
      ? {
          id: a.user.id,
          name: a.user.name,
          email: a.user.email,
          academicCategory: a.user.academicCategory,
        }
      : null,
    test: a.test
      ? {
          id: a.test.id,
          title: a.test.title,
          testMode: a.test.testMode || 'ONLINE',
          totalMarks: a.test.totalMarks,
          category: a.test.category,
          batch: a.test.batch ? { id: a.test.batch.id, name: a.test.batch.name } : null,
        }
      : null,
    answers: Array.isArray(a.answers)
      ? a.answers.map((ans: any) => ({
          id: ans.id,
          questionId: ans.questionId,
          selectedAnswer: ans.selectedAnswer,
          textAnswer: ans.textAnswer,
          isCorrect: ans.isCorrect,
          isTimedOut: ans.isTimedOut,
          marksObtained: ans.marksObtained,
          question: ans.question
            ? {
                id: ans.question.id,
                questionType: ans.question.questionType || 'MCQ',
                question: ans.question.question,
                marks: ans.question.marks,
                correctAnswer: ans.question.correctAnswer,
              }
            : null,
        }))
      : [],
  };
}

export function serializeAttendance(a: any) {
  return {
    id: a.id,
    userId: a.userId,
    batchId: a.batchId,
    date: a.date instanceof Date ? a.date.toISOString() : a.date,
    status: a.status,
    note: a.note || null,
    user: a.user ? { id: a.user.id, name: a.user.name, email: a.user.email } : null,
    batch: a.batch ? { id: a.batch.id, name: a.batch.name } : null,
    markedBy: a.markedBy ? { id: a.markedBy.id, name: a.markedBy.name } : null,
  };
}

export const ENROLLED_STUDENT_WHERE = {
  role: 'STUDENT' as const,
  OR: [
    { enrollments: { some: { isActive: true } } },
    { preferredBatchId: { not: null } },
  ],
};

export const ADMIN_USER_LIST_INCLUDE = {
  preferredBatch: { include: { course: true } },
  enrollments: {
    where: { isActive: true },
    include: { batch: { include: { course: true } }, course: true },
    orderBy: { enrolledAt: 'desc' as const },
  },
  feePayments: {
    include: { batch: true },
    orderBy: [{ installmentNo: 'asc' as const }, { dueDate: 'asc' as const }],
  },
  testAttempts: {
    include: { test: true },
    orderBy: { startedAt: 'desc' as const },
    take: 5,
  },
  batchJoinRequests: {
    where: { status: 'PENDING' as const },
    include: { batch: true },
    orderBy: { updatedAt: 'desc' as const },
  },
  studentProfile: true,
  _count: { select: { attendances: true, feePayments: true, testAttempts: true } },
};

export function serializeAdminStudent(s: any) {
  return {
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
    createdAt: s.createdAt instanceof Date ? s.createdAt.toISOString() : s.createdAt,
    enrollments: Array.isArray(s.enrollments)
      ? s.enrollments.map((e: any) => ({
          id: e.id,
          enrolledAt: e.enrolledAt instanceof Date ? e.enrolledAt.toISOString() : e.enrolledAt,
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
        }))
      : [],
    feePayments: Array.isArray(s.feePayments)
      ? s.feePayments.map((f: any) => ({
          id: f.id,
          amount: Number(f.amount || 0),
          status: f.status,
          method: f.method,
          paymentId: f.paymentId,
          installmentNo: f.installmentNo,
          dueDate: f.dueDate instanceof Date ? f.dueDate.toISOString() : f.dueDate,
          paymentDate: f.paymentDate instanceof Date ? f.paymentDate.toISOString() : f.paymentDate,
          batchName: f.batch?.name || null,
        }))
      : [],
    testAttempts: Array.isArray(s.testAttempts)
      ? s.testAttempts.map((a: any) => ({
          id: a.id,
          testTitle: a.test?.title || 'Mock Test',
          score: a.score,
          totalMarks: a.totalMarks,
          percentage: a.percentage != null ? Number(a.percentage) : null,
          submittedAt: a.submittedAt instanceof Date ? a.submittedAt.toISOString() : a.submittedAt,
        }))
      : [],
    pendingBatchRequests: Array.isArray(s.batchJoinRequests)
      ? s.batchJoinRequests.map((req: any) => ({
          id: req.id,
          batchId: req.batchId,
          status: req.status,
          createdAt: req.createdAt instanceof Date ? req.createdAt.toISOString() : req.createdAt,
          batch: req.batch
            ? {
                id: req.batch.id,
                name: req.batch.name,
                code: req.batch.code,
                mode: req.batch.mode,
              }
            : null,
        }))
      : [],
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
    _count: s._count || { attendances: 0, feePayments: 0, testAttempts: 0 },
  };
}

export function serializeReport(r: any) {
  return {
    id: r.id,
    userId: r.userId,
    batchId: r.batchId,
    title: r.title,
    period: r.period || null,
    attendanceRate: r.attendanceRate != null ? Number(r.attendanceRate) : 0,
    averageScore: r.averageScore != null ? Number(r.averageScore) : 0,
    testsAttempted: r.testsAttempted ?? 0,
    totalPresent: r.totalPresent ?? 0,
    totalClasses: r.totalClasses ?? 0,
    totalFeePaid: r.totalFeePaid != null ? Number(r.totalFeePaid) : 0,
    pendingFee: r.pendingFee != null ? Number(r.pendingFee) : 0,
    grade: r.grade || null,
    teacherRemarks: r.teacherRemarks || null,
    isPublished: r.isPublished,
    createdAt: r.createdAt instanceof Date ? r.createdAt.toISOString() : r.createdAt,
    user: r.user
      ? {
          id: r.user.id,
          name: r.user.name,
          email: r.user.email,
          academicCategory: r.user.academicCategory,
        }
      : null,
    batch: r.batch ? { id: r.batch.id, name: r.batch.name } : null,
    generatedBy: r.generatedBy ? { id: r.generatedBy.id, name: r.generatedBy.name } : null,
  };
}
