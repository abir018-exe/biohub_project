import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { serializeAttendance } from '@/lib/admin-helpers';

async function checkAdmin() {
  const session = await getServerSession(authOptions);
  const user = session?.user as any;
  if (!user || (user.role !== 'ADMIN' && user.role !== 'TEACHER')) {
    return null;
  }
  return user;
}

export async function GET() {
  const admin = await checkAdmin();
  if (!admin) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });

  const attendances = await prisma.attendance.findMany({
    include: {
      user: { select: { id: true, name: true, email: true } },
      batch: { select: { id: true, name: true } },
      markedBy: { select: { id: true, name: true } },
    },
    orderBy: { date: 'desc' },
    take: 300,
  });

  return NextResponse.json(attendances.map(serializeAttendance));
}

export async function POST(req: Request) {
  const admin = await checkAdmin();
  if (!admin) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });

  try {
    const body = await req.json();
    const dateStr: string = body.date || new Date().toISOString().slice(0, 10);
    const dayStart = new Date(`${dateStr.slice(0, 10)}T00:00:00.000Z`);
    const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);
    const batchId: string | null = body.batchId || null;

    const entries: Array<{ userId: string; status: string; note?: string }> = Array.isArray(body.records)
      ? body.records
      : body.userId
      ? [{ userId: body.userId, status: body.status || 'PRESENT', note: body.note }]
      : [];

    if (entries.length === 0) {
      return NextResponse.json({ message: 'No attendance records provided' }, { status: 400 });
    }

    let savedCount = 0;
    for (const entry of entries) {
      if (!entry.userId || !entry.status) continue;
      const validStatus = ['PRESENT', 'ABSENT', 'LATE', 'EXCUSED'].includes(entry.status)
        ? (entry.status as 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED')
        : 'PRESENT';

      const existing = await prisma.attendance.findFirst({
        where: {
          userId: entry.userId,
          batchId,
          date: { gte: dayStart, lt: dayEnd },
        },
      });

      if (existing) {
        await prisma.attendance.update({
          where: { id: existing.id },
          data: {
            status: validStatus,
            note: entry.note?.trim() || null,
            markedById: admin.id,
          },
        });
      } else {
        await prisma.attendance.create({
          data: {
            userId: entry.userId,
            batchId,
            date: dayStart,
            status: validStatus,
            note: entry.note?.trim() || null,
            markedById: admin.id,
          },
        });
      }

      if (validStatus === 'ABSENT') {
        await prisma.notification.create({
          data: {
            userId: entry.userId,
            title: `Attendance Marked Absent (${dateStr.slice(0, 10)})`,
            message: entry.note?.trim() || 'You were marked absent for class on this date.',
            type: 'WARNING',
            link: '/dashboard/student/attendance',
          },
        });
      }
      savedCount++;
    }

    return NextResponse.json({ success: true, count: savedCount }, { status: 201 });
  } catch (error: any) {
    console.error('Admin attendance POST error:', error);
    return NextResponse.json({ message: error?.message || 'Failed to save attendance' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const admin = await checkAdmin();
  if (!admin) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });

  try {
    const { id, status, note } = await req.json();
    if (!id || !status) {
      return NextResponse.json({ message: 'Missing id or status' }, { status: 400 });
    }

    await prisma.attendance.update({
      where: { id },
      data: {
        status,
        note: note !== undefined ? note?.trim() || null : undefined,
        markedById: admin.id,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Admin attendance PATCH error:', error);
    return NextResponse.json({ message: error?.message || 'Failed to update attendance' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const admin = await checkAdmin();
  if (!admin) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ message: 'Missing id' }, { status: 400 });

    await prisma.attendance.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Admin attendance DELETE error:', error);
    return NextResponse.json({ message: error?.message || 'Failed to delete record' }, { status: 500 });
  }
}
