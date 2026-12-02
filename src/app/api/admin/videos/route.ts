import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const user = session?.user as any;
  if (!user || (user.role !== 'ADMIN' && user.role !== 'TEACHER')) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { title, description, videoUrl, duration, category, batchId, isPublished = true } = body;

    if (!title || !videoUrl || !category) {
      return NextResponse.json({ message: 'Title, video URL, and category are required' }, { status: 400 });
    }

    const video = await prisma.video.create({
      data: {
        title,
        description,
        videoUrl,
        duration: duration ? Number(duration) : null,
        category,
        batchId: batchId || null,
        isPublished,
        uploadedById: user.id,
      },
      include: { batch: true },
    });

    return NextResponse.json({ success: true, video }, { status: 201 });
  } catch (error) {
    console.error('Create Video error:', error);
    return NextResponse.json({ message: 'Failed to save video' }, { status: 500 });
  }
}
