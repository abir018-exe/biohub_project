import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getPortalSession } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { validateGoogleDriveUrl } from '@/lib/media';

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
    const { title, description, fileUrl, category, batchId, isPublished = true, isDemo = false } = body;
    const demoFlag = Boolean(isDemo);

    if (!title || !fileUrl || !category || (!demoFlag && !batchId)) {
      return NextResponse.json(
        { message: 'Title, Google Drive link, category, and target batch (unless marked as Demo) are required' },
        { status: 400 }
      );
    }

    const validDriveUrl = validateGoogleDriveUrl(String(fileUrl));
    if (!validDriveUrl) {
      return NextResponse.json(
        { message: 'Please enter a valid Google Drive link (https://drive.google.com/... or https://docs.google.com/...)' },
        { status: 400 }
      );
    }

    const ppt = await prisma.ppt.create({
      data: {
        title: String(title).trim(),
        description: description ? String(description).trim() : null,
        fileUrl: validDriveUrl,
        fileKey: null,
        fileSize: null,
        category,
        batchId: batchId || null,
        isPublished: Boolean(isPublished),
        isDemo: demoFlag,
        uploadedById: user.id,
      },
      include: { batch: true, chapter: true },
    });

    revalidatePath('/dashboard/student/demo');
    revalidatePath('/dashboard/admin/demo');

    if (isPublished) {
      await prisma.notification.create({
        data: {
          batchId: batchId || null,
          title: `New PPT Uploaded: ${ppt.title}`,
          message: ppt.description || 'A new PowerPoint presentation is available in your PPT Library.',
          type: 'INFO',
          link: '/dashboard/student/ppts',
        },
      });
    }

    return NextResponse.json({ success: true, ppt }, { status: 201 });
  } catch (error) {
    console.error('Create PPT error:', error);
    return NextResponse.json({ message: 'Failed to save presentation' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const user = await checkAdmin();
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { id, title, description, fileUrl, category, batchId, isPublished, isDemo } = body;

    if (!id) {
      return NextResponse.json({ message: 'PPT ID is required' }, { status: 400 });
    }

    if (title === undefined && fileUrl === undefined) {
      const ppt = await prisma.ppt.update({
        where: { id },
        data: {
          ...(typeof isDemo === 'boolean' ? { isDemo } : {}),
          ...(typeof isPublished === 'boolean' ? { isPublished } : {}),
        },
        include: { batch: true, chapter: true },
      });
      revalidatePath('/dashboard/student/demo');
      revalidatePath('/dashboard/admin/demo');
      return NextResponse.json({ success: true, ppt });
    }

    const demoFlag = typeof isDemo === 'boolean' ? isDemo : false;
    if (!title || !fileUrl || !category || (!demoFlag && !batchId)) {
      return NextResponse.json(
        { message: 'ID, title, Google Drive link, category, and target batch (unless marked as Demo) are required' },
        { status: 400 }
      );
    }

    const validDriveUrl = validateGoogleDriveUrl(String(fileUrl));
    if (!validDriveUrl) {
      return NextResponse.json(
        { message: 'Please enter a valid Google Drive link (https://drive.google.com/... or https://docs.google.com/...)' },
        { status: 400 }
      );
    }

    const ppt = await prisma.ppt.update({
      where: { id },
      data: {
        title: String(title).trim(),
        description: description ? String(description).trim() : null,
        fileUrl: validDriveUrl,
        category,
        batchId: batchId ? String(batchId) : null,
        ...(typeof isPublished === 'boolean' ? { isPublished } : {}),
        ...(typeof isDemo === 'boolean' ? { isDemo } : {}),
      },
      include: { batch: true, chapter: true },
    });

    revalidatePath('/dashboard/student/demo');
    revalidatePath('/dashboard/admin/demo');
    return NextResponse.json({ success: true, ppt });
  } catch (error) {
    console.error('Update PPT error:', error);
    return NextResponse.json({ message: 'Failed to update presentation' }, { status: 500 });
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
      return NextResponse.json({ message: 'PPT ID is required' }, { status: 400 });
    }
    await prisma.ppt.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete PPT error:', error);
    return NextResponse.json({ message: 'Failed to delete presentation' }, { status: 500 });
  }
}
