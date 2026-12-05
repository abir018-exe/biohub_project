import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding BioHub courses and batches...');

  // Create default course
  const course = await prisma.course.upsert({
    where: { slug: 'class-11-biology-neet-foundation' },
    update: {},
    create: {
      name: 'Class 11 Biology - NEET Foundation',
      slug: 'class-11-biology-neet-foundation',
      category: 'CLASS_11',
      description: 'Complete Class 11 Biology syllabus with NEET-oriented approach',
      duration: '1 year',
      totalChapters: 22,
      isActive: true,
      featured: true,
      price: 25000,
    },
  });
  console.log('✅ Ensured course:', course.name);

  // Create default batch linked to the course
  const batch = await prisma.batch.upsert({
    where: { code: 'BIO-11-ONLINE-2026' },
    update: { courseId: course.id },
    create: {
      name: 'Class 11 Biology - Online Batch',
      code: 'BIO-11-ONLINE-2026',
      category: 'CLASS_11',
      mode: 'ONLINE',
      description: 'Comprehensive Class 11 Biology preparation for NEET foundation',
      isActive: true,
      capacity: 50,
      fee: 25000,
      installments: 2,
      courseId: course.id,
    },
  });
  console.log('✅ Ensured batch:', batch.code);

  // Optionally create an Admin account only when explicitly supplied via environment variables
  const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD?.trim();
  const adminName = process.env.SEED_ADMIN_NAME?.trim() || 'Institute Admin';

  if (adminEmail && adminPassword) {
    const hashedPassword = await bcrypt.hash(adminPassword, 12);
    await prisma.user.upsert({
      where: { email: adminEmail },
      update: {},
      create: {
        email: adminEmail,
        name: adminName,
        password: hashedPassword,
        role: 'ADMIN',
        isApproved: true,
        isActive: true,
      },
    });
    console.log('✅ Ensured admin user:', adminEmail);
  }

  console.log('🎉 Seeding completed (no demo users seeded).');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
