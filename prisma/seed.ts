import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Hash password
  const hashedPassword = await bcrypt.hash('demo123', 12);

  // Create demo student
  const student = await prisma.user.upsert({
    where: { email: 'student@demo.com' },
    update: {},
    create: {
      email: 'student@demo.com',
      name: 'Demo Student',
      password: hashedPassword,
      role: 'STUDENT',
      isApproved: true,
      isActive: true,
      academicCategory: 'CLASS_11',
      preferredMode: 'ONLINE',
      phone: '+91 98765 43210',
    },
  });
  console.log('✅ Created demo student:', student.email);

  // Create demo admin
  const admin = await prisma.user.upsert({
    where: { email: 'admin@demo.com' },
    update: {},
    create: {
      email: 'admin@demo.com',
      name: 'Demo Admin',
      password: hashedPassword,
      role: 'ADMIN',
      isApproved: true,
      isActive: true,
    },
  });
  console.log('✅ Created demo admin:', admin.email);

  // Create demo teacher
  const teacher = await prisma.user.upsert({
    where: { email: 'teacher@demo.com' },
    update: {},
    create: {
      email: 'teacher@demo.com',
      name: 'Dr. Biology Expert',
      password: hashedPassword,
      role: 'TEACHER',
      isApproved: true,
      isActive: true,
    },
  });
  console.log('✅ Created demo teacher:', teacher.email);

  // Create a demo batch
  const batch = await prisma.batch.upsert({
    where: { code: 'BIO-11-ONLINE-2024' },
    update: {},
    create: {
      name: 'Class 11 Biology - Online Batch 2024',
      code: 'BIO-11-ONLINE-2024',
      category: 'CLASS_11',
      mode: 'ONLINE',
      description: 'Comprehensive Class 11 Biology preparation for NEET foundation',
      isActive: true,
      capacity: 50,
      fee: 25000,
      installments: 2,
    },
  });
  console.log('✅ Created demo batch:', batch.code);

  // Create a demo course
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
  console.log('✅ Created demo course:', course.name);

  // Enroll demo student in batch
  await prisma.enrollment.upsert({
    where: { userId_batchId: { userId: student.id, batchId: batch.id } },
    update: {},
    create: {
      userId: student.id,
      batchId: batch.id,
      courseId: course.id,
      isActive: true,
    },
  });
  console.log('✅ Enrolled student in batch');

  console.log('🎉 Seeding completed!');
  console.log('');
  console.log('📋 Demo Credentials:');
  console.log('  Student: student@demo.com / demo123');
  console.log('  Teacher: teacher@demo.com / demo123');
  console.log('  Admin:   admin@demo.com / demo123');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });