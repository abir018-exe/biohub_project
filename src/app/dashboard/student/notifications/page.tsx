import { prisma } from '@/lib/db';
import { getPortalSession } from '@/lib/auth';
import { getStudentAudienceContext } from '@/lib/media';
import {
  StudentNotificationsLiveView,
  SerializedAnnouncement,
  SerializedNotification,
} from './student-notifications-client';

export const dynamic = 'force-dynamic';

export default async function StudentNotificationsPage() {
  const session = await getPortalSession('student');
  const user = (session?.user as any) || {};

  const { notificationOr, announcementOr } = user.id
    ? await getStudentAudienceContext(user.id)
    : {
        notificationOr: [{ userId: null, batchId: null }],
        announcementOr: [{ batchId: null }],
      };

  const [notifications, announcements] = await Promise.all([
    prisma.notification.findMany({
      where: { OR: notificationOr },
      orderBy: { createdAt: 'desc' },
      take: 100,
    }),
    prisma.announcement.findMany({
      where: {
        isPublished: true,
        OR: announcementOr,
      },
      include: {
        batch: { select: { name: true } },
        mockTest: {
          select: {
            id: true,
            title: true,
            testMode: true,
            totalMarks: true,
            attempts: {
              include: {
                user: {
                  select: {
                    id: true,
                    name: true,
                    preferredBatch: { select: { name: true } },
                  },
                },
              },
              orderBy: [{ score: 'desc' }, { timeTaken: 'asc' }],
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 30,
    }),
  ]);

  const initialNotifications: SerializedNotification[] = notifications.map((n) => ({
    id: n.id,
    title: n.title,
    message: n.message,
    type: n.type,
    userId: n.userId,
    batchId: n.batchId,
    isRead: n.isRead,
    link: n.link,
    createdAt: n.createdAt.toISOString(),
  }));

  const initialAnnouncements: SerializedAnnouncement[] = announcements.map((a) => ({
    id: a.id,
    title: a.title,
    content: a.content,
    batchId: a.batchId,
    createdAt: a.createdAt.toISOString(),
    batchName: a.batch?.name || null,
    mockTest: a.mockTest
      ? {
          id: a.mockTest.id,
          title: a.mockTest.title,
          testMode: a.mockTest.testMode,
          totalMarks: a.mockTest.totalMarks,
          attempts: a.mockTest.attempts.map((att, idx) => ({
            id: att.id,
            userId: att.userId,
            rank: att.rank ?? idx + 1,
            studentName: att.user?.name || 'Student',
            batchName: att.user?.preferredBatch?.name || null,
            score: att.score,
            totalMarks: att.totalMarks,
            percentage: att.percentage != null ? Number(att.percentage) : 0,
            remarks: att.remarks,
          })),
        }
      : null,
  }));

  return (
    <StudentNotificationsLiveView
      initialNotifications={initialNotifications}
      initialAnnouncements={initialAnnouncements}
      userId={user.id || ''}
    />
  );
}
