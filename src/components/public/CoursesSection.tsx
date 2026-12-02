import Link from 'next/link';
import { ArrowRight, BookOpen, Dna, Target, Star, CheckCircle } from 'lucide-react';

const COURSES = [
  { title: 'Class 9 & 10 Biology', description: 'Foundation Biology for school examinations with chapter-wise notes, PPTs and tests.', category: 'School', features: ['NCERT-aligned chapters', 'School exam preparation', 'Chapter tests', 'Monthly PTM'], price: '₹15,000/year', popular: false, icon: BookOpen },
  { title: 'Class 11 Biology', description: 'In-depth Class 11 Biology for school and NEET foundation preparation.', category: 'School', features: ['Botany & Zoology', 'NCERT-focused', 'Chapter-wise MCQs', 'Practical guidance'], price: '₹25,000/year', popular: true, icon: Dna },
  { title: 'NEET Target Biology', description: 'Comprehensive NEET preparation with mock tests, MCQ practice and rank tracking.', category: 'NEET', features: ['Full NEET syllabus', 'Timed mock tests', 'Negative marking', 'All India rank'], price: '₹45,000/year', popular: false, icon: Target },
];

export function CoursesSection() {
  return (
    <section className="py-16 lg:py-24 relative">
      <div className="section-container">
        <div className="flex flex-col lg:flex-row gap-6 items-start lg:items-end justify-between mb-12 animate-in">
          <div>
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary-light text-primary text-xs font-bold uppercase tracking-wider mb-4">
              <BookOpen className="w-3.5 h-3.5" />
              Our Programs
            </div>
            <h2 className="heading-lg text-navy mb-2">Courses Designed for Every Goal</h2>
            <p className="text-muted-foreground">Choose your learning track based on your academic targets</p>
          </div>
          <Link href="/courses" className="flex items-center gap-2 text-sm font-semibold text-primary hover:underline group">
            View all programs
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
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
                <div className="p-7 flex-1">
                  <div className="flex items-center justify-between gap-2 mb-5">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${isFeatured ? 'bg-white/10 text-skycyan' : course.category === 'NEET' ? 'badge-cyan' : 'badge-primary'}`}>
                      {course.category}
                    </span>
                    {isFeatured && (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-lime text-navy text-xs font-bold">
                        <Star className="w-3 h-3 fill-current" />
                        Most Popular
                      </span>
                    )}
                  </div>
                  <div className="flex items-start gap-3 mb-4">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${isFeatured ? 'bg-primary text-white' : 'bg-primary-light text-primary'}`}>
                      <course.icon className="w-6 h-6" />
                    </div>
                    <h3 className={`heading-sm pt-1 ${isFeatured ? 'text-white' : 'text-navy'}`}>{course.title}</h3>
                  </div>
                  <p className={`text-sm leading-relaxed mb-6 ${isFeatured ? 'text-white/75' : 'text-muted-foreground'}`}>{course.description}</p>
                  <ul className="space-y-3 mb-6">
                    {course.features.map((feature, i) => (
                      <li key={i} className={`flex items-center gap-2.5 text-sm ${isFeatured ? 'text-white/90' : 'text-foreground'}`}>
                        <CheckCircle className={`w-4 h-4 shrink-0 ${isFeatured ? 'text-lime' : 'text-primary'}`} />
                        {feature}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className={`p-7 pt-5 border-t ${isFeatured ? 'border-white/10 bg-white/[0.03]' : 'border-border/60 bg-background/50'}`}>
                  <div className="flex items-center justify-between">
                    <div>
                      <div className={`text-2xl font-heading font-extrabold tabular-nums ${isFeatured ? 'text-white' : 'text-navy'}`}>{course.price}</div>
                      <div className={`text-xs ${isFeatured ? 'text-white/60' : 'text-muted-foreground'}`}>per year</div>
                    </div>
                    <Link
                      href="/auth/register"
                      className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all duration-200 ${
                        isFeatured ? 'bg-lime text-navy hover:bg-accent-hover' : 'bg-primary-light text-primary hover:bg-primary hover:text-white'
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
  );
}
