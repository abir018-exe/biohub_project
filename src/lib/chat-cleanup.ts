import { prisma } from '@/lib/db';
import { getStudentAccessContext } from '@/lib/media';

export const MESSAGE_TTL_HOURS = 24;
export const MESSAGE_TTL_MS = MESSAGE_TTL_HOURS * 60 * 60 * 1000;

export function get24hCutoff(now: Date = new Date()): Date {
  return new Date(now.getTime() - MESSAGE_TTL_MS);
}

export function get24hExpiry(now: Date = new Date()): Date {
  return new Date(now.getTime() + MESSAGE_TTL_MS);
}

let lastCleanupAt = 0;
const CLEANUP_THROTTLE_MS = 45 * 1000;

/**
 * Automatically purges BatchChatMessage and Notification rows older than 24 hours
 * to keep Supabase database storage and query load minimal.
 */
export async function purgeExpiredChatsAndNotifications(force = false): Promise<void> {
  const nowMs = Date.now();
  if (!force && nowMs - lastCleanupAt < CLEANUP_THROTTLE_MS) {
    return;
  }
  lastCleanupAt = nowMs;

  const now = new Date(nowMs);
  const cutoff = get24hCutoff(now);

  try {
    await Promise.all([
      prisma.batchChatMessage.deleteMany({
        where: { expiresAt: { lte: now } },
      }),
      prisma.notification.deleteMany({
        where: { createdAt: { lte: cutoff } },
      }),
    ]);
  } catch (err) {
    console.error('24h chat/notification cleanup warning:', err);
  }
}

export interface ChatRoomSummary {
  id: string; // 'GENERAL' or actual batchId
  name: string;
  code: string | null;
  mode: string | null;
  isGeneral: boolean;
  canSend: boolean;
  messageCount: number;
  lastMessageAt: string | null;
}

export interface ChatMessageDTO {
  id: string;
  batchId: string | null;
  senderId: string;
  senderName: string;
  senderRole: string;
  senderImage: string | null;
  message: string;
  isNotice: boolean;
  replyTo: {
    id: string;
    senderName: string;
    message: string;
    isNotice: boolean;
  } | null;
  createdAt: string;
  expiresAt: string;
}

export function serializeChatMessage(m: any): ChatMessageDTO {
  return {
    id: m.id,
    batchId: m.batchId,
    senderId: m.senderId,
    senderName:
      m.sender?.name?.trim() ||
      (m.sender?.role === 'ADMIN' || m.sender?.role === 'TEACHER' ? 'Admin' : 'Student'),
    senderRole: m.sender?.role || 'STUDENT',
    senderImage: m.sender?.image || null,
    message: m.message,
    isNotice: Boolean(m.isNotice),
    replyTo: m.replyTo
      ? {
          id: m.replyTo.id,
          senderName:
            m.replyTo.sender?.name?.trim() ||
            (m.replyTo.sender?.role === 'ADMIN' || m.replyTo.sender?.role === 'TEACHER'
              ? 'Admin'
              : 'Student'),
          message: m.replyTo.message,
          isNotice: Boolean(m.replyTo.isNotice),
        }
      : null,
    createdAt: m.createdAt instanceof Date ? m.createdAt.toISOString() : m.createdAt,
    expiresAt: m.expiresAt instanceof Date ? m.expiresAt.toISOString() : m.expiresAt,
  };
}

export async function loadChatWorkspaceData(params: {
  userId: string;
  isAdmin: boolean;
  requestedRoom?: string | null;
}): Promise<{
  activeRoomId: string;
  rooms: ChatRoomSummary[];
  messages: ChatMessageDTO[];
  forbidden?: boolean;
}> {
  const { userId, isAdmin, requestedRoom } = params;

  await purgeExpiredChatsAndNotifications();

  const now = new Date();
  let allowedBatches: Array<{ id: string; name: string; code: string; mode: string }> = [];
  let isEnrolledStudent = false;

  if (isAdmin) {
    allowedBatches = await prisma.batch.findMany({
      where: { isActive: true },
      select: { id: true, name: true, code: true, mode: true },
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    });
  } else if (userId) {
    const access = await getStudentAccessContext(userId);
    isEnrolledStudent = access.isEnrolledStudent;
    if (access.isEnrolledStudent && access.batchIds.length > 0) {
      allowedBatches = await prisma.batch.findMany({
        where: { id: { in: access.batchIds }, isActive: true },
        select: { id: true, name: true, code: true, mode: true },
        orderBy: [{ category: 'asc' }, { name: 'asc' }],
      });
    }
  }

  const allowedBatchIdSet = new Set(allowedBatches.map((b) => b.id));
  if (requestedRoom && requestedRoom !== 'GENERAL' && !allowedBatchIdSet.has(requestedRoom)) {
    return {
      activeRoomId: 'GENERAL',
      rooms: [],
      messages: [],
      forbidden: true,
    };
  }

  const activeRoomId =
    requestedRoom || (isAdmin ? 'GENERAL' : allowedBatches[0]?.id || 'GENERAL');

  const [generalStats, batchStats, rawMessages] = await Promise.all([
    prisma.batchChatMessage.aggregate({
      where: { batchId: null, expiresAt: { gt: now } },
      _count: { _all: true },
      _max: { createdAt: true },
    }),
    allowedBatches.length > 0
      ? prisma.batchChatMessage.groupBy({
          by: ['batchId'],
          where: {
            batchId: { in: allowedBatches.map((b) => b.id) },
            expiresAt: { gt: now },
          },
          _count: { _all: true },
          _max: { createdAt: true },
        })
      : Promise.resolve([]),
    prisma.batchChatMessage.findMany({
      where: {
        batchId: activeRoomId === 'GENERAL' ? null : activeRoomId,
        expiresAt: { gt: now },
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
      orderBy: { createdAt: 'asc' },
      take: 150,
    }),
  ]);

  const statsByBatchId = new Map<string, { count: number; lastAt: string | null }>();
  for (const row of batchStats) {
    if (!row.batchId) continue;
    statsByBatchId.set(row.batchId, {
      count: row._count._all,
      lastAt: row._max.createdAt ? row._max.createdAt.toISOString() : null,
    });
  }

  const rooms: ChatRoomSummary[] = [
    ...allowedBatches.map((b) => {
      const st = statsByBatchId.get(b.id);
      return {
        id: b.id,
        name: b.name,
        code: b.code,
        mode: b.mode,
        isGeneral: false,
        canSend: isAdmin || isEnrolledStudent,
        messageCount: st?.count || 0,
        lastMessageAt: st?.lastAt || null,
      };
    }),
    {
      id: 'GENERAL',
      name: 'General Notices (All Batches)',
      code: null,
      mode: null,
      isGeneral: true,
      canSend: isAdmin,
      messageCount: generalStats._count._all,
      lastMessageAt: generalStats._max.createdAt
        ? generalStats._max.createdAt.toISOString()
        : null,
    },
  ];

  if (isAdmin) {
    const general = rooms.pop()!;
    rooms.unshift(general);
  }

  return {
    activeRoomId,
    rooms,
    messages: rawMessages.map(serializeChatMessage),
  };
}
