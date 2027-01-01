import Link from 'next/link';
import { prisma } from '@/lib/db';
import {
  ArrowRight,
  Leaf,
  Microscope,
  Award,
  Users,
  BookOpen,
  Zap,
  ShieldCheck,
  GraduationCap,
  Target,
  Star,
  CheckCircle,
  Dna,
  Brain,
  Layers,
  TrendingUp,
  Medal,
  Video,
  Globe,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PublicNavbar, ContactInfoBar } from '@/components/public/navbar';
import { Footer } from '@/components/public/footer';
import {
  LeaderboardsSection,
  type PublicAnnualTopper,
  type PublicMockTestBatch,
  type PublicMockTestLeaderboard,
} from '@/components/public/LeaderboardsSection';
import {
  CellularLatticePattern,
  DnaHelixIllustration,
  CellOrganelleRings,
} from '@/components/ui/bio-decorations';

export const revalidate = 60;

const STATS = [
  { value: '10', label: 'Years of Excellence', icon: Award },
  { value: '500+', label: 'Students Mentored', icon: Users },
  { value: '4.7/5', label: 'Ratings', icon: Star },
  { value: '2', label: 'Learning Modes', icon: Layers },
];

const FEATURES = [
  {
    Icon: Video,
    title: 'Live & Recorded Classes',
    description: 'Interactive online sessions with recorded playback for revision anytime, anywhere.',
    color: 'primary',
  },
  {
    Icon: BookOpen,
    title: 'Chapter-wise Materials',
    description: 'Comprehensive PPTs, detailed notes, and video lectures organized by chapter.',
    color: 'accent',
  },
  {
    Icon: Zap,
    title: 'Mock Tests & Analytics',
    description: 'NEET-style practice tests with detailed performance analytics and rank tracking.',
    color: 'cyan',
  },
  {
    Icon: ShieldCheck,
    title: 'Personalized Mentorship',
    description: 'One-on-one doubt clearing, progress monitoring, and customized study plans.',
    color: 'primary',
  },
  {
    Icon: Award,
    title: 'Offline Classroom Batches',
    description: 'Traditional classroom learning with small batch sizes for individual attention.',
    color: 'accent',
  },
  {
    Icon: Globe,
    title: 'Online + Offline Flexibility',
    description: 'Choose your preferred mode or switch between online and offline seamlessly.',
    color: 'cyan',
  },
];

const COURSES = [
  {
    title: 'Class 9 & 10 Biology',
    description: 'Foundation Biology for school examinations with chapter-wise notes, PPTs and tests.',
    category: 'School',
    features: ['NCERT-aligned chapters', 'School exam preparation', 'Chapter tests', 'Monthly PTM'],
    price: '₹15,000/year',
    popular: false,
    icon: BookOpen,
  },
  {
    title: 'Class 11 Biology',
    description: 'In-depth Class 11 Biology for school and NEET foundation preparation.',
    category: 'School',
    features: ['Botany & Zoology', 'NCERT-focused', 'Chapter-wise MCQs', 'Practical guidance'],
    price: '₹25,000/year',
    popular: true,
    icon: Dna,
  },
  {
    title: 'NEET Target Biology',
    description: 'Comprehensive NEET preparation with mock tests, MCQ practice and rank tracking.',
    category: 'NEET',
    features: ['Full NEET syllabus', 'Timed mock tests', 'Negative marking', 'All India rank'],
    price: '₹45,000/year',
    popular: false,
    icon: Target,
  },
];

const STEPS = [
  {
    step: '01',
    icon: Brain,
    title: 'Concept Clarity',
    desc: 'Deep dive into fundamentals with visual learning & real-world applications',
    color: 'primary',
  },
  {
    step: '02',
    icon: BookOpen,
    title: 'Structured Practice',
    desc: 'Chapter-wise exercises, DPPs, and progressive difficulty levels',
    color: 'accent',
  },
  {
    step: '03',
    icon: TrendingUp,
    title: 'Smart Assessment',
    desc: 'AI-powered analytics, weak area identification & personalized feedback',
    color: 'cyan',
  },
  {
    step: '04',
    icon: GraduationCap,
    title: 'Exam Readiness',
    desc: 'Full-length mocks, time management strategies & rank optimization',
    color: 'primary',
  },
];

const TRUST_BADGES = [
  { icon: BookOpen, text: 'Lifetime access', desc: 'All materials forever' },
  { icon: Medal, text: 'Completion certificate', desc: 'Verified credential' },
  { icon: GraduationCap, text: 'Student network', desc: 'Peer study community' },
  { icon: Users, text: 'Alumni network', desc: 'Connect with achievers' },
];

function formatAcademicCategoryLabel(category: string) {
  const labels: Record<string, string> = {
    CLASS_9: 'Class 9',
    CLASS_10: 'Class 10',
    CLASS_11: 'Class 11',
    CLASS_12: 'Class 12',
    NEET_FOUNDATION: 'NEET Foundation',
    NEET_DROPPER: 'NEET Dropper',
    NEET_TARGET: 'NEET Target',
    JENPAS_UG: 'JENPAS UG',
    BSC_ZOOLOGY: 'B. Sc. Zoology',
    NEET: 'NEET',
    CUET: 'CUET',
    JENPUS: 'JENPUS',
    GRADUATION: 'Graduation',
  };
  return labels[category] || category.replace(/_/g, ' ');
}

export default async function HomePage() {
  let annualToppers: PublicAnnualTopper[] = [];
  let mockTestLeaderboards: PublicMockTestLeaderboard[] = [];
  let mockTestBatches: PublicMockTestBatch[] = [];

  try {
    const [toppersRows, activeBatches, recentPublishedTests] = await Promise.all([
      prisma.annualTopper.findMany({
        where: {
          isPublished: true,
          classLevel: { in: ['CLASS_9', 'CLASS_10', 'CLASS_11', 'CLASS_12'] },
        },
        orderBy: [{ classLevel: 'asc' }, { rank: 'asc' }, { updatedAt: 'desc' }],
        take: 32,
      }),
      prisma.batch.findMany({
        where: { isActive: true },
        select: {
          id: true,
          name: true,
          category: true,
        },
        orderBy: [{ category: 'asc' }, { name: 'asc' }],
      }),
      prisma.mockTest.findMany({
        where: {
          isPublished: true,
          attempts: { some: { submittedAt: { not: null } } },
        },
        include: {
          batch: {
            select: {
              id: true,
              name: true,
              category: true,
            },
          },
          attempts: {
            where: { submittedAt: { not: null } },
            include: {
              user: {
                select: {
                  name: true,
                  image: true,
                  academicCategory: true,
                },
              },
            },
            orderBy: [{ score: 'desc' }, { timeTaken: 'asc' }, { submittedAt: 'asc' }],
            take: 6,
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
    ]);

    annualToppers = toppersRows.map((t) => ({
      id: t.id,
      studentName: t.studentName,
      classLevel: t.classLevel,
      academicYear: t.academicYear,
      rank: t.rank,
      score: t.score,
      schoolOrNote: t.schoolOrNote,
      photoUrl: t.photoUrl,
    }));

    mockTestBatches = activeBatches.map((b) => ({
      key: `batch:${b.id}`,
      name: b.name,
      category: b.category,
    }));

    // Keep up to 3 most recent published mock tests per batch/category so no single batch crowds out others
    const countsByGroup = new Map<string, number>();
    mockTestLeaderboards = recentPublishedTests
      .filter((test) => {
        const key = test.batch ? `batch:${test.batch.id}` : `cat:${test.category}`;
        const count = countsByGroup.get(key) || 0;
        if (count >= 3) return false;
        countsByGroup.set(key, count + 1);
        return true;
      })
      .map((test) => {
        const batchKey = test.batch ? `batch:${test.batch.id}` : `cat:${test.category}`;
        const batchName = test.batch
          ? test.batch.name
          : formatAcademicCategoryLabel(test.category);
        return {
          id: test.id,
          title: test.title,
          category: test.category,
          batchKey,
          batchName,
          testMode: test.testMode || 'ONLINE',
          totalMarks: test.totalMarks,
          createdAt: test.createdAt.toISOString(),
          entries: test.attempts.map((a, idx) => {
            const total = a.totalMarks || test.totalMarks || 100;
            const pct =
              a.percentage !== null && a.percentage !== undefined
                ? Number(a.percentage)
                : total > 0
                ? (a.score / total) * 100
                : 0;
            return {
              id: a.id,
              studentName: a.user?.name || 'Student',
              studentImage: a.user?.image || null,
              academicCategory: a.user?.academicCategory || null,
              score: a.score,
              totalMarks: total,
              percentage: pct,
              rank: a.rank ?? idx + 1,
            };
          }),
        };
      });
  } catch (err) {
    console.error('Failed to load homepage leaderboards:', err);
  }

  return (
    <div className="bg-background text-foreground min-h-screen selection:bg-primary/20">
      <ContactInfoBar />
      <PublicNavbar />

      <main>
        {/* Hero Section */}
        <section className="relative pt-3 pb-10 sm:pt-6 sm:pb-16 lg:pt-10 lg:pb-24">
          <div className="section-container">
            <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-royal-gradient text-white p-4 sm:p-10 lg:p-14 xl:p-16 shadow-elevated">
              <CellularLatticePattern className="absolute inset-0 text-white opacity-[0.06]" />
              <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-skycyan/15 blur-3xl pointer-events-none" />
              <div className="absolute -bottom-24 -left-16 w-80 h-80 rounded-full bg-lime/10 blur-3xl pointer-events-none" />
              <DnaHelixIllustration className="hidden lg:block absolute right-8 top-4 w-48 h-80 opacity-20 pointer-events-none" />

              <div className="relative grid lg:grid-cols-12 gap-6 sm:gap-10 lg:gap-12 items-center">
                <div className="lg:col-span-7 space-y-4 sm:space-y-7">
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 sm:px-4 sm:py-2 rounded-full bg-white/10 border border-white/15 text-white text-[11px] sm:text-sm font-semibold backdrop-blur-sm">
                    <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-lime animate-pulse-soft shrink-0" />
                    <Leaf className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-lime shrink-0" />
                    <span>Admissions Open for 2024-25 Batch · Early Bird Discount Available</span>
                  </div>

                  <h1 className="font-heading tracking-tight">
                    <span className="block heading-xl text-white">BioHub</span>
                    <span className="block mt-1.5 sm:mt-2.5 text-[15px] sm:text-xl lg:text-[1.22rem] xl:text-[1.52rem] font-bold leading-snug gradient-text-hero md:whitespace-nowrap">
                      Evolution of Knowledge, Revolution in Learning.
                    </span>
                  </h1>

                  <p className="text-[13px] sm:text-lg lg:text-xl text-white/80 max-w-2xl leading-relaxed">
                    Premium Biology coaching for Classes 9-12 and Competitive Exams Preparation(JENPUS,NEET,CUET), Graduation with Zoology.{' '}
                    <span className="font-semibold text-white">Online &amp; offline batches</span> with chapter-wise learning,
                    mock tests, and 1:1 personalized mentorship.
                  </p>

                  <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2.5 sm:gap-3.5 pt-1 sm:pt-2">
                    <Link href="/auth/register">
                      <Button
                        variant="accent"
                        size="lg"
                        className="w-full sm:w-auto h-10 sm:h-13 px-4 sm:px-7 rounded-xl text-xs sm:text-base font-bold text-navy group"
                      >
                        <span>Start Your Journey</span>
                        <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 transition-transform group-hover:translate-x-1" />
                      </Button>
                    </Link>
                    <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2.5 sm:gap-3.5">
                      <Link href="/courses">
                        <Button
                          variant="outline"
                          size="lg"
                          className="w-full sm:w-auto h-10 sm:h-13 px-3 sm:px-7 rounded-xl text-xs sm:text-base border-white/25 bg-white/10 text-white hover:bg-white hover:text-navy hover:border-white"
                        >
                          Explore Programs
                        </Button>
                      </Link>
                      <Link href="/enrolled-students">
                        <Button
                          variant="outline"
                          size="lg"
                          className="w-full sm:w-auto h-10 sm:h-13 px-3 sm:px-6 rounded-xl text-xs sm:text-base border-white/25 bg-white/10 text-white hover:bg-white hover:text-navy hover:border-white gap-1.5 sm:gap-2"
                        >
                          <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-lime shrink-0" />
                          <span className="truncate">Enrolled Students</span>
                        </Button>
                      </Link>
                    </div>
                  </div>
                </div>

                {/* Right Visual Showcase */}
                <div className="lg:col-span-5 relative">
                  <div className="relative rounded-2xl overflow-hidden border border-white/15 bg-navy/60 shadow-2xl">
                    <img
                      src="/images/sourav-gunin.webp"
                      alt="Sourav Gunin"
                      fetchPriority="high"
                      decoding="async"
                      className="w-full h-[220px] sm:h-[360px] lg:h-[400px] object-cover object-top"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-navy/95 via-navy/35 to-transparent" />
                    <div className="absolute bottom-0 left-0 right-0 p-3.5 sm:p-5">
                      <div className="flex items-start gap-2.5 sm:gap-3.5">
                        <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-lime flex items-center justify-center text-navy shrink-0 mt-0.5 shadow-lg">
                          <Microscope className="w-4 h-4 sm:w-5 sm:h-5" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-heading font-bold text-sm sm:text-base text-white leading-tight">
                            Sourav Gunin
                          </p>
                          <p className="text-[11px] sm:text-xs font-medium text-white/85 mt-0.5 sm:mt-1 leading-snug sm:leading-relaxed">
                            B.Sc Zoology(1st Class), M.Sc Zoology(1st Class), B.Ed(1st Class), CTET qualified, M.Ed(Appearing)
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Integrated Stat Strip */}
              <div className="relative mt-6 sm:mt-10 pt-5 sm:pt-8 border-t border-white/15 grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-6 animate-in delay-300">
                {STATS.map((stat) => (
                  <div
                    key={stat.label}
                    className="flex items-center gap-2 sm:gap-3.5 rounded-xl sm:rounded-2xl bg-white/[0.07] border border-white/10 p-2.5 sm:p-4 backdrop-blur-sm hover:bg-white/[0.11] transition-colors"
                  >
                    <div className="w-8 h-8 sm:w-11 sm:h-11 rounded-lg sm:rounded-xl bg-lime/15 border border-lime/25 text-lime flex items-center justify-center shrink-0">
                      <stat.icon className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-heading text-base sm:text-2xl lg:text-3xl font-extrabold text-white tabular-nums leading-none">
                        {stat.value}
                      </div>
                      <div className="text-[11px] sm:text-sm text-white/75 mt-0.5 sm:mt-1 truncate">{stat.label}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Methodology Section */}
        <section className="py-10 sm:py-16 lg:py-24 relative">
          <div className="section-container">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 sm:gap-6 mb-8 sm:mb-14 animate-in">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2 px-3 py-1 sm:px-3.5 sm:py-1.5 rounded-full bg-primary-light text-primary text-[11px] sm:text-xs font-bold uppercase tracking-wider mb-3 sm:mb-4">
                  <Leaf className="w-3.5 h-3.5" />
                  Our Learning Methodology
                </div>
                <h2 className="heading-lg text-navy mb-2 sm:mb-3">A Proven 4-Step Approach to Mastery</h2>
                <p className="text-sm sm:text-lg text-muted-foreground">
                  Designed by expert educators to build deep conceptual understanding and exam readiness
                </p>
              </div>
              <Link
                href="/methodology"
                className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-primary hover:text-primary-hover group shrink-0"
              >
                <span>Explore methodology</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-6">
              {STEPS.map((item, index) => {
                const isHighlighted = index === 1;
                return (
                  <div
                    key={item.step}
                    className={`relative rounded-2xl p-4 sm:p-7 transition-all duration-300 hover:-translate-y-1 animate-in ${
                      isHighlighted
                        ? 'bg-[#EAF2FF] border border-primary/20 shadow-card hover:shadow-card-hover'
                        : 'bg-white border border-border/80 shadow-card hover:shadow-card-hover'
                    }`}
                    style={{ animationDelay: `${index * 90}ms` }}
                  >
                    <div className="flex items-center justify-between mb-3.5 sm:mb-6">
                      <div className={`icon-${item.color}`}>
                        <item.icon className="w-4 h-4 sm:w-5 sm:h-5" />
                      </div>
                      <span className="font-heading text-xl sm:text-3xl font-extrabold text-primary/20 tabular-nums">
                        {item.step}
                      </span>
                    </div>
                    <div className="inline-flex items-center px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-[11px] font-bold uppercase tracking-wider mb-2 sm:mb-3 bg-primary-light text-primary">
                      Step {item.step}
                    </div>
                    <h3 className="heading-sm text-navy mb-1.5 sm:mb-2.5">{item.title}</h3>
                    <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-10 sm:py-16 lg:py-24 bg-soft-blue-surface border-y border-primary/10 relative overflow-hidden">
          <CellOrganelleRings className="hidden lg:block absolute -right-24 -top-24 w-96 h-96 text-navy opacity-30" />
          <div className="relative section-container">
            <div className="max-w-2xl mx-auto text-center mb-8 sm:mb-14 animate-in">
              <div className="inline-flex items-center gap-2 px-3 py-1 sm:px-3.5 sm:py-1.5 rounded-full bg-white border border-primary/15 text-primary text-[11px] sm:text-xs font-bold uppercase tracking-wider mb-3 sm:mb-4 shadow-sm">
                <Zap className="w-3.5 h-3.5 text-primary" />
                Why Choose BioHub
              </div>
              <h2 className="heading-lg text-navy mb-2 sm:mb-3">Everything You Need to Excel in Biology</h2>
              <p className="text-sm sm:text-lg text-muted-foreground">
                Comprehensive learning ecosystem designed for your success
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-6">
              {FEATURES.map((feature, index) => (
                <div
                  key={feature.title}
                  className="bg-white rounded-2xl border border-border/80 p-4 sm:p-7 shadow-card hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-300 animate-in"
                  style={{ animationDelay: `${index * 70}ms` }}
                >
                  <div className={`icon-${feature.color} mb-3 sm:mb-5`}>
                    <feature.Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                  <h3 className="heading-sm text-navy mb-1.5 sm:mb-2.5">{feature.title}</h3>
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">{feature.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Courses Section */}
        <section className="py-10 sm:py-16 lg:py-24 relative">
          <div className="section-container">
            <div className="flex flex-col lg:flex-row gap-4 sm:gap-6 items-start lg:items-end justify-between mb-8 sm:mb-12 animate-in">
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 sm:px-3.5 sm:py-1.5 rounded-full bg-primary-light text-primary text-[11px] sm:text-xs font-bold uppercase tracking-wider mb-3 sm:mb-4">
                  <BookOpen className="w-3.5 h-3.5" />
                  Our Programs
                </div>
                <h2 className="heading-lg text-navy mb-1.5 sm:mb-2">Courses Designed for Every Goal</h2>
                <p className="text-muted-foreground text-sm sm:text-lg">
                  Choose your learning track based on your academic targets
                </p>
              </div>
              <Link
                href="/courses"
                className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-primary hover:underline group"
              >
                View all programs
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>

            <div className="grid md:grid-cols-3 gap-4 sm:gap-6 items-stretch">
              {COURSES.map((course, index) => {
                const isFeatured = course.popular;
                return (
                  <div
                    key={course.title}
                    className={`relative flex flex-col justify-between rounded-2xl overflow-hidden transition-all duration-300 hover:-translate-y-1 animate-in ${
                      isFeatured
                        ? 'bg-navy text-white shadow-elevated border border-navy'
                        : 'bg-white text-foreground border border-border/80 shadow-card hover:shadow-card-hover'
                    }`}
                    style={{ animationDelay: `${index * 100}ms` }}
                  >
                    {isFeatured && (
                      <div className="h-1.5 w-full bg-gradient-to-r from-lime via-skycyan to-primary" />
                    )}

                    <div className="p-4 sm:p-7 flex-1">
                      <div className="flex items-center justify-between gap-2 mb-4 sm:mb-6">
                        <span
                          className={`px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full text-[11px] sm:text-xs font-bold uppercase tracking-wider ${
                            isFeatured
                              ? 'bg-white/10 text-skycyan border border-white/15'
                              : course.category === 'NEET'
                              ? 'bg-cyan-light text-navy border border-cyan/30'
                              : 'bg-primary-light text-primary border border-primary/15'
                          }`}
                        >
                          {course.category}
                        </span>
                        {isFeatured && (
                          <span className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full bg-lime text-navy text-[11px] sm:text-xs font-bold">
                            <Star className="w-3 h-3 fill-current" />
                            Most Popular
                          </span>
                        )}
                      </div>

                      <div className="flex items-start gap-3 sm:gap-3.5 mb-3 sm:mb-4">
                        <div
                          className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center shrink-0 ${
                            isFeatured ? 'bg-primary text-white' : 'bg-primary-light text-primary'
                          }`}
                        >
                          <course.icon className="w-5 h-5 sm:w-6 sm:h-6" />
                        </div>
                        <h3 className={`heading-sm pt-1 ${isFeatured ? 'text-white' : 'text-navy'}`}>
                          {course.title}
                        </h3>
                      </div>

                      <p
                        className={`text-xs sm:text-sm leading-relaxed mb-4 sm:mb-6 ${
                          isFeatured ? 'text-white/75' : 'text-muted-foreground'
                        }`}
                      >
                        {course.description}
                      </p>

                      <ul className="space-y-2 sm:space-y-3 mb-4 sm:mb-6">
                        {course.features.map((feature, i) => (
                          <li
                            key={i}
                            className={`flex items-center gap-2 sm:gap-2.5 text-xs sm:text-sm ${
                              isFeatured ? 'text-white/90' : 'text-foreground'
                            }`}
                          >
                            <CheckCircle
                              className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${
                                isFeatured ? 'text-lime' : 'text-primary'
                              }`}
                            />
                            <span>{feature}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div
                      className={`p-4 sm:p-7 pt-3.5 sm:pt-5 border-t ${
                        isFeatured ? 'border-white/10 bg-white/[0.03]' : 'border-border/60 bg-background/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <div
                            className={`text-xl sm:text-2xl font-heading font-extrabold tabular-nums ${
                              isFeatured ? 'text-white' : 'text-navy'
                            }`}
                          >
                            {course.price}
                          </div>
                          <div className={`text-[11px] sm:text-xs ${isFeatured ? 'text-white/60' : 'text-muted-foreground'}`}>
                            per year
                          </div>
                        </div>
                        <Link
                          href="/auth/register"
                          className={`px-4 py-2 sm:px-5 sm:py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all duration-200 ${
                            isFeatured
                              ? 'bg-lime text-navy hover:bg-accent-hover shadow-glow-accent'
                              : 'bg-primary-light text-primary hover:bg-primary hover:text-white'
                          }`}
                        >
                          Enroll Now
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Student Leaderboards Section */}
        <LeaderboardsSection
          annualToppers={annualToppers}
          mockTestLeaderboards={mockTestLeaderboards}
          mockTestBatches={mockTestBatches}
        />

        {/* Teacher Section */}
        <section className="py-10 sm:py-16 lg:py-24 relative overflow-hidden">
          <div className="section-container">
            <div className="grid lg:grid-cols-12 gap-6 sm:gap-10 lg:gap-14 items-center">
              <div className="lg:col-span-5 relative animate-in">
                <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden border border-border shadow-elevated bg-white">
                  <img
                    src="/images/sourav-gunin.webp"
                    alt="Sourav Gunin"
                    className="w-full aspect-[4/3] sm:aspect-[4/5] lg:aspect-auto lg:h-[460px] max-h-[55dvh] sm:max-h-[65dvh] object-cover object-top"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-navy/90 via-navy/20 to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-7">
                    <div className="flex items-center gap-3 sm:gap-4">
                      <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-lime flex items-center justify-center text-navy shrink-0 shadow-lg">
                        <Microscope className="w-4 h-4 sm:w-6 sm:h-6" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-heading font-bold text-white text-sm sm:text-lg">Sourav Gunin</p>
                        <p className="text-white/80 text-[11px] sm:text-sm leading-snug">
                          B.Sc Zoology(1st Class), M.Sc Zoology(1st Class), B.Ed(1st Class), CTET qualified, M.Ed(Appearing)
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="hidden sm:flex absolute -bottom-5 -right-5 rounded-2xl bg-navy text-white px-5 py-4 shadow-elevated border border-white/10 items-center gap-3 animate-float">
                  <span className="font-heading font-extrabold text-2xl text-lime tabular-nums">500+</span>
                  <span className="text-xs text-white/80 leading-tight">
                    Students
                    <br />
                    Mentored
                  </span>
                </div>
              </div>

              <div className="lg:col-span-7 animate-in delay-200">
                <div className="inline-flex items-center gap-2 px-3 py-1 sm:px-3.5 sm:py-1.5 rounded-full bg-primary-light text-primary text-[11px] sm:text-xs font-bold uppercase tracking-wider mb-3 sm:mb-4">
                  <GraduationCap className="w-3.5 h-3.5" />
                  Meet Your Mentor
                </div>
                <h2 className="heading-lg text-navy mb-1.5 sm:mb-2">Sourav Gunin</h2>
                <p className="text-primary font-semibold text-xs sm:text-sm mb-3 sm:mb-4">
                  B.Sc Zoology(1st Class), M.Sc Zoology(1st Class), B.Ed(1st Class), CTET qualified, M.Ed(Appearing) · 10 Years Teaching Experience
                </p>
                <p className="text-sm sm:text-lg text-muted-foreground leading-relaxed mb-5 sm:mb-8 max-w-2xl">
                  Premium Biology coaching for Classes 9-12 and Competitive Exams Preparation(JENPUS,NEET,CUET), Graduation with Zoology. Online &amp; offline batches with chapter-wise learning, mock tests, and 1:1 personalized mentorship.
                </p>

                <div className="grid sm:grid-cols-2 gap-3 sm:gap-4">
                  {[
                    {
                      icon: Video,
                      title: 'Live & Recorded Classes',
                      desc: 'Online and offline batch options with unlimited replay access',
                    },
                    {
                      icon: BookOpen,
                      title: 'Chapter-wise Materials',
                      desc: 'PPTs, notes and video lectures organized by topic & difficulty',
                    },
                    {
                      icon: ShieldCheck,
                      title: 'Mock Tests & Analytics',
                      desc: 'NEET-style practice with detailed performance tracking',
                    },
                    {
                      icon: Award,
                      title: 'Personalized Mentorship',
                      desc: 'One-on-one doubt clearing and customized study roadmaps',
                    },
                  ].map((feature) => (
                    <div
                      key={feature.title}
                      className="flex items-start gap-3 p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-white border border-border/80 shadow-card hover:border-primary/30 transition-all duration-200"
                    >
                      <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-primary-light flex items-center justify-center text-primary shrink-0">
                        <feature.icon className="w-4 h-4 sm:w-5 sm:h-5" />
                      </div>
                      <div>
                        <p className="font-heading font-bold text-xs sm:text-sm text-navy">{feature.title}</p>
                        <p className="text-[11px] sm:text-xs text-muted-foreground mt-0.5 leading-relaxed">{feature.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Trust Badges Section */}
        <section className="py-8 sm:py-12 lg:py-16">
          <div className="section-container">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-6">
              {TRUST_BADGES.map((badge, index) => (
                <div
                  key={badge.text}
                  className="bg-white rounded-2xl border border-border/80 p-3.5 sm:p-6 text-center shadow-card hover:shadow-card-hover transition-all duration-300 animate-in"
                  style={{ animationDelay: `${index * 70}ms` }}
                >
                  <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-primary-light flex items-center justify-center mx-auto mb-2.5 sm:mb-4 text-primary">
                    <badge.icon className="w-4 h-4 sm:w-6 sm:h-6" />
                  </div>
                  <h3 className="font-heading font-bold text-xs sm:text-base text-navy mb-0.5 sm:mb-1">{badge.text}</h3>
                  <p className="text-[11px] sm:text-sm text-muted-foreground">{badge.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="pb-10 sm:pb-16 lg:pb-24 pt-2 sm:pt-4">
          <div className="section-container">
            <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-navy-gradient text-white p-5 sm:p-14 lg:p-16 shadow-elevated">
              <CellularLatticePattern className="absolute inset-0 text-white opacity-[0.06]" />
              <div className="absolute -top-20 right-10 w-64 h-64 rounded-full bg-primary/30 blur-3xl pointer-events-none" />
              <div className="absolute -bottom-20 left-10 w-64 h-64 rounded-full bg-lime/15 blur-3xl pointer-events-none" />

              <div className="relative max-w-3xl mx-auto text-center animate-in">
                <div className="inline-flex items-center gap-2 px-3 py-1 sm:px-4 sm:py-1.5 rounded-full bg-white/10 border border-white/15 text-lime text-[11px] sm:text-sm font-bold mb-4 sm:mb-6">
                  <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  Limited Seats Available for 2024-25
                </div>
                <h2 className="heading-xl text-white mb-3 sm:mb-5">Ready to Excel in Biology?</h2>
                <p className="text-white/80 text-xs sm:text-lg mb-6 sm:mb-9 max-w-2xl mx-auto leading-relaxed">
                  Join our online or offline batches and start your journey to academic excellence. Early bird discounts available for the first 50 registrations.
                </p>
                <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-4 justify-center mb-6 sm:mb-10">
                  <Link href="/auth/register">
                    <Button variant="accent" size="lg" className="w-full sm:w-auto h-10 sm:h-13 px-5 sm:px-8 rounded-xl text-xs sm:text-base font-bold text-navy group">
                      <span>Register for Admission</span>
                      <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 transition-transform group-hover:translate-x-1" />
                    </Button>
                  </Link>
                  <Link href="/courses">
                    <Button
                      variant="outline"
                      size="lg"
                      className="w-full sm:w-auto h-10 sm:h-13 px-5 sm:px-8 rounded-xl text-xs sm:text-base border-white/25 bg-white/10 text-white hover:bg-white hover:text-navy"
                    >
                      Explore Programs
                    </Button>
                  </Link>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3.5 sm:gap-6 text-white/75 text-[11px] sm:text-sm">
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-skycyan" />
                    <span>Lifetime access to materials</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Medal className="w-4 h-4 text-lime" />
                    <span>Completion certificate</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <GraduationCap className="w-4 h-4 text-skycyan" />
                    <span>Student network</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
