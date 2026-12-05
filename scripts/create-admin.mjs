import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const [, , emailArg, passwordArg, ...nameParts] = process.argv;
  const email = (emailArg || process.env.ADMIN_EMAIL || '').trim();
  const password = (passwordArg || process.env.ADMIN_PASSWORD || '').trim();
  const name = (nameParts.join(' ') || process.env.ADMIN_NAME || 'Institute Admin').trim();

  if (!email || !password) {
    console.error('Usage: node scripts/create-admin.mjs <email> <password> "<Full Name>"');
    process.exit(1);
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  const user = await prisma.user.upsert({
    where: { email },
    update: {
      name,
      password: hashedPassword,
      role: 'ADMIN',
      isApproved: true,
      isActive: true,
    },
    create: {
      email,
      name,
      password: hashedPassword,
      role: 'ADMIN',
      isApproved: true,
      isActive: true,
    },
  });

  console.log(`Admin account ready: ${user.email} (id: ${user.id})`);
}

main()
  .catch((err) => {
    console.error('Failed to create admin user:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
