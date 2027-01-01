import { prisma } from '@/lib/db';
import { ADMIN_USER_LIST_INCLUDE, serializeAdminStudent } from '@/lib/admin-helpers';
import { UsersClient } from './users-client';

export const dynamic = 'force-dynamic';

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams?: { filter?: string };
}) {
  const [users, batches] = await Promise.all([
    prisma.user.findMany({
      where: { role: 'STUDENT' },
      orderBy: { createdAt: 'desc' },
      include: ADMIN_USER_LIST_INCLUDE,
    }),
    prisma.batch.findMany({
      where: { isActive: true },
      select: { id: true, name: true, code: true, mode: true, fee: true },
      orderBy: { name: 'asc' },
    }),
  ]);

  const serializedUsers = users.map(serializeAdminStudent);
  const serializedBatches = batches.map((b) => ({
    id: b.id,
    name: b.name,
    code: b.code,
    mode: b.mode,
    fee: b.fee ? Number(b.fee) : null,
  }));

  return (
    <UsersClient
      initialUsers={serializedUsers}
      batches={serializedBatches}
      initialFilter={searchParams?.filter === 'pending' ? 'PENDING' : 'ALL'}
    />
  );
}
