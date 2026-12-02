import { prisma } from '@/lib/db';
import { NotesClient } from './notes-client';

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

  return <NotesClient initialNotes={notes as any} batches={batches} />;
}
