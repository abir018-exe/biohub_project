import { NextResponse } from 'next/server';
import { getPortalSession } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { getStudentAudienceContext } from '@/lib/media';
import { get24hCutoff, purgeExpiredChatsAndNotifications } from '@/lib/chat-cleanup';

export async function GET(req: Request) {
  try {
    const session = await getPortalSession('student');
    const user = session?.user as any;
    if (!user || user.role !== 'STUDENT') {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const isSummary = searchParams.get('summary') === '1';

    await purgeExpiredChatsAndNotifications();
    const cutoff = get24hCutoff();

    const { notificationOr, announcementOr } = await getStudentAudienceContext(user.id);

    const notifications = await prisma.notification.findMany({
      where: {
        OR: notificationOr,
        createdAt: { gt: cutoff },
      },
      orderBy: { createdAt: 'desc' },
      take: isSummary ? 25 : 100,
    });

    const announcements = isSummary
      ? await prisma.announcement.findMany({
          where: { isPublished: true, OR: announcementOr },
          select: {
            id: true,
            title: true,
            content: true,
            batchId: true,
            createdAt: true,
          },
          orderBy: { createdAt: 'desc' },
          take: 15,
        })
      : await prisma.announcement.findMany({
          where: { isPublished: true, OR: announcementOr },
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
        });

    const unreadCount = notifications.filter((n) => !n.isRead && n.userId === user.id).length;

    return NextResponse.json(
      {
        notifications: notifications.map((n) => ({
          id: n.id,
          title: n.title,
          message: n.message,
          type: n.type,
          userId: n.userId,
          batchId: n.batchId,
          isRead: n.isRead,
          link: n.link,
          createdAt: n.createdAt.toISOString(),
        })),
        announcements: isSummary
          ? announcements.map((a) => ({
              id: a.id,
              title: a.title,
              content: a.content,
              batchId: a.batchId,
              createdAt: a.createdAt.toISOString(),
            }))
          : (announcements as any[]).map((a) => ({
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
                    attempts: a.mockTest.attempts.map((att: any, idx: number) => ({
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
            })),
        unreadCount,
        serverTime: new Date().toISOString(),
      },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate',
        },
      }
    );
  } catch (error) {
    console.error('Student notifications GET error:', error);
    return NextResponse.json({ message: 'Failed to load notifications' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await getPortalSession('student');
    const user = session?.user as any;
    if (!user) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await req.json();
    if (!id) {
      return NextResponse.json({ message: 'Missing notification id' }, { status: 400 });
    }

    const existing = await prisma.notification.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ message: 'Notification not found' }, { status: 404 });
    }

    if (existing.userId === user.id) {
      await prisma.notification.update({
        where: { id },
        data: { isRead: true },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Student mark read error:', error);
    return NextResponse.json({ message: 'Failed to update' }, { status: 500 });
  }
}
