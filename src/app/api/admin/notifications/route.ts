import { NextResponse } from 'next/server';
import { getPortalSession } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { recalculateRanksForTest } from '@/lib/admin-helpers';
import { get24hCutoff, purgeExpiredChatsAndNotifications } from '@/lib/chat-cleanup';

async function checkAdmin() {
  const session = await getPortalSession('admin');
  const user = session?.user as any;
  if (!user || (user.role !== 'ADMIN' && user.role !== 'TEACHER')) {
    return null;
  }
  return user;
}

export async function GET() {
  const admin = await checkAdmin();
  if (!admin) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });

  await purgeExpiredChatsAndNotifications();
  const cutoff = get24hCutoff();

  const [notifications, announcements] = await Promise.all([
    prisma.notification.findMany({
      where: { createdAt: { gt: cutoff } },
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
  ]);

  return NextResponse.json({
    notifications: notifications.map((n) => ({
      id: n.id,
      title: n.title,
      message: n.message,
      type: n.type,
      isRead: n.isRead,
      link: n.link,
      createdAt: n.createdAt.toISOString(),
      user: n.user,
      batch: n.batch,
    })),
    announcements: announcements.map((a) => ({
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
    })),
  });
}

export async function POST(req: Request) {
  const admin = await checkAdmin();
  if (!admin) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });

  try {
    const body = await req.json();

    if (body.action === 'PUBLISH_LEADERBOARD') {
      const { mockTestId, title, content, batchId } = body;
      if (!mockTestId || !title?.trim()) {
        return NextResponse.json(
          { message: 'Please choose an exam and enter a title for the rank board announcement.' },
          { status: 400 }
        );
      }

      await recalculateRanksForTest(mockTestId);

      const announcement = await prisma.announcement.create({
        data: {
          title: title.trim(),
          content: content?.trim() || 'Official Result Rank Board & Merit Leaderboard published.',
          batchId: batchId || null,
          mockTestId,
          isPublished: true,
          createdById: admin.id,
        },
      });

      // Also notify students so it shows up in their alert feed
      await prisma.notification.create({
        data: {
          title: `Result Rank Board: ${title.trim()}`,
          message:
            content?.trim() ||
            'The official student rank board and marks leaderboard has been published. Open Notifications to view your rank!',
          type: 'SUCCESS',
          userId: null,
          batchId: batchId || null,
          link: '/dashboard/student/notifications',
        },
      });

      return NextResponse.json({ success: true, id: announcement.id }, { status: 201 });
    }

    // Standard notification
    const { targetType, userId, batchId, title, message, type, link } = body;
    if (!title?.trim()) {
      return NextResponse.json({ message: 'Notification title is required' }, { status: 400 });
    }
    if (targetType === 'STUDENT' && !userId) {
      return NextResponse.json({ message: 'Please select a student' }, { status: 400 });
    }
    if (targetType === 'BATCH' && !batchId) {
      return NextResponse.json({ message: 'Please select a batch' }, { status: 400 });
    }

    const notif = await prisma.notification.create({
      data: {
        title: title.trim(),
        message: message?.trim() || null,
        type: ['INFO', 'WARNING', 'SUCCESS', 'ERROR'].includes(type) ? type : 'INFO',
        userId: targetType === 'STUDENT' ? userId : null,
        batchId: targetType === 'BATCH' ? batchId : null,
        link: link?.trim() || null,
      },
    });

    return NextResponse.json({ success: true, id: notif.id }, { status: 201 });
  } catch (error: any) {
    console.error('Admin notifications POST error:', error);
    return NextResponse.json(
      { message: error?.message || 'Failed to publish notification' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  const admin = await checkAdmin();
  if (!admin) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    const kind = searchParams.get('kind') || 'notification';
    if (!id) return NextResponse.json({ message: 'Missing id' }, { status: 400 });

    if (kind === 'announcement') {
      await prisma.announcement.delete({ where: { id } });
    } else {
      await prisma.notification.delete({ where: { id } });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Admin notifications DELETE error:', error);
    return NextResponse.json({ message: error?.message || 'Delete failed' }, { status: 500 });
  }
}
