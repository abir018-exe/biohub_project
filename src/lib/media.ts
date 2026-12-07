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

/**
 * Builds a Prisma `where` clause for published study content visible to a student
 * based on their active batch enrollments, preferredBatchId, and academicCategory.
 */
export async function getStudentContentWhere(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      academicCategory: true,
      preferredBatchId: true,
      enrollments: {
        where: { isActive: true },
        select: {
          batchId: true,
          batch: { select: { category: true } },
        },
      },
    },
  });

  const batchIds = Array.from(
    new Set([
      ...(user?.enrollments.map((e) => e.batchId) || []),
      ...(user?.preferredBatchId ? [user.preferredBatchId] : []),
    ])
  );

  const categories = Array.from(
    new Set([
      ...(user?.academicCategory ? [user.academicCategory] : []),
      ...(user?.enrollments.map((e) => e.batch?.category).filter(Boolean) as any[]),
    ])
  );

  // Anything published with batchId = null ("All Students / All Batches") is visible to all students.
  // Batch-specific items are visible to students enrolled in (or assigned to) that batch,
  // or matching the student's academic category when the student isn't assigned to any batch yet.
  const orConditions: any[] = [{ batchId: null }];
  if (batchIds.length > 0) {
    orConditions.push({ batchId: { in: batchIds } });
  } else if (categories.length > 0) {
    orConditions.push({ category: { in: categories } });
  }

  return {
    isPublished: true,
    OR: orConditions,
  };
}

/**
 * Builds audience filters for Notification & Announcement queries for a student.
 */
export async function getStudentAudienceContext(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      preferredBatchId: true,
      enrollments: { where: { isActive: true }, select: { batchId: true } },
    },
  });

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
