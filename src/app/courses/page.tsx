import Link from 'next/link';
import { PublicNavbar, ContactInfoBar } from '@/components/public/navbar';
import { Footer } from '@/components/public/footer';
import { BookOpen, CheckCircle2, ArrowRight } from 'lucide-react';
import { CellularLatticePattern } from '@/components/ui/bio-decorations';

const COURSES = [
  {
    id: 'class-9-10',
    title: 'Class 9 & 10 Biology',
    category: 'School',
    description: 'Foundation Biology for school examinations with chapter-wise notes, PPTs, video lectures, and chapter tests.',
    features: ['NCERT-aligned chapters', 'School exam preparation', 'Chapter-wise tests', 'Monthly parent-teacher meetings', 'Doubt clearing sessions'],
    price: '₹15,000 / year',
    mode: 'Online & Offline',
  },
  {
    id: 'class-11',
    title: 'Class 11 Biology',
    category: 'School',
    description: 'In-depth Class 11 Biology covering Botany and Zoology for school and NEET foundation preparation.',
    features: ['Botany & Zoology', 'NCERT-focused content', 'Chapter-wise MCQs', 'Practical exam guidance', 'Regular assessments'],
    price: '₹25,000 / year',
    mode: 'Online & Offline',
  },
  {
    id: 'class-12',
    title: 'Class 12 Biology',
    category: 'School',
    description: 'Comprehensive Class 12 Biology for board exams and competitive foundation.',
    features: ['Complete Class 12 syllabus', 'Board exam preparation', 'Previous year questions', 'Chapter tests', 'Revision modules'],
    price: '₹28,000 / year',
    mode: 'Online & Offline',
  },
  {
    id: 'neet-foundation',
    title: 'NEET Foundation',
    category: 'NEET',
    description: 'Early NEET preparation for Classes 9–10 students focusing on NCERT Biology fundamentals.',
    features: ['NCERT Biology focus', 'Botany & Zoology basics', 'Chapter-wise MCQ practice', 'NEET orientation', 'Progress tracking'],
    price: '₹20,000 / year',
    mode: 'Online & Offline',
  },
  {
    id: 'neet-dropper',
    title: 'NEET Dropper Batch',
    category: 'NEET',
    description: 'Intensive one-year NEET preparation for dropper students with full syllabus coverage and mock tests.',
    features: ['Full NEET syllabus', 'Daily practice tests', 'Timed mock exams', 'All India rank tracking', 'Mentorship'],
    price: '₹55,000 / year',
    mode: 'Online & Offline',
  },
  {
    id: 'neet-target',
    title: 'NEET Target Batch',
    category: 'NEET',
    description: 'Advanced NEET preparation for Class 12 passed students with rigorous testing and performance analysis.',
    features: ['Complete NEET syllabus', 'Sectional & full mock tests', 'Negative marking practice', 'Accuracy analysis', 'Rank & percentile reporting'],
    price: '₹60,000 / year',
    mode: 'Online & Offline',
  },
];

export default function CoursesPage() {
  return (
    <div className="bg-background text-foreground min-h-screen">
      <ContactInfoBar />
      <PublicNavbar />

      <main>
        <section className="pt-4 pb-10 sm:pt-8 sm:pb-16 lg:pt-12 lg:pb-24">
          <div className="section-container">
            <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-royal-gradient text-white p-5 sm:p-12 mb-6 sm:mb-10 shadow-elevated">
              <CellularLatticePattern className="absolute inset-0 text-white opacity-[0.06]" />
              <div className="relative max-w-2xl">
                <div className="inline-flex items-center gap-2 px-2.5 py-1 sm:px-3 rounded-full bg-white/10 text-lime text-[11px] sm:text-xs font-bold uppercase tracking-wider mb-3 sm:mb-4">
                  <BookOpen className="w-3.5 h-3.5" />
                  Academic Tracks
                </div>
                <h1 className="heading-xl text-white mb-2 sm:mb-3">Courses &amp; Programs</h1>
                <p className="text-white/80 text-xs sm:text-lg">
                  Choose the right learning track for your academic goals
                </p>
              </div>
            </div>

            <div className="flex gap-2 sm:gap-2.5 mb-6 sm:mb-10 overflow-x-auto pb-2 scrollbar-hide">
              <ButtonFilter active>All Courses</ButtonFilter>
              <ButtonFilter>School (Classes 9–12)</ButtonFilter>
              <ButtonFilter>NEET Preparation</ButtonFilter>
              <ButtonFilter>Online Mode</ButtonFilter>
              <ButtonFilter>Offline Mode</ButtonFilter>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {COURSES.map((course) => (
                <CourseCard key={course.id} course={course} />
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

function ButtonFilter({ children, active }: { children: React.ReactNode; active?: boolean }) {
  return (
    <button
      className={`px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl text-xs sm:text-sm font-semibold border whitespace-nowrap transition-all duration-200 ${
        active
          ? 'bg-navy text-white border-navy shadow-sm'
          : 'bg-white text-muted-foreground border-border hover:border-primary/40 hover:text-primary'
      }`}
    >
      {children}
    </button>
  );
}

function CourseCard({ course }: { course: (typeof COURSES)[number] }) {
  const isNeet = course.category === 'NEET';
  return (
    <Link
      href="/courses/[id]"
      className="flex flex-col justify-between bg-white rounded-2xl border border-border/80 p-4 sm:p-7 shadow-card hover:shadow-card-hover hover:-translate-y-1 transition-all duration-300 group"
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-3.5 sm:mb-5">
          <span
            className={`text-[11px] sm:text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full ${
              isNeet
                ? 'bg-cyan-light text-navy border border-cyan/30'
                : 'bg-primary-light text-primary border border-primary/15'
            }`}
          >
            {course.category}
          </span>
          <span className="text-[11px] sm:text-xs font-semibold text-muted-foreground">{course.mode}</span>
        </div>
        <h3 className="font-heading text-base sm:text-xl font-bold text-navy mb-2 sm:mb-2.5 group-hover:text-primary transition-colors">
          {course.title}
        </h3>
        <p className="text-muted-foreground text-xs sm:text-sm leading-relaxed mb-4 sm:mb-5">{course.description}</p>
        <ul className="space-y-2 sm:space-y-2.5 mb-4 sm:mb-6">
          {course.features.map((feature, i) => (
            <li key={i} className="flex items-center gap-2 text-xs sm:text-sm text-foreground/90">
              <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-primary shrink-0" />
              <span>{feature}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="pt-3.5 sm:pt-5 border-t border-border/70 flex items-center justify-between">
        <div>
          <span className="text-muted-foreground text-[11px] sm:text-xs font-medium block">Fee</span>
          <div className="text-lg sm:text-xl font-heading font-extrabold text-navy tabular-nums">{course.price}</div>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-xl bg-primary-light text-primary text-xs sm:text-sm font-bold group-hover:bg-primary group-hover:text-white transition-colors">
          Enroll <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
        </span>
      </div>
    </Link>
  );
}
