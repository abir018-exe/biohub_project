import { prisma } from '@/lib/db';
import { getPortalSession } from '@/lib/auth';
import {
  get24hCutoff,
  loadChatWorkspaceData,
  purgeExpiredChatsAndNotifications,
} from '@/lib/chat-cleanup';
import { NotificationsClient } from './notifications-client';

export const dynamic = 'force-dynamic';

export default async function AdminNotificationsPage() {
  const session = await getPortalSession('admin');
  const adminUser = (session?.user as any) || {};
  await purgeExpiredChatsAndNotifications();
  const cutoff24h = get24hCutoff();

  const [notificationsRaw, announcementsRaw, testsRaw, batchesRaw, studentsRaw, chatData] =
    await Promise.all([
      prisma.notification.findMany({
        where: { createdAt: { gt: cutoff24h } },
        include: {
          user: { select: { id: true, name: true, email: true } },
          batch: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 150,
      }),
    prisma.announcement.findMany({
      include: {
        batch: { select: { id: true, name: true } },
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
      take: 50,
    }),
    prisma.mockTest.findMany({
      include: {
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
      orderBy: { createdAt: 'desc' },
    }),
    prisma.batch.findMany({
      where: { isActive: true },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    }),
    prisma.user.findMany({
      where: { role: 'STUDENT' },
      select: { id: true, name: true, email: true },
      orderBy: { name: 'asc' },
    }),
    loadChatWorkspaceData({
      userId: adminUser.id || '',
      isAdmin: true,
    }),
  ]);

  const notifications = notificationsRaw.map((n) => ({
    id: n.id,
    title: n.title,
    message: n.message,
    type: n.type,
    isRead: n.isRead,
    link: n.link,
    createdAt: n.createdAt.toISOString(),
    user: n.user,
    batch: n.batch,
  }));

  const announcements = announcementsRaw.map((a) => ({
    id: a.id,
    title: a.title,
    content: a.content,
    batchId: a.batchId,
    mockTestId: a.mockTestId,
    isPublished: a.isPublished,
    createdAt: a.createdAt.toISOString(),
    batch: a.batch,
    mockTest: a.mockTest
      ? {
          id: a.mockTest.id,
          title: a.mockTest.title,
          testMode: a.mockTest.testMode,
          totalMarks: a.mockTest.totalMarks,
          attempts: a.mockTest.attempts.map((att, idx) => ({
            id: att.id,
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

  const tests = testsRaw.map((t) => ({
    id: t.id,
    title: t.title,
    testMode: t.testMode,
    totalMarks: t.totalMarks,
    attempts: t.attempts.map((att, idx) => ({
      id: att.id,
      rank: att.rank ?? idx + 1,
      studentName: att.user?.name || 'Student',
      batchName: att.user?.preferredBatch?.name || null,
      score: att.score,
      totalMarks: att.totalMarks,
      percentage: att.percentage != null ? Number(att.percentage) : 0,
      remarks: att.remarks,
    })),
  }));

  return (
    <NotificationsClient
      initialNotifications={notifications}
      initialAnnouncements={announcements}
      tests={tests}
      batches={batchesRaw}
      students={studentsRaw}
      chatRooms={chatData.rooms}
      initialChatRoomId={chatData.activeRoomId}
      initialChatMessages={chatData.messages}
      currentUserId={adminUser.id || ''}
    />
  );
}
