import { cache } from 'react';
import { prisma } from '@/lib/db';

/**
 * Normalizes a URL string and ensures it uses http/https.
 */
function parseHttpUrl(raw: string): URL | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const url = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    return url;
  } catch {
    return null;
  }
}

/**
 * Validates a Google Meet URL (meet.google.com).
 */
export function validateGoogleMeetUrl(raw: string): string | null {
  const url = parseHttpUrl(raw);
  if (!url) return null;
  const host = url.hostname.toLowerCase();
  if (host === 'meet.google.com' || host.endsWith('.meet.google.com')) {
    return url.toString();
  }
  return null;
}

/**
 * Validates a Google Drive / Docs / Slides / Sheets URL.
 */
export function validateGoogleDriveUrl(raw: string): string | null {
  const url = parseHttpUrl(raw);
  if (!url) return null;
  const host = url.hostname.toLowerCase();
  if (host === 'drive.google.com' || host === 'docs.google.com') {
    return url.toString();
  }
  return null;
}

/**
 * Converts a Google Drive, Docs, Slides, or Sheets URL into an embeddable preview URL.
 */
export function getGoogleDriveEmbedUrl(raw: string): string | null {
  const url = parseHttpUrl(raw);
  if (!url) return null;
  const host = url.hostname.toLowerCase().replace(/^www\./, '');

  if (host === 'drive.google.com') {
    const fileMatch = url.pathname.match(/\/file\/d\/([^/]+)/);
    if (fileMatch?.[1]) {
      return `https://drive.google.com/file/d/${fileMatch[1]}/preview`;
    }
    const folderMatch = url.pathname.match(/\/drive\/folders\/([^/]+)/);
    if (folderMatch?.[1]) {
      return `https://drive.google.com/embeddedfolderview?id=${folderMatch[1]}#list`;
    }
    const queryId = url.searchParams.get('id');
    if (queryId) {
      return `https://drive.google.com/file/d/${queryId}/preview`;
    }
  }

  if (host === 'docs.google.com') {
    const presentationMatch = url.pathname.match(/\/presentation\/d\/([^/]+)/);
    if (presentationMatch?.[1]) {
      return `https://docs.google.com/presentation/d/${presentationMatch[1]}/preview`;
    }
    const docMatch = url.pathname.match(/\/document\/d\/([^/]+)/);
    if (docMatch?.[1]) {
      return `https://docs.google.com/document/d/${docMatch[1]}/preview`;
    }
    const sheetMatch = url.pathname.match(/\/spreadsheets\/d\/([^/]+)/);
    if (sheetMatch?.[1]) {
      return `https://docs.google.com/spreadsheets/d/${sheetMatch[1]}/preview`;
    }
  }

  return url.toString();
}

/**
 * Extracts a YouTube video ID from standard watch, youtu.be, shorts, live, or embed URLs.
 */
export function getYouTubeVideoId(raw: string): string | null {
  const url = parseHttpUrl(raw);
  if (!url) return null;
  const host = url.hostname.toLowerCase().replace(/^www\./, '').replace(/^m\./, '');

  let candidate: string | null = null;

  if (host === 'youtu.be') {
    candidate = url.pathname.split('/').filter(Boolean)[0] || null;
  } else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    if (url.pathname === '/watch') {
      candidate = url.searchParams.get('v');
    } else {
      const segments = url.pathname.split('/').filter(Boolean);
      if (segments[0] === 'embed' || segments[0] === 'shorts' || segments[0] === 'live' || segments[0] === 'v') {
        candidate = segments[1] || null;
      }
    }
  }

  if (candidate && /^[a-zA-Z0-9_-]{11}$/.test(candidate)) {
    return candidate;
  }
  return null;
}

export function validateYouTubeUrl(raw: string): { url: string; videoId: string; thumbnailUrl: string } | null {
  const videoId = getYouTubeVideoId(raw);
  if (!videoId) return null;
  return {
    url: `https://www.youtube.com/watch?v=${videoId}`,
    videoId,
    thumbnailUrl: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
  };
}

export function getYouTubeEmbedUrl(raw: string): string | null {
  const videoId = getYouTubeVideoId(raw);
  return videoId ? `https://www.youtube.com/embed/${videoId}` : null;
}

const getStudentUserScope = cache(async (userId: string) => {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      isApproved: true,
      isActive: true,
      academicCategory: true,
      preferredBatchId: true,
      enrollments: {
        where: { isActive: true },
        select: {
          batchId: true,
          batch: { select: { id: true, name: true, category: true } },
        },
      },
    },
  });
});

/**
 * Resolves whether a signed-in account is an active, approved batch-enrolled student
 * and returns the list of batch IDs they are enrolled in.
 */
export async function getStudentAccessContext(userId: string) {
  const user = await getStudentUserScope(userId);

  const batchIds = Array.from(
    new Set([
      ...(user?.enrollments.map((e) => e.batchId) || []),
      ...(user?.preferredBatchId ? [user.preferredBatchId] : []),
    ])
  );

  const isEnrolledStudent = Boolean(user?.isActive && user?.isApproved && batchIds.length > 0);

  return {
    isEnrolledStudent,
    isApproved: Boolean(user?.isApproved),
    isActive: Boolean(user?.isActive),
    hasBatch: batchIds.length > 0,
    batchIds,
  };
}

/**
 * Checks whether a student/user can access a specific video or mock test.
 * Published demo items are accessible to any signed-in student/user; batch-specific
 * items require active, approved enrollment in that matching batch.
 */
export async function canStudentAccessBatch(
  userId: string | null | undefined,
  contentBatchId: string | null | undefined,
  isDemo = false
): Promise<boolean> {
  if (!userId) return false;
  if (isDemo) return true;
  if (!contentBatchId) return false;
  const access = await getStudentAccessContext(userId);
  return access.isEnrolledStudent && access.batchIds.includes(contentBatchId);
}

/**
 * Builds a strict Prisma `where` clause so ONLY batch-enrolled students can see
 * published content assigned specifically to their enrolled batch(es).
 * Normal signed-in users without a batch receive zero records.
 */
export async function getStudentContentWhere(userId: string) {
  const access = await getStudentAccessContext(userId);

  if (!access.isEnrolledStudent || access.batchIds.length === 0) {
    return { id: '__NO_BATCH_ACCESS__' };
  }

  return {
    isPublished: true,
    batchId: { in: access.batchIds },
  };
}

/**
 * Builds audience filters for Notification & Announcement queries for a student.
 */
export async function getStudentAudienceContext(userId: string) {
  const user = await getStudentUserScope(userId);

  const batchIds = Array.from(
    new Set([
      ...(user?.preferredBatchId ? [user.preferredBatchId] : []),
      ...(user?.enrollments.map((e) => e.batchId) || []),
    ])
  );

  const notificationOr: any[] = [{ userId: null, batchId: null }, { userId }];
  if (batchIds.length > 0) {
    notificationOr.push({ batchId: { in: batchIds }, userId: null });
  }

  const announcementOr: any[] = [{ batchId: null }];
  if (batchIds.length > 0) {
    announcementOr.push({ batchId: { in: batchIds } });
  }

  return { batchIds, notificationOr, announcementOr };
}
