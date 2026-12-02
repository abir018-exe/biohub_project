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
    const { title, description, fileUrl, fileKey, fileSize, category, batchId, isPublished = true } = body;

    if (!title || !fileUrl || !category) {
      return NextResponse.json({ message: 'Title, file, and category are required' }, { status: 400 });
    }

    const ppt = await prisma.ppt.create({
      data: {
        title,
        description,
        fileUrl,
        fileKey,
        fileSize: fileSize ? Number(fileSize) : null,
        category,
        batchId: batchId || null,
        isPublished,
        uploadedById: user.id,
      },
      include: { batch: true },
    });

    return NextResponse.json({ success: true, ppt }, { status: 201 });
  } catch (error) {
    console.error('Create PPT error:', error);
    return NextResponse.json({ message: 'Failed to save presentation' }, { status: 500 });
  }
}
