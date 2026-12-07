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
