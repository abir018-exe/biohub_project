import { prisma } from '@/lib/db';
import { NotesClient } from './notes-client';

export const dynamic = 'force-dynamic';

export default async function AdminNotesPage() {
  const [notes, batches] = await Promise.all([
    prisma.note.findMany({
      include: { batch: true, chapter: true },
      orderBy: { uploadDate: 'desc' },
    }),
    prisma.batch.findMany({
      where: { isActive: true },
      select: { id: true, name: true, code: true },
      orderBy: { name: 'asc' },
    }),
  ]);

  const serializedNotes = notes.map((n) => ({
    id: n.id,
    title: n.title,
    description: n.description,
    fileUrl: n.fileUrl,
    category: n.category,
    uploadDate: n.uploadDate.toISOString(),
    isPublished: n.isPublished,
    batch: n.batch ? { name: n.batch.name } : null,
    chapter: n.chapter ? { name: n.chapter.name } : null,
  }));

  return <NotesClient initialNotes={serializedNotes} batches={batches} />;
}
