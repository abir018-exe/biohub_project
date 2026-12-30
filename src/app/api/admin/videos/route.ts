import { NextResponse } from 'next/server';
import { getPortalSession } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { validateYouTubeUrl } from '@/lib/media';

async function checkAdmin() {
  const session = await getPortalSession('admin');
  const user = session?.user as any;
  if (!user || (user.role !== 'ADMIN' && user.role !== 'TEACHER')) {
    return null;
  }
  return user;
}

export async function POST(req: Request) {
  const user = await checkAdmin();
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { title, description, videoUrl, duration, category, batchId, isPublished = true } = body;

    if (!title || !videoUrl || !category || !batchId) {
      return NextResponse.json(
        { message: 'Title, YouTube link, category, and target batch are required' },
        { status: 400 }
      );
    }

    const yt = validateYouTubeUrl(String(videoUrl));
    if (!yt) {
      return NextResponse.json(
        { message: 'Please enter a valid YouTube video URL (e.g. https://www.youtube.com/watch?v=... or https://youtu.be/...)' },
        { status: 400 }
      );
    }

    const video = await prisma.video.create({
      data: {
        title: String(title).trim(),
        description: description ? String(description).trim() : null,
        videoUrl: yt.url,
        thumbnailUrl: yt.thumbnailUrl,
        duration: duration ? Number(duration) : null,
        category,
        batchId: batchId || null,
        isPublished: Boolean(isPublished),
        uploadedById: user.id,
      },
      include: { batch: true, chapter: true },
    });

    if (isPublished) {
      await prisma.notification.create({
        data: {
          batchId: batchId || null,
          title: `New Video Lecture: ${video.title}`,
          message: video.description || 'A new video lecture has been added to Video Lectures.',
          type: 'INFO',
          link: `/dashboard/student/videos/${video.id}`,
        },
      });
    }

    return NextResponse.json({ success: true, video }, { status: 201 });
  } catch (error) {
    console.error('Create Video error:', error);
    return NextResponse.json({ message: 'Failed to save video' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const user = await checkAdmin();
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { id, title, description, videoUrl, duration, category, batchId, isPublished } = body;

    if (!id || !title || !videoUrl || !category || !batchId) {
      return NextResponse.json(
        { message: 'ID, title, YouTube link, category, and target batch are required' },
        { status: 400 }
      );
    }

    const yt = validateYouTubeUrl(String(videoUrl));
    if (!yt) {
      return NextResponse.json(
        { message: 'Please enter a valid YouTube video URL (e.g. https://www.youtube.com/watch?v=... or https://youtu.be/...)' },
        { status: 400 }
      );
    }

    const video = await prisma.video.update({
      where: { id },
      data: {
        title: String(title).trim(),
        description: description ? String(description).trim() : null,
        videoUrl: yt.url,
        thumbnailUrl: yt.thumbnailUrl,
        duration: duration ? Number(duration) : null,
        category,
        batchId: String(batchId),
        ...(typeof isPublished === 'boolean' ? { isPublished } : {}),
      },
      include: { batch: true, chapter: true },
    });

    return NextResponse.json({ success: true, video });
  } catch (error) {
    console.error('Update Video error:', error);
    return NextResponse.json({ message: 'Failed to update video' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const user = await checkAdmin();
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id } = await req.json();
    if (!id) {
      return NextResponse.json({ message: 'Video ID is required' }, { status: 400 });
    }
    await prisma.video.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete Video error:', error);
    return NextResponse.json({ message: 'Failed to delete video' }, { status: 500 });
  }
}
