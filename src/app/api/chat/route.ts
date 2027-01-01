import { NextRequest, NextResponse } from 'next/server';
import { getPortalSession, PortalType } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { getStudentAccessContext } from '@/lib/media';
import {
  get24hExpiry,
  loadChatWorkspaceData,
  purgeExpiredChatsAndNotifications,
  serializeChatMessage,
} from '@/lib/chat-cleanup';

export const dynamic = 'force-dynamic';

function resolvePortal(req: NextRequest): PortalType {
  const { searchParams } = new URL(req.url);
  return searchParams.get('portal') === 'admin' ? 'admin' : 'student';
}

export async function GET(req: NextRequest) {
  try {
    const portal = resolvePortal(req);
    const session = await getPortalSession(portal);
    const user = session?.user as any;

    if (!user?.id) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const isAdmin = portal === 'admin' && (user.role === 'ADMIN' || user.role === 'TEACHER');
    if (portal === 'admin' && !isAdmin) {
      return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const requestedRoom = searchParams.get('batchId');

    const data = await loadChatWorkspaceData({
      userId: user.id,
      isAdmin,
      requestedRoom,
    });

    if (data.forbidden) {
      return NextResponse.json(
        { message: 'You do not have access to this batch chat.' },
        { status: 403 }
      );
    }

    return NextResponse.json(
      {
        activeRoomId: data.activeRoomId,
        rooms: data.rooms,
        messages: data.messages,
        currentUser: {
          id: user.id,
          role: user.role,
          name: user.name || (isAdmin ? 'Admin' : 'Student'),
        },
        retentionHours: 24,
      },
      { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
    );
  } catch (error) {
    console.error('Batch chat GET error:', error);
    return NextResponse.json({ message: 'Failed to load chat room' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const portal = resolvePortal(req);
    const session = await getPortalSession(portal);
    const user = session?.user as any;

    if (!user?.id) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const isAdmin = portal === 'admin' && (user.role === 'ADMIN' || user.role === 'TEACHER');
    if (portal === 'admin' && !isAdmin) {
      return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
    }

    const body = await req.json();
    const rawRoomId = typeof body?.batchId === 'string' ? body.batchId.trim() : 'GENERAL';
    const message = typeof body?.message === 'string' ? body.message.trim() : '';
    const replyToId =
      typeof body?.replyToId === 'string' && body.replyToId.trim() ? body.replyToId.trim() : null;
    const isNotice = isAdmin && Boolean(body?.isNotice);

    if (!message) {
      return NextResponse.json({ message: 'Message cannot be empty' }, { status: 400 });
    }
    if (message.length > 2000) {
      return NextResponse.json(
        { message: 'Message is too long (maximum 2000 characters)' },
        { status: 400 }
      );
    }

    const targetBatchId = rawRoomId === 'GENERAL' || !rawRoomId ? null : rawRoomId;

    if (!isAdmin) {
      if (!targetBatchId) {
        return NextResponse.json(
          { message: 'Students can chat only inside their enrolled batch room.' },
          { status: 403 }
        );
      }
      const access = await getStudentAccessContext(user.id);
      if (!access.isEnrolledStudent || !access.batchIds.includes(targetBatchId)) {
        return NextResponse.json(
          { message: 'Only students enrolled in this batch can send messages here.' },
          { status: 403 }
        );
      }
    } else if (targetBatchId) {
      const batchExists = await prisma.batch.findUnique({
        where: { id: targetBatchId },
        select: { id: true },
      });
      if (!batchExists) {
        return NextResponse.json({ message: 'Selected batch not found' }, { status: 404 });
      }
    }

    await purgeExpiredChatsAndNotifications();

    const now = new Date();
    let validReplyToId: string | null = null;
    if (replyToId) {
      const parent = await prisma.batchChatMessage.findFirst({
        where: {
          id: replyToId,
          batchId: targetBatchId,
          expiresAt: { gt: now },
        },
        select: { id: true },
      });
      if (parent) {
        validReplyToId = parent.id;
      }
    }

    const created = await prisma.batchChatMessage.create({
      data: {
        batchId: targetBatchId,
        senderId: user.id,
        message,
        isNotice,
        replyToId: validReplyToId,
        expiresAt: get24hExpiry(now),
      },
      include: {
        sender: { select: { id: true, name: true, role: true, image: true } },
        replyTo: {
          select: {
            id: true,
            message: true,
            isNotice: true,
            sender: { select: { name: true, role: true } },
          },
        },
      },
    });

    if (isAdmin && isNotice) {
      const batchRow = targetBatchId
        ? await prisma.batch.findUnique({ where: { id: targetBatchId }, select: { name: true } })
        : null;
      await prisma.notification.create({
        data: {
          title: batchRow ? `Notice — ${batchRow.name}` : 'Important Notice (All Batches)',
          message: message.length > 240 ? `${message.slice(0, 237)}...` : message,
          type: 'INFO',
          userId: null,
          batchId: targetBatchId,
          link: '/dashboard/student/notifications',
        },
      });
    }

    return NextResponse.json(
      { success: true, message: serializeChatMessage(created) },
      { status: 201 }
    );
  } catch (error) {
    console.error('Batch chat POST error:', error);
    return NextResponse.json({ message: 'Failed to send message' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const portal = resolvePortal(req);
    const session = await getPortalSession(portal);
    const user = session?.user as any;

    if (!user?.id) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const isAdmin = portal === 'admin' && (user.role === 'ADMIN' || user.role === 'TEACHER');
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ message: 'Missing message id' }, { status: 400 });
    }

    const existing = await prisma.batchChatMessage.findUnique({
      where: { id },
      select: { id: true, senderId: true },
    });

    if (!existing) {
      return NextResponse.json({ message: 'Message not found' }, { status: 404 });
    }

    if (!isAdmin && existing.senderId !== user.id) {
      return NextResponse.json({ message: 'You can only delete your own messages' }, { status: 403 });
    }

    await prisma.batchChatMessage.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Batch chat DELETE error:', error);
    return NextResponse.json({ message: 'Failed to delete message' }, { status: 500 });
  }
}
