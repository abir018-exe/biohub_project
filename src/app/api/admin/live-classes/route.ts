import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { validateGoogleMeetUrl } from '@/lib/media';

async function checkAdmin() {
  const session = await getServerSession(authOptions);
  const user = session?.user as any;
  if (!user || (user.role !== 'ADMIN' && user.role !== 'TEACHER')) {
    return null;
  }
  return user;
}

function serializeLiveClass(cls: any) {
  return {
    id: cls.id,
    title: cls.title,
    description: cls.description,
    scheduledAt: cls.scheduledAt instanceof Date ? cls.scheduledAt.toISOString() : cls.scheduledAt,
    duration: cls.duration ?? 60,
    meetingLink: cls.meetingLink,
    category: cls.category,
    batchId: cls.batchId,
    isOnline: cls.isOnline,
    location: cls.location,
    isPublished: cls.isPublished,
    batch: cls.batch ? { id: cls.batch.id, name: cls.batch.name, code: cls.batch.code } : null,
  };
}

export async function GET() {
  const admin = await checkAdmin();
  if (!admin) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const classes = await prisma.liveClass.findMany({
    include: { batch: true },
    orderBy: { scheduledAt: 'desc' },
  });

  return NextResponse.json(classes.map(serializeLiveClass));
}

export async function POST(req: Request) {
  const admin = await checkAdmin();
  if (!admin) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const {
      title,
      description,
      scheduledAt,
      duration = 60,
      meetingLink,
      category,
      batchId,
      isOnline = true,
      location,
      isPublished = true,
    } = body;

    if (!title || !scheduledAt || !category) {
      return NextResponse.json(
        { message: 'Title, scheduled date/time, and category are required' },
        { status: 400 }
      );
    }

    let validMeetLink: string | null = null;
    if (isOnline) {
      validMeetLink = validateGoogleMeetUrl(String(meetingLink || ''));
      if (!validMeetLink) {
        return NextResponse.json(
          { message: 'Please enter a valid Google Meet link (e.g. https://meet.google.com/xxx-yyyy-zzz)' },
          { status: 400 }
        );
      }
    }

    let courseId: string | null = null;
    if (batchId) {
      const batch = await prisma.batch.findUnique({
        where: { id: batchId },
        select: { courseId: true },
      });
      courseId = batch?.courseId || null;
    }

    const created = await prisma.liveClass.create({
      data: {
        title: String(title).trim(),
        description: description ? String(description).trim() : null,
        scheduledAt: new Date(scheduledAt),
        duration: duration ? Number(duration) : 60,
        meetingLink: validMeetLink,
        category,
        batchId: batchId || null,
        courseId,
        isOnline: Boolean(isOnline),
        location: !isOnline && location ? String(location).trim() : null,
        isPublished: Boolean(isPublished),
        createdById: admin.id,
      },
      include: { batch: true },
    });

    if (isPublished) {
      await prisma.notification.create({
        data: {
          batchId: batchId || null,
          title: `Live Class Scheduled: ${created.title}`,
          message: `${
            isOnline ? 'Google Meet session' : 'Classroom session'
          } scheduled for ${new Date(created.scheduledAt).toLocaleString('en-IN')}.`,
          type: 'INFO',
          link: '/dashboard/student/live-classes',
        },
      });
    }

    return NextResponse.json({ success: true, liveClass: serializeLiveClass(created) }, { status: 201 });
  } catch (error) {
    console.error('Schedule live class error:', error);
    return NextResponse.json({ message: 'Failed to schedule live class' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const admin = await checkAdmin();
  if (!admin) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const {
      id,
      title,
      description,
      scheduledAt,
      duration,
      meetingLink,
      category,
      batchId,
      isOnline,
      location,
      isPublished,
    } = body;

    if (!id) {
      return NextResponse.json({ message: 'Class ID is required' }, { status: 400 });
    }

    let validMeetLink: string | null | undefined = undefined;
    if (isOnline === true) {
      validMeetLink = validateGoogleMeetUrl(String(meetingLink || ''));
      if (!validMeetLink) {
        return NextResponse.json(
          { message: 'Please enter a valid Google Meet link (e.g. https://meet.google.com/xxx-yyyy-zzz)' },
          { status: 400 }
        );
      }
    } else if (isOnline === false) {
      validMeetLink = null;
    }

    const updated = await prisma.liveClass.update({
      where: { id },
      data: {
        title: title !== undefined ? String(title).trim() : undefined,
        description: description !== undefined ? (description ? String(description).trim() : null) : undefined,
        scheduledAt: scheduledAt ? new Date(scheduledAt) : undefined,
        duration: duration !== undefined ? Number(duration) : undefined,
        meetingLink: validMeetLink,
        category: category || undefined,
        batchId: batchId !== undefined ? batchId || null : undefined,
        isOnline: typeof isOnline === 'boolean' ? isOnline : undefined,
        location: location !== undefined ? (location ? String(location).trim() : null) : undefined,
        isPublished: typeof isPublished === 'boolean' ? isPublished : undefined,
      },
      include: { batch: true },
    });

    return NextResponse.json({ success: true, liveClass: serializeLiveClass(updated) });
  } catch (error) {
    console.error('Update live class error:', error);
    return NextResponse.json({ message: 'Failed to update live class' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const admin = await checkAdmin();
  if (!admin) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id } = await req.json();
    if (!id) {
      return NextResponse.json({ message: 'Class ID is required' }, { status: 400 });
    }
    await prisma.liveClass.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete live class error:', error);
    return NextResponse.json({ message: 'Failed to delete live class' }, { status: 500 });
  }
}
